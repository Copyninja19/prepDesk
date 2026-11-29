import {revealDailyTools,revealTaskDetails} from './ui.mjs';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createRequire} from 'node:module';
import {startPreview} from './preview.mjs';
const {chromium}=createRequire(import.meta.url)(process.env.PREP_DESK_PLAYWRIGHT||'playwright-core');
async function setup(t){
 const {server,url}=await startPreview();t.after(()=>server.close());
 const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});t.after(()=>browser.close());
 const page=await browser.newPage();page.setDefaultTimeout(5000);await page.goto(url+'/?guest=1');await page.locator('#view h1').waitFor();
 await page.evaluate(()=>{
  localStorage.setItem('guest:prep-desk-v1',JSON.stringify({stack:'',goal:5,queue:[{id:'q1',title:'Queued graph problem',topic:'Graphs',type:'DSA',minutes:10}],logs:[]}));
  localStorage.setItem('guest:prep-desk-college-diet-v1',JSON.stringify({name:'',subjects:[],exams:[],meals:[],practice:[{id:'p1',title:'First explanation',topic:'Databases',notes:'First note',review:''},{id:'p2',title:'Second specific note',topic:'Graphs',notes:'Second note content',review:''}],interviews:[{id:'i1',company:'Alpha Company',round:'Technical',date:'2027-01-01',time:'10:00',status:'Scheduled',notes:''},{id:'i2',company:'Beta Company',round:'Project walkthrough',date:'2027-01-02',time:'10:00',status:'Scheduled',notes:''}]}));
 });await page.reload();await page.locator('#view h1').waitFor();return {page,url};
}
test('an unbound quick timer never claims a queued task',async t=>{
 const {page}=await setup(t);await revealDailyTools(page);await page.locator('#quickTimer summary').click();await page.getByRole('button',{name:'Start',exact:true}).click();
 await page.evaluate(()=>location.hash='dashboard');await page.getByRole('heading',{name:'Your focus session',exact:true}).waitFor();
 await page.getByRole('button',{name:'Log session',exact:true}).click();assert.equal(await page.getByLabel('Title',{exact:true}).inputValue(),'');
});
test('global search selects the exact note and interview in their detail panes',async t=>{
 const {page}=await setup(t);
 for(const [query,title] of [['Second specific note','Second specific note'],['Beta Company','Beta Company']]){
  await page.keyboard.press('Control+k');await page.getByLabel('Search all records').fill(query);
  await page.locator('#searchResults a').click();await page.getByRole('heading',{level:2,name:title,exact:true}).waitFor();
 }
});
test('keyboard selection in the desktop library restores meaningful reading focus',async t=>{
 const {page}=await setup(t);await page.evaluate(()=>location.hash='library');
 const row=page.locator('[data-work=selectPractice][data-record=p2]');await row.focus();await page.keyboard.press('Enter');
 await page.getByRole('heading',{level:2,name:'Second specific note',exact:true}).waitFor();
 assert.equal(await page.locator('#readingTitle').evaluate(el=>el===document.activeElement),true);
});
test('small phones retain manual logging and fit the shell with an active timer',async t=>{
 const {page}=await setup(t);await page.setViewportSize({width:320,height:812});await page.evaluate(()=>location.hash='activity');
 await page.getByRole('button',{name:'Log activity',exact:true}).click();await page.getByRole('heading',{name:'Log activity',exact:true}).waitFor();
 await page.getByRole('button',{name:'Cancel',exact:true}).click();
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
});
test('editing quantity preserves a historical food nutrition snapshot',async t=>{
 const {page}=await setup(t);
 await page.evaluate(()=>{extras.meals=[{id:'old-food',date:dateKey(new Date()),group:'Lunch',food:'1',title:'Local rice variant',serving:'Local cup',nutrients:[201,4,40,1],quantity:1}];saveExtras();location.hash='diet'});
 await page.locator('[data-id="meal~old-food"]').click();await page.getByLabel('Number of servings').fill('2');
 await page.getByRole('button',{name:'Save',exact:true}).click();await page.locator('#dialog').waitFor({state:'hidden'});
 await page.reload();await page.locator('#view h1').waitFor();
 assert.deepEqual(await page.evaluate(()=>{const m=extras.meals[0];return [m.title,m.serving,m.nutrients,m.quantity]}),['Local rice variant','Local cup',[201,4,40,1],2]);
});
test('retrying a recall after storage recovery records exactly one review',async t=>{
 const {page}=await setup(t);await page.evaluate(()=>location.hash='library');
 await page.getByRole('button',{name:'Review',exact:true}).click();await page.getByLabel('Recall',{exact:true}).selectOption('good');
 await page.evaluate(()=>{window.restoreStorage=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw new DOMException('Quota exceeded','QuotaExceededError')}});
 await page.getByRole('button',{name:'Save',exact:true}).click();await page.locator('#extraEditorNotice').filter({hasText:/could not/i}).waitFor();
 await page.evaluate(()=>Storage.prototype.setItem=window.restoreStorage);
 await page.getByRole('button',{name:'Save',exact:true}).click();await page.locator('#dialog').waitFor({state:'hidden'});
 await page.reload();await page.locator('#view h1').waitFor();
 assert.deepEqual(await page.evaluate(()=>[extras.practice[0].reviews.length,extras.practice[0].stage]),[1,1]);
});
test('interview preparation suggestions respect task limits and reject invalid seeded text',async t=>{
 const {page}=await setup(t);await page.evaluate(()=>{extras.interviews[0].company='Company '.repeat(12).trim();extras.interviews[0].round='Technical '.repeat(14).trim();saveExtras();location.hash='interviews'});
 await page.getByRole('button',{name:'Plan preparation',exact:true}).click();
 await revealTaskDetails(page);
 assert.ok((await page.getByLabel('Topic or project').inputValue()).length<=80);
 assert.ok((await page.getByLabel('Title',{exact:true}).inputValue()).length<=140);
 await page.getByRole('button',{name:'Save',exact:true}).click();await page.locator('#dialog').waitFor({state:'hidden'});
 await page.evaluate(()=>openEditor('task',{title:'x'.repeat(141),topic:'Valid',minutes:25}));
 await page.getByRole('button',{name:'Save',exact:true}).click();
 assert.equal(await page.locator('#dialog').evaluate(el=>el.open),true);
 assert.equal(await page.evaluate(()=>state.queue.length),2);
});
test('upcoming agenda filters earlier times and orders same-day events by time',async t=>{
 const {page}=await setup(t);
 const text=await page.evaluate(()=>{
  const now=new Date('2026-11-20T13:30:00'),date=dateKey(now);
  extras.subjects=[{id:'s1',title:'Past exam',units:[]},{id:'s2',title:'Evening exam',units:[]}];
  extras.exams=[...['08:00','09:00','10:00'].map((time,i)=>({id:'e'+i,subject:'s1',date,time})),{id:'e4',subject:'s2',date,time:'20:00'}];
  extras.interviews=[{id:'i3',company:'Tonight interview',round:'Technical',date,time:'18:00',status:'Scheduled',notes:''}];
  const el=document.createElement('div');el.innerHTML=groveUpcoming(now);return el.textContent;
 });
 assert.ok(!text.includes('Past exam'));assert.ok(text.includes('Tonight interview'));
 assert.ok(text.indexOf('Tonight interview')<text.indexOf('Evening exam'));
});
test('Insights retains actual-day streak and topic session counts',async t=>{
 const {page}=await setup(t);
 const data=await page.evaluate(()=>{
  const now=new Date('2026-11-20T13:30:00');state.logs=[
   {id:'l1',date:'2026-11-20',title:'BFS',topic:'Graphs',type:'DSA',minutes:25,notes:''},
   {id:'l2',date:'2026-11-19',title:'DFS',topic:'Graphs',type:'DSA',minutes:10,notes:''},
   {id:'l3',date:'2026-11-18',title:'Index',topic:'Databases',type:'Backend',minutes:14,notes:''}];
  return groveEvidence(now);
 });
 assert.equal(data.streak,3);assert.deepEqual(data.topics,[{topic:'Graphs',type:'DSA',today:1,week:2},{topic:'Databases',type:'Backend',today:0,week:1}]);
});
test('a review dialog cannot overwrite a newer review received while it was open',async t=>{
 const {page}=await setup(t);await page.evaluate(()=>location.hash='library');
 await page.getByRole('button',{name:'Review',exact:true}).click();
 await page.evaluate(()=>{recordRecall(extras.practice[0],'hard');saveExtras()});
 await page.getByLabel('Recall',{exact:true}).selectOption('good');
 await page.getByRole('button',{name:'Save',exact:true}).click();
 await page.locator('#extraEditorNotice').filter({hasText:/review changed/i}).waitFor();
 assert.deepEqual(await page.evaluate(()=>extras.practice[0].reviews.map(n=>n.rating)),['hard']);
});
test('dragging a backlog task to a week column persists its scheduled date',async t=>{
 const {page}=await setup(t);await page.evaluate(()=>location.hash='queue');
 await page.getByRole('button',{name:'Week',exact:true}).click();
 const target=page.locator('.plan-column').last(),date=await target.getAttribute('data-drop-day');
 await page.locator('[data-task-drag=q1]').dragTo(target);
 assert.equal(await page.evaluate(()=>state.queue[0].plannedDate),date);
 await page.reload();await page.locator('#view h1').waitFor();
 assert.equal(await page.evaluate(()=>state.queue[0].plannedDate),date);
});
test('search closes on the first Escape with a nonempty search field',async t=>{
 const {page}=await setup(t);await page.keyboard.press('Control+k');await page.getByLabel('Search all records').fill('Graph');
 await page.keyboard.press('Escape');assert.equal(await page.locator('#searchDialog').evaluate(el=>el.open),false);
});
test('historical two-digit food aliases remain selected and preserve their snapshot',async t=>{
 const {page}=await setup(t);await page.evaluate(()=>{extras.meals=[{id:'alias',date:dateKey(new Date()),group:'Lunch',food:'01',title:'Legacy rice',serving:'Local cup',nutrients:[201,4,40,1],quantity:1}];saveExtras();location.hash='diet'});
 await page.locator('[data-id="meal~alias"]').click();assert.equal(await page.locator('select[name=food]').inputValue(),'01');
 await page.getByLabel('Number of servings').fill('2');await page.getByRole('button',{name:'Save',exact:true}).click();
 assert.deepEqual(await page.evaluate(()=>[extras.meals[0].food,extras.meals[0].nutrients]),['01',[201,4,40,1]]);
});
test('search focus reaches the chosen record after cross-route navigation finishes',async t=>{
 const {page}=await setup(t);await page.evaluate(()=>{extras.meals=[{id:'specific',date:'2026-11-10',group:'Lunch',food:'1',title:'Distinct historic meal',serving:'Cup',nutrients:[200,4,40,1],quantity:1}];saveExtras()});
 await page.keyboard.press('Control+k');await page.getByLabel('Search all records').fill('Distinct historic meal');await page.locator('#searchResults a').click();
 await page.getByRole('heading',{level:1,name:'Diet',exact:true}).waitFor();
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 assert.equal(await page.locator('[data-id="meal~specific"]').evaluate(el=>el===document.activeElement),true);
});
