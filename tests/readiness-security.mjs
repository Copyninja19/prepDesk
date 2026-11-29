import assert from 'node:assert/strict';
import {test} from 'node:test';
import worker from '../dist/server/index.js';
import {openDatabase} from './database.mjs';
import {startPreview} from './preview.mjs';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const growthModel=vm.runInNewContext(readFileSync(new URL('../web/growth-model.js',import.meta.url),'utf8')+';({growthDefaults})');

const origin='https://prep.test';
function request(DB,method='GET',body,headers={}) {
  return worker.fetch(new Request(origin+'/api/workspace',{
    method,headers:{'oai-authenticated-user-id':'alice',Origin:origin,'Content-Type':'application/json',...headers},
    ...(body===undefined?{}:{body,duplex:'half'})
  }),{DB});
}
const mutation=(base,entries={})=>JSON.stringify({scope:base.scope,revision:base.revision,generation:base.generation,mutation:crypto.randomUUID(),entries});

test('self-hosted compressed fonts are usable WOFF2 assets and reduce download bytes',async()=>{
 const css=await (await worker.fetch(new Request(origin+'/grove.css'),{})).text();
 for(const name of ['Geist','InstrumentSerif-Regular']){
  assert.ok(css.includes('/'+name+'.woff2'));
  const response=await worker.fetch(new Request(origin+'/'+name+'.woff2'),{});
  assert.equal(response.status,200);assert.equal(response.headers.get('content-type'),'font/woff2');
  const bytes=Buffer.from(await response.arrayBuffer());assert.equal(bytes.subarray(0,4).toString(),'wOF2');
  assert.ok(bytes.length<readFileSync(new URL('../web/'+name+'.ttf',import.meta.url)).length*.6);
 }
});

test('HTTP adapter strips a forged trusted-identity header before authenticating',async()=>{
  const {server,url}=await startPreview();
  try {
    const headers={'oai-authenticated-user-id':'alice'};
    const denied=await fetch(url+'/api/workspace',{headers});
    assert.equal(denied.status,401);
    assert.equal(denied.headers.get('access-control-allow-origin'),null);
    const home=await fetch(url+'/',{headers});
    assert.match(await home.text(),/Sign in with ChatGPT/);
    const signedIn=await fetch(url+'/api/workspace',{headers:{...headers,Cookie:'preview_account=bob'}});
    const bob=await signedIn.json();
    const expected=await (await request(openDatabase(),'GET',undefined,{'oai-authenticated-user-id':'bob'})).json();
    assert.equal(bob.scope,expected.scope);
  } finally {await new Promise(resolve=>server.close(resolve));}
});

test('streamed size and malformed UTF-8 are rejected without storing partial entries',async()=>{
  const DB=openDatabase();
  const before=await (await request(DB)).json();
  let cancelled=false;
  const oversized=new ReadableStream({
    pull(controller){controller.enqueue(new Uint8Array(1_000_001).fill(32));},
    cancel(){cancelled=true;}
  });
  assert.equal((await request(DB,'PUT',oversized)).status,400);
  assert.equal(cancelled,true);
  const badEncoding=new ReadableStream({start(controller){controller.enqueue(Uint8Array.of(0xff));controller.close();}});
  assert.equal((await request(DB,'PUT',badEncoding)).status,400);
  assert.equal((await request(DB,'PUT',undefined)).status,400);
  assert.deepEqual(await (await request(DB)).json(),before);
});

test('write CSRF checks require both exact Origin and JSON, including DELETE',async()=>{
  const DB=openDatabase(), before=await (await request(DB)).json();
  for(const method of ['PUT','DELETE']) {
    for(const headers of [
      {Origin:'https://prep.test.attacker.test'},
      {Origin:'null'},
      {'Content-Type':'text/plain'},
      {'Content-Type':'application/x-www-form-urlencoded'},
      {'Content-Type':''}
    ]) assert.equal((await request(DB,method,mutation(before),headers)).status,403);
  }
  assert.deepEqual(await (await request(DB)).json(),before);
});

test('database failures return a private generic error without exception details',async()=>{
  const DB={prepare(){throw Error('secret database host, token and SQL');}};
  const response=await request(DB);
  assert.equal(response.status,503);
  assert.deepEqual(await response.json(),{error:'Workspace sync is temporarily unavailable.'});
  assert.equal(response.headers.get('cache-control'),'private, no-store');
  assert.equal(response.headers.get('x-content-type-options'),'nosniff');
  assert.equal(response.headers.get('referrer-policy'),'no-referrer');
});

