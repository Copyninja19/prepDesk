import {revealTaskDetails} from './ui.mjs';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {startPreview} from './preview.mjs';

const {chromium}=createRequire(import.meta.url)(process.env.PREP_DESK_PLAYWRIGHT || 'playwright-core');
const edge=process.env.PREP_DESK_EDGE || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const prep='prep-desk-v1', college='prep-desk-college-diet-v1';
const task=title=>({id:'original',type:'DSA',topic:'Trees',title,minutes:10});
const seed={
 [prep]:{goal:5,stack:'',queue:[task('Original task')],logs:[]},
 [college]:{subjects:[],exams:[],name:'Test profile',meals:[{id:'meal',date:'2026-11-19',group:'Lunch',
  food:'1',title:'Cooked rice',serving:'1 cup',quantity:1,nutrients:[170,3.5,38,0.4]}]}
};
async function setup(t){
 const {server,url}=await startPreview();
 t.after(()=>server.close());
 const browser=await chromium.launch({executablePath:edge});
 t.after(()=>browser.close());
 const context=await browser.newContext({acceptDownloads:true});
 const page=await context.newPage();
 // These are persistence assertions, not a five-second document-load benchmark.
 // Leave room for Edge reload/font scheduling on shared Windows test machines.
 page.setDefaultTimeout(15000);
 return {browser,context,page,url};
}
async function login(page,url){
 await page.goto(url+'/__test_signin?actor=alice');
 await page.locator('#view h1').waitFor();
}
async function guest(page,url){
 const diagnostics=[];
 page.on('pageerror',error=>diagnostics.push('page: '+error.message));
 page.on('requestfailed',request=>diagnostics.push('request: '+request.url()+' '+request.failure()?.errorText));
 await page.goto(url+'/?guest=1#queue');
 try{await page.locator('[data-act=addTask]').first().waitFor()}
 catch(error){error.message+='\nStartup evidence: '+JSON.stringify({url:page.url(),diagnostics,view:await page.locator('#view').innerText(),status:await page.locator('.storage').allTextContents()});throw error}
}
async function route(page,hash){
 await page.evaluate(value=>location.hash=value,hash);
 const headings={profile:'Profile',queue:'Next tasks'};
 await page.locator('#view h1').filter({hasText:headings[hash]}).waitFor();
}
async function openTask(page,title,edit=false){
 await route(page,'queue');
 await page.locator(edit?'[data-act=editTask]':'[data-act=addTask]').first().click();
 await revealTaskDetails(page);await page.getByLabel('Topic or project').fill('Trees');
 await page.getByLabel('Title',{exact:true}).fill(title);
}
const commit=page=>page.getByRole('button',{name:'Save',exact:true}).click();
const saved=page=>page.locator('.storage').filter({hasText:/Workspace saved/i}).waitFor();
async function seedGuest(page){
 await page.evaluate(entries=>{for(const [key,value] of Object.entries(entries))localStorage.setItem('guest:'+key,JSON.stringify(value))},seed);
}
const serverData=async(page,url)=>(await (await page.request.get(url+'/api/workspace')).json()).entries;
const queueTitles=entries=>entries[prep].queue.map(row=>row.title).sort();

test('import publishes both datasets in one revision and immediately hydrates the current account',async t=>{
 const {browser,page,url}=await setup(t);
 await guest(page,url);await seedGuest(page);await login(page,url);
 await route(page,'profile');
 await page.getByRole('button',{name:'Import browser records'}).click();
 await saved(page);
 const first=await (await page.request.get(url+'/api/workspace')).json();
 assert.equal(first.revision,1,'import must publish a single complete revision');
 assert.deepEqual(first.entries,seed);
 await page.getByText('Test profile',{exact:true}).first().waitFor();
 await route(page,'queue');
 assert.equal(await page.getByText('Original task',{exact:true}).count(),1);
 await openTask(page,'Immediate addition');await commit(page);await saved(page);
 const second=await browser.newPage();
 await login(second,url);await route(second,'queue');
 await second.getByText('Original task',{exact:true}).waitFor();
 await second.getByText('Immediate addition',{exact:true}).waitFor();
 assert.deepEqual((await serverData(second,url))[college],seed[college]);
});

test('refused deletion applies the newer snapshot to the editor before later saves',async t=>{
 const {browser,page,url}=await setup(t);
 await login(page,url);
 const other=await browser.newPage();
 await login(other,url);
 await openTask(other,'From second device');await commit(other);await saved(other);
 await route(page,'profile');
 page.once('dialog',d=>d.accept());
 await page.getByRole('button',{name:'Delete my workspace'}).click();
 await page.locator('.storage').filter({hasText:/saved workspace changed/i}).waitFor();
 await route(page,'queue');
 assert.equal(await page.getByText('From second device',{exact:true}).count(),1);
 await openTask(page,'From first device');await commit(page);await saved(page);
 await other.reload();await other.getByText('From first device',{exact:true}).waitFor();
 assert.deepEqual(queueTitles(await serverData(page,url)),['From first device','From second device']);
});

