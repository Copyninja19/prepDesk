import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {test} from 'node:test';
import {startPreview} from './preview.mjs';
const {chromium}=createRequire(import.meta.url)(process.env.PREP_DESK_PLAYWRIGHT||'playwright-core');
for(const guest of [true,false])test('Today Undo '+(guest?'guest':'account'),async()=>{
 const {server,url}=await startPreview();let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.PREP_DESK_EDGE||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
  const p=await browser.newPage({viewport:{width:360,height:800},timezoneId:'Asia/Kolkata'});p.setDefaultTimeout(8000);
  await p.clock.setFixedTime(new Date('2026-12-07T09:00:00+05:30'));
  if(!guest)await p.goto(url+'/__test_signin?actor=alice');
  await p.goto(url+(guest?'/?guest=1':'/')+'#dashboard');
  await p.waitForFunction(()=>typeof state!=='undefined'&&remote);
  const initial=await p.evaluate(()=>{
   const task={id:'ordinary',type:'DSA',topic:'Practice',title:'Read notes',minutes:10};
   state.queue.push(task);state.taskSeries=[{...task,id:'graphs',title:'Solve 3 graph questions',plannedDate:'2026-12-01',repeat:'Weekly',weekdays:[1,3,5]}];
   state.taskExceptions=[{id:'graphs_2026-12-04',original:'2026-12-04',seriesId:'graphs',movedTo:'2026-12-07'}];
   state.logs.push({...task,id:'prior',date:'2026-12-06'});save();render();return structuredClone(state);
  });
  await p.waitForFunction(()=>!draft&&!busy);
  for(const id of ['graphs_2026-12-07','graphs_2026-12-04','ordinary']){
   await p.locator('[data-ff-complete="'+id+'"]').click();
   const undo=p.getByRole('button',{name:'Undo',exact:true});
   await undo.waitFor();assert.equal(await p.locator('#ffTodayNotice').innerText(),'Task completed · Undo');
   assert.equal(await p.evaluate(()=>state.logs.length),2);
   assert.deepEqual(await p.evaluate(()=>['2026-12-09','2026-12-11'].map(day=>repeatingTasksOn(day).length)),[1,1]);
   await undo.click();await p.getByText('Completion undone.',{exact:true}).waitFor();
   await p.waitForFunction(()=>!draft&&!busy);await p.reload();
   await p.locator('[data-ff-complete="'+id+'"]').waitFor();
   assert.deepEqual(await p.evaluate(()=>structuredClone(state)),initial);
  }
 }finally{await browser?.close();server.close()}
});
for(const guest of [true,false])test('Two-tab Undo preserves unrelated edit / '+(guest?'guest':'account'),async t=>{
 const {server,url}=await startPreview();let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.PREP_DESK_EDGE||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
  const context=await browser.newContext(),a=await context.newPage(),b=await context.newPage();
  const path=url+(guest?'/?guest=1':'/')+'#dashboard';
  if(!guest)await a.goto(url+'/__test_signin?actor=alice');
  await a.goto(path);await a.waitForFunction(()=>typeof state!=='undefined'&&remote);
  await a.evaluate(()=>{state.queue.push({id:'one',title:'First task',type:'DSA',topic:'Test',minutes:5});save();render()});
  await a.waitForFunction(()=>!draft&&!busy);await b.goto(path);
  await a.getByRole('button',{name:'Complete First task'}).click();await a.getByRole('button',{name:'Undo',exact:true}).waitFor();
  await a.waitForFunction(()=>!draft&&!busy);await b.reload();
  await b.getByRole('button',{name:'Create task'}).click();await b.locator('#ffQuickTitle').fill('Unrelated B task');await b.locator('#ffQuickForm button').click();
  await b.getByRole('button',{name:'Unrelated B task',exact:true}).waitFor();await b.waitForFunction(()=>!busy&&!draft);
  await a.getByRole('button',{name:'Undo',exact:true}).click();
  await a.waitForFunction(()=>Boolean(conflict)||(!draft&&!busy&&state.queue.some(t=>t.id==='one')),null,{timeout:8000}).catch(async err=>{throw Error(JSON.stringify(await a.evaluate(()=>({notice:ffTodayNotice,queue:state.queue,logs:state.logs,status:document.querySelector('#syncBar').innerText,blocked,busy,conflict:Boolean(conflict),draft:Boolean(draft)}))),{cause:err})});
  const blocked=await a.evaluate(()=>Boolean(conflict));
  if(blocked)await a.locator('#recovery').waitFor();
  const core=guest?await b.evaluate(()=>JSON.parse(localStorage.getItem('guest:prep-desk-v1'))):(await (await b.request.get(url+'/api/workspace')).json()).entries['prep-desk-v1'];
  assert.equal(core.queue.filter(t=>t.title==='Unrelated B task').length,1);
  assert.equal(core.queue.filter(t=>t.id==='one').length,blocked?0:1);
  assert.equal(core.logs.filter(t=>t.title==='First task').length,blocked?1:0);
  t.diagnostic(blocked?'Visible recovery; tab B edit retained':'Undo and tab B edit persisted together');
 }finally{await browser?.close();server.close()}
});
