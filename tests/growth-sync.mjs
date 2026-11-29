import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {webcrypto} from 'node:crypto';

const source=readFileSync(new URL('../web/sync.js',import.meta.url),'utf8').replace(/startWorkspace\(\)\.catch\([\s\S]*$/, '');
const model=readFileSync(new URL('../web/growth-model.js',import.meta.url),'utf8');
const growth='prep-desk-growth-v3',prep='prep-desk-v1';
const copy=value=>JSON.parse(JSON.stringify(value));
function storage(initial={}){
 const values=new Map(Object.entries(initial));
 return {get length(){return values.size},key:i=>[...values.keys()][i],getItem:k=>values.get(k)??null,
  setItem:(k,v)=>values.set(k,String(v)),removeItem:k=>values.delete(k)};
}
function client({guest=true,scope='alice',local=storage(),session=storage(),fetch}={}){
 const status={textContent:'',dataset:{},closest:()=>null},events=new Map();
 const location={search:guest?'?guest=1':'',reload(){this.reloaded=true}};
 const element={inert:false};
 const context=vm.createContext({URLSearchParams,structuredClone,crypto:webcrypto,AbortSignal,Event,Blob,URL,Date,
  localStorage:local,sessionStorage:session,location,navigator:{locks:{request:async(_,fn)=>fn()}},
  confirm:()=>true,clearFocusStorage:()=>{},focusStorageKey:()=>'',fetch,render:()=>{},
  document:{querySelector:s=>s.startsWith('meta')?{content:scope}:s==='.storage'?status:s==='.top-actions'?element:null,
   getElementById:id=>id==='recovery'?null:id==='dialog'?null:element,addEventListener(){},
   createElement:()=>({}),body:{append:script=>script.onload()}},
  window:{dispatchEvent(){},addEventListener:(name,fn)=>events.set(name,fn)},
  readLocal:(key,fallback=null)=>{try{return JSON.parse(local.getItem(key))??fallback}catch{return fallback}},
  writeLocal:(key,value)=>{try{local.setItem(key,JSON.stringify(value));return true}catch{return false}}
 });
 vm.runInContext(model,context);vm.runInContext(source,context);
 return {context,local,session,status,events,location,run:code=>vm.runInContext(code,context),
  start:entries=>{context.initial=entries;vm.runInContext('remote={revision:0,generation:0,entries:initial};workspaceEntries=structuredClone(initial)',context)}};
}
const goal=(id,title=id)=>({id,title,description:'',workspaceId:null,categoryId:null,mode:'manual',target:0,unit:'',progress:0,deadline:'',status:'active',taskRefs:[]});
function foundation(c,goals=[]){const value=copy(c.run('growthDefaults(workspaceEntries)'));value.goals=goals;return value}
async function save(c,value){c.context.edit=value;c.run(`workspaceWrite('${growth}',edit)`);await c.run('workspaceSettled()')}
const seed={[prep]:{goal:5,stack:'Node',queue:[],logs:[]}};

test('startup derives foundation without creating stored records; capabilities accompany mutations only',async()=>{
 const requests=[];
 const c=client({guest:false,fetch:async(_,options)=>{requests.push(options);return {ok:true,status:200,json:async()=>({scope:'alice',revision:0,generation:0,entries:seed})}}});
 await c.run('startWorkspace()');
 c.run(`workspaceModel('${growth}',growthDefaults(workspaceEntries))`);
 assert.equal(c.local.length,0);assert.equal(c.run('draft'),null);
 assert.equal(Object.hasOwn(copy(c.run('workspaceEntries')),growth),false);
 await c.run("requestWorkspace('DELETE',{revision:0,generation:0,mutation:'delete'})");
 assert.equal(requests[0].body,undefined);
 assert.equal(JSON.parse(requests[1].body).clientSchema,4);
 assert.equal(JSON.parse(requests[1].body).scope,'alice');
});

test('two guest tabs first-save distinct goals without a registered growth model',async()=>{
 const local=storage(),a=client({local}),b=client({local});
 for(const c of [a,b])c.start(seed);
 await Promise.all([save(a,foundation(a,[goal('a')])),save(b,foundation(b,[goal('b')]))]);
 const saved=JSON.parse(local.getItem('guest:'+growth));
 assert.deepEqual(saved.goals.map(x=>x.id).sort(),['a','b']);
 assert.equal(a.run('models.has(syncKeys[2])'),false);
 a.run('refreshGuest()');assert.deepEqual(copy(a.run(`workspaceRead('${growth}').goals`)),saved.goals);
 assert.equal(JSON.parse(local.getItem('guest:'+prep)),null);
});

for(const operation of ['edit','delete'])test('conflicting goal '+operation+' preserves base, draft and saved copies',async()=>{
 const local=storage(),a=client({local}),b=client({local});
 a.start(seed);const initial=foundation(a,[goal('shared')]);
 const entries={...seed,[growth]:initial};
 local.setItem('guest:'+growth,JSON.stringify(initial));a.start(entries);b.start(entries);
 await save(b,{...initial,goals:operation==='edit'?[goal('shared','Other edit')]:[]});
 await save(a,{...initial,goals:[goal('shared','My edit')]});
 assert.equal(a.status.dataset.state,'conflict');
 assert.equal(a.run('draft.base.entries[syncKeys[2]].goals[0].title'),'shared');
 assert.equal(a.run('draft.entries[syncKeys[2]].goals[0].title'),'My edit');
 assert.deepEqual(copy(a.run('conflict.entries[syncKeys[2]].goals')),operation==='edit'?[goal('shared','Other edit')]:[]);
 assert.equal(JSON.parse(local.getItem('guest:'+growth)).goals[0]?.title,operation==='edit'?'Other edit':undefined);
});

test('guest merge rejects category deletion racing with a referencing goal',()=>{
 const c=client();c.start(seed);const base=foundation(c);base.categories=[{id:'cat',name:'Books',parentId:null}];
 const mine=copy(base),saved=copy(base);mine.categories=[];saved.goals=[{...goal('g'),categoryId:'cat'}];
 Object.assign(c.context,{base:{...seed,[growth]:base},mine:{...seed,[growth]:mine},saved:{...seed,[growth]:saved}});
 assert.equal(c.run('mergeGuestEntries(base,mine,saved)===ambiguous'),true);
});

test('guest storage failure retains the full goal draft and does not claim a save',async()=>{
 const c=client();c.start(seed);const value=foundation(c,[goal('unsaved')]);
 c.local.setItem=()=>{throw Error('Quota exceeded')};
 await save(c,value);
 assert.equal(c.status.dataset.state,'unavailable');
 assert.equal(c.run('draft.entries[syncKeys[2]].goals[0].id'),'unsaved');
 assert.equal(c.run('durable'),false);
 assert.equal(c.local.getItem('guest:'+growth),null);
});

test('atomic legacy and foundation writes retain epoch/deletion guards and reset settings dirtiness',async()=>{
 const c=client();c.start(seed);c.context.extra={[growth]:foundation(c,[goal('linked')])};
 c.run('settingsDirty=true;workspaceWrite(syncKeys[0],initial[syncKeys[0]],extra)');
 await c.run('workspaceSettled()');
 assert.equal(c.run('settingsDirty'),false);
 assert.equal(JSON.parse(c.local.getItem('guest:'+growth)).goals[0].id,'linked');
 c.run('deleting=true');
 assert.equal(c.run('workspaceWrite(syncKeys[0],initial[syncKeys[0]],extra)'),false);
 c.run('deleting=false');c.local.setItem('prep-desk:guest-epoch',JSON.stringify('new-epoch'));
 assert.equal(c.run('workspaceWrite(syncKeys[0],initial[syncKeys[0]],extra)'),false);
 assert.equal(c.run('draft'),null);
});

test('older guest writer changing only legacy keys cannot drop foundation under the unchanged epoch',async()=>{
 const local=storage(),c=client({local});c.start(seed);await save(c,foundation(c,[goal('keep')]));
 const stored=local.getItem('guest:'+growth);
 // The original two-key writer touches only these keys and shares the lock name.
 local.setItem('guest:'+prep,JSON.stringify({...seed[prep],stack:'New legacy edit'}));
 c.events.get('storage')({key:'guest:'+prep});
 assert.equal(local.getItem('guest:'+growth),stored);
 assert.equal(c.run('workspaceRead(syncKeys[2]).goals[0].id'),'keep');
 assert.equal(c.run('workspaceRead(syncKeys[0]).stack'),'New legacy edit');
 await c.run('clearGuest()');
 assert.equal(local.getItem('guest:'+growth),null);
 assert.equal(local.getItem('guest:'+prep),null);
 assert.ok(local.getItem('prep-desk:guest-epoch'));
 assert.equal(c.run(`workspaceWrite('${growth}',growthDefaults({}))`),false,'old epoch cannot recreate cleared goals');
});

test('offline account draft survives reload, remains account scoped and retries identical mutation after lost acknowledgement',async()=>{
 const local=storage(),session=storage();let responseLost=true,server={scope:'alice',revision:0,generation:0,entries:seed};const mutations=[];
 const fetch=async(_,options)=>{
  if(options.method==='GET')return {ok:true,status:200,json:async()=>server};
  const body=JSON.parse(options.body);mutations.push(body);
  server={scope:'alice',revision:1,generation:0,entries:body.entries};
  if(responseLost)throw Error('response lost');
  return {ok:true,status:200,json:async()=>server};
 };
 const a=client({guest:false,local,session,fetch});a.start(seed);await save(a,foundation(a,[goal('durable')]));
 await a.run('sendWorkspace()');
 const first=mutations[0];assert.ok(first);assert.equal(first.clientSchema,4);
 assert.equal(a.run('draft.entries[syncKeys[2]].goals[0].id'),'durable');
 const bob=client({guest:false,scope:'bob',local,session,fetch:async()=>({ok:true,status:200,json:async()=>({scope:'bob',revision:0,generation:0,entries:{}})})});
 await bob.run('startWorkspace()');assert.equal(bob.run('draft'),null);assert.equal(bob.run('workspaceRead(syncKeys[2])'),null);
 const offline=client({guest:false,local,session,fetch:async()=>{throw Error('offline')}});
 await offline.run('startWorkspace()');assert.equal(offline.run('workspaceRead(syncKeys[2]).goals[0].id'),'durable');
 responseLost=false;
 const resumed=client({guest:false,local,session,fetch});await resumed.run('startWorkspace()');
 await resumed.run('sendWorkspace()');
 assert.equal(resumed.run('draft'),null);
 assert.ok(mutations.every(x=>x.mutation===first.mutation),'response loss must replay the same mutation');
 assert.equal(server.entries[growth].goals.length,1);
});

test('newer deletion generation keeps old foundation draft downloadable and opens a clean workspace',async()=>{
 const c=client({guest:false,fetch:async()=>{throw Error('offline')}});c.start(seed);
 await save(c,foundation(c,[goal('old')]));await c.run('sendWorkspace()');
 c.run('needAttention({scope:"alice",revision:2,generation:1,entries:{}})');
 assert.equal(c.run('draft'),null);assert.equal(c.run('workspaceRead(syncKeys[2])'),null);
 assert.equal(c.run('savedDrafts().length'),1);
 assert.equal(c.run('savedDrafts()[0][1].entries[syncKeys[2]].goals[0].id'),'old');
});

test('account deletion sends capability and clears this account foundation drafts only',async()=>{
 const bodies=[],local=storage();
 local.setItem('prep-desk:draft:bob:other',JSON.stringify({base:{generation:0,entries:{}},entries:{[growth]:{goals:[goal('bob')]}}}));
 const c=client({guest:false,local,fetch:async(_,options)=>{
  bodies.push(JSON.parse(options.body));
  return {ok:true,status:200,json:async()=>({scope:'alice',revision:2,generation:1,entries:{}})};
 }});
 c.start(seed);
 c.run('document.getElementById=id=>id==="dialog"?null:{inert:false,querySelector:()=>({contains:()=>false,replaceChildren(){}})}');
 c.run(`workspaceModel('${growth}',growthDefaults(workspaceEntries))`);
 local.setItem('prep-desk:draft:alice:older',JSON.stringify({base:{generation:0,entries:seed},entries:{[growth]:foundation(c,[goal('alice')] )}}));
 await c.run('deleteWorkspace()');
 assert.equal(bodies[0].clientSchema,4);assert.equal(bodies[0].generation,0);
 assert.equal(local.getItem('prep-desk:draft:alice:older'),null);
 assert.ok(local.getItem('prep-desk:draft:bob:other'));
 assert.equal(c.location.reloaded,true);
});