test('import includes disjoint legacy and guest tasks and offers both copies for a conflicting row',async t=>{
 const {page,url}=await setup(t);
 await guest(page,url);await seedGuest(page);
 await page.evaluate(({key,base})=>localStorage.setItem(key,JSON.stringify({...base,queue:[{...base.queue[0],title:'Legacy version'}]})),{key:prep,base:seed[prep]});
 await login(page,url);await route(page,'profile');
 await page.getByRole('button',{name:'Import guest records',exact:true}).waitFor({timeout:3000});
 await page.getByRole('button',{name:'Import older records',exact:true}).waitFor();
 const file=page.waitForEvent('download');await page.getByRole('button',{name:'Download browser copies'}).click();
 const copies=JSON.parse(await readFile(await (await file).path(),'utf8'));
 assert.deepEqual(queueTitles(copies.guest),['Original task']);assert.deepEqual(queueTitles(copies.legacy),['Legacy version']);
 await page.evaluate(key=>{const data=JSON.parse(localStorage.getItem(key));data.queue[0].id='other';localStorage.setItem(key,JSON.stringify(data))},prep);
 await page.reload();await route(page,'profile');await page.getByRole('button',{name:'Import browser records',exact:true}).click();await saved(page);
 assert.deepEqual(queueTitles(await serverData(page,url)),['Legacy version','Original task']);
});

test('simultaneous additions from two open guest editors survive in both tabs and after reload',async t=>{
 const {context,page,url}=await setup(t);
 const other=await context.newPage();
 await Promise.all([guest(page,url),guest(other,url)]);
 await Promise.all([openTask(page,'Distinct A'),openTask(other,'Distinct B')]);
 await Promise.all([commit(page),commit(other)]);
 await Promise.all([page.waitForFunction(()=>JSON.parse(localStorage.getItem('guest:prep-desk-v1'))?.queue.length===2,null,{timeout:5000}),
  page.getByText('Distinct B',{exact:true}).waitFor(),other.getByText('Distinct A',{exact:true}).waitFor({timeout:5000})]);
 for(const tab of [page,other]){
  await tab.reload();await tab.getByText('Distinct A',{exact:true}).waitFor();await tab.getByText('Distinct B',{exact:true}).waitFor();
 }
});

test('guest tabs can still save safely in browsers without Web Locks',async t=>{
 const {context,page,url}=await setup(t);
 await context.addInitScript(()=>Object.defineProperty(navigator,'locks',{value:undefined}));
 const other=await context.newPage();
 await Promise.all([guest(page,url),guest(other,url)]);
 await Promise.all([openTask(page,'First practice'),openTask(other,'Second practice')]);
 await Promise.all([commit(page),commit(other)]);
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem('guest:prep-desk-v1'))?.queue.length===2,null,{timeout:3000});
 await page.reload();await page.getByText('Second practice',{exact:true}).waitFor();
});

for(const action of ['edit','delete'])test('guest open editor preserves both versions after a conflicting '+action,async t=>{
 const {context,page,url}=await setup(t);
 await guest(page,url);await seedGuest(page);await page.reload();
 const other=await context.newPage();await guest(other,url);
 await openTask(page,'Unsaved in first editor',true);
 if(action==='edit'){
  await openTask(other,'Committed in second editor',true);await commit(other);
 }else{
  other.once('dialog',d=>d.accept());await other.locator('[data-act=removeTask]').click();
 }
 await other.waitForFunction(old=>JSON.parse(localStorage.getItem('guest:prep-desk-v1')).queue[0]?.title!==old,'Original task');
 assert.equal(await page.getByLabel('Title',{exact:true}).inputValue(),'Unsaved in first editor');
 await commit(page);
 await page.reload();
 const recovery=page.getByRole('button',{name:'Download both versions',exact:true});
 await recovery.waitFor();
 const file=page.waitForEvent('download');await recovery.click();
 const copies=JSON.parse(await readFile(await (await file).path(),'utf8'));
 assert.deepEqual(queueTitles(copies.base),['Original task']);
 assert.deepEqual(queueTitles(copies.draft),['Unsaved in first editor']);
 assert.deepEqual(queueTitles(copies.saved),action==='edit'?['Committed in second editor']:[]);
 assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('guest:prep-desk-v1')).queue.map(q=>q.title)),queueTitles(copies.saved));
});

test('a storage quota failure keeps guest edits downloadable without reporting a save',async t=>{
 const {page,url}=await setup(t);
 await guest(page,url);await openTask(page,'Keep this in memory');
 await page.evaluate(()=>{Storage.prototype.setItem=()=>{throw new DOMException('Quota exceeded','QuotaExceededError')}});
 await commit(page);
 await page.locator('.storage').filter({hasText:/download/i}).waitFor();
 const file=page.waitForEvent('download');
 await page.getByRole('button',{name:'Download draft',exact:true}).click();
 const entries=JSON.parse(await readFile(await (await file).path(),'utf8'));
 assert.deepEqual(queueTitles(entries),['Keep this in memory']);
});