test('DELETE removes only the authenticated workspace and retains its rejection marker',async()=>{
  const DB=openDatabase();
  const alice=await (await request(DB)).json();
  const bob=await (await request(DB,'GET',undefined,{'oai-authenticated-user-id':'bob'})).json();
  const saved=await (await request(DB,'PUT',mutation(alice))).json();
  const deletion=await request(DB,'DELETE',mutation(saved));
  assert.equal(deletion.status,200);
  const deleted=await deletion.json();
  assert.equal(deleted.generation,saved.generation+1);
  assert.deepEqual(deleted.entries,{});
  assert.deepEqual(await (await request(DB,'GET',undefined,{'oai-authenticated-user-id':'bob'})).json(),bob);
  assert.equal((await request(DB,'PUT',mutation(saved))).status,409);
  // Identity is still valid: deleting workspace records does not delete the provider account.
  assert.equal((await request(DB)).status,200);
});

test('category text survives the API as text and historical Focus goal snapshots do not require a live goal',async()=>{
  const DB=openDatabase(), before=await (await request(DB)).json();
  const category='</option></select><img src=x onerror="alert(1)">';
  const entries={'prep-desk-v1':{stack:'',goal:5,queue:[],logs:[{
    id:'history',type:category,topic:'Personal',title:'Actual session',date:'2026-11-28',minutes:5,notes:'',
    goalId:'former-goal',goalTitle:'My former goal <still text>'
  }]}};
  entries['prep-desk-growth-v3']=growthModel.growthDefaults(entries);
  assert.equal(entries['prep-desk-growth-v3'].goals.length,0);
  const body={...JSON.parse(mutation(before,entries)),clientSchema:3};
  const response=await request(DB,'PUT',JSON.stringify(body));
  assert.equal(response.status,200);
  const saved=await response.json();
  assert.equal(saved.entries['prep-desk-growth-v3'].categories[0].name,category);
  assert.equal(saved.entries['prep-desk-v1'].logs[0].goalId,'former-goal');
  assert.equal(saved.entries['prep-desk-v1'].logs[0].goalTitle,'My former goal <still text>');
  for(const patch of [{goalId:'not/an/id'},{goalId:42},{goalTitle:'x'.repeat(141)},{goalTitle:{title:'wrong'}}]) {
    const invalid=structuredClone(entries);
    Object.assign(invalid['prep-desk-v1'].logs[0],patch);
    assert.equal((await request(DB,'PUT',JSON.stringify({...JSON.parse(mutation(saved,invalid)),clientSchema:3}))).status,400);
  }
  assert.deepEqual((await (await request(DB)).json()).entries,saved.entries);
});

test('task and activity category options encode user category text at the HTML boundary',()=>{
  const source=readFileSync(new URL('../web/app.js',import.meta.url),'utf8');
  const editor=source.slice(source.indexOf('function openEditor('),source.indexOf("$('form').onsubmit"));
  assert.ok(editor.startsWith('function openEditor('),'Exercise the actual editor function.');
  const escape=source.split('\n').find(line=>line.startsWith('const esc ='));
  const category='</option></select><img src=x onerror="alert(1)">';
  const elements=new Map();
  const $=id=>{
    if(!elements.has(id))elements.set(id,{innerHTML:'',querySelector(){return null},insertAdjacentHTML(_position,html){this.innerHTML+=html;},showModal(){}});
    return elements.get(id);
  };
  const growth={categories:[{id:'plain-category',name:category}],goals:[]};
  const c=vm.createContext({$,growth,workspaceEntries:{'prep-desk-growth-v3':growth},state:{queue:[],logs:[]},
    currentTimerKey:()=> 'guest-test',growthView:()=>growth,
    uid:()=> 'new-id',readLocal:()=>10,dateKey:()=> '2026-11-28',setTimeout,clearTimeout});
  vm.runInContext(escape+'\n'+editor,c);
  for(const mode of ['task','log']) {
    vm.runInContext('openEditor("'+mode+'")',c);
    assert.doesNotMatch($('fields').innerHTML,/<img\b/i);
    assert.ok($('fields').innerHTML.includes('&lt;/option&gt;&lt;/select&gt;&lt;img'));
  }
});