test('two guest one-action completions for one task leave a single activity',async t=>{
 const {context,page,url}=await setup(t);
 await guest(page,url);await seedGuest(page);await page.reload();
 const other=await context.newPage();await guest(other,url);
 await Promise.all([page.evaluate(()=>focusFirstCompleteTask('original')),other.evaluate(()=>focusFirstCompleteTask('original'))]);
 await page.waitForFunction(()=>state.queue.length===0&&state.logs.length===1);await other.waitForFunction(()=>state.queue.length===0&&state.logs.length===1);
 const data=await page.evaluate(key=>JSON.parse(localStorage.getItem('guest:'+key)),prep);
 assert.equal(data.queue.length,0);
 assert.equal(data.logs.length,1);
});

test('a timer change in another tab leaves an open settings edit and its keyboard focus intact',async t=>{
 const {context,page,url}=await setup(t);
 await guest(page,url);
 const other=await context.newPage();await guest(other,url);await openTask(other,'Review SQL joins');await commit(other);
 await page.evaluate(()=>location.hash='settings');
 const input=page.getByLabel('Active backend stack (optional)');
 await input.fill('Postgres and Node');
 await other.locator('[data-act=focus]').click();
 await page.locator('[data-focus-return]').waitFor();
 assert.equal(await input.inputValue(),'Postgres and Node');
 assert.ok(await input.evaluate(el=>el===document.activeElement));
});

test('offline reload of an older account draft preserves a newer local timer generation',async t=>{
 const {page,url}=await setup(t);
 await login(page,url);
 await page.route('**/api/workspace',r=>r.request().method()==='PUT'?r.abort():r.continue());
 await openTask(page,'Old draft');await commit(page);
 await page.locator('.storage').filter({hasText:/pending|failed/i}).waitFor();
 const newKey=await page.evaluate(()=>{
  const key='prep-desk:focus:'+document.querySelector('[name=workspace-scope]').content+':1';
  localStorage.setItem(key,JSON.stringify({id:'new-session',duration:10,remainingMs:120000,deadline:0,task:null}));
  return key;
 });
 await page.unroute('**/api/workspace');await page.route('**/api/workspace',r=>r.abort());
 await page.reload();await page.locator('#view h1').waitFor();
 assert.ok(await page.evaluate(key=>localStorage.getItem(key),newKey),'future timer must survive the old offline tab');
});

test('a pending workspace deletion prevents edits even when the user changes routes',async t=>{
 const {page,url}=await setup(t);
 await login(page,url);await route(page,'profile');
 let release;
 const wait=new Promise(resolve=>{release=resolve});
 await page.route('**/api/workspace',async req=>{
  if(req.request().method()==='DELETE')await wait;
  await req.continue();
 });
 page.once('dialog',d=>d.accept());
 const pending=page.waitForRequest(req=>req.method()==='DELETE');
 await page.getByRole('button',{name:'Delete my workspace'}).click();
 await pending;
 try{
  await route(page,'queue');
  assert.ok(await page.locator('#view').evaluate(view=>view.inert),'workspace should be locked until the delete result is known');
  assert.ok(await page.locator('#log').evaluate(log=>!!log.closest('[inert]')));
  await page.locator('.storage').filter({hasText:/deleting/i}).waitFor();
 }finally{const navigation=page.waitForEvent('load');release();await navigation}
 await page.locator('#view h1').waitFor();
 assert.equal(await page.locator('#view').evaluate(view=>view.inert),false);
});

test('a deleted-generation draft can be downloaded while fresh edits start in the current generation',async t=>{
 const {browser,page,url}=await setup(t);
 await login(page,url);
 await openTask(page,'Old saved task');await commit(page);await saved(page);
 const other=await browser.newPage();await login(other,url);
 await page.route('**/api/workspace',r=>r.request().method()==='PUT'?r.abort():r.continue());
 await openTask(page,'Old offline edit');await commit(page);
 await page.locator('.storage').filter({hasText:/pending|failed/i}).waitFor();
 await route(other,'profile');other.once('dialog',d=>d.accept());
 const deleted=other.waitForEvent('load');await other.getByRole('button',{name:'Delete my workspace'}).click();await deleted;
 await page.unroute('**/api/workspace');await page.reload();await route(page,'queue');
 assert.equal(await page.getByText('Old offline edit',{exact:true}).count(),0);
 const file=page.waitForEvent('download');await page.getByRole('button',{name:/Download draft/}).click();
 const older=JSON.parse(await readFile(await (await file).path(),'utf8'));
 assert.deepEqual(queueTitles(older),['Old offline edit','Old saved task']);
 await openTask(page,'New generation');await commit(page);await saved(page);
 assert.deepEqual(queueTitles(await serverData(page,url)),['New generation']);
});
