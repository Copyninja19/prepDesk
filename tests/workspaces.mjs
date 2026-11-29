import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createRequire} from 'node:module';
import {startPreview} from './preview.mjs';
import worker from '../dist/server/index.js';
import {openDatabase} from './database.mjs';
import {workspace,mutation,entries} from './rollback-fixture.mjs';
const {chromium}=createRequire(import.meta.url)(process.env.PREP_DESK_PLAYWRIGHT||'playwright-core');
test('new optional workspace records validate and old records remain writable',async()=>{
 const DB=openDatabase();
 let remote=await workspace(worker,DB,'alice');
 const data=entries('Legacy task');
 remote=await workspace(worker,DB,'alice','PUT',mutation(remote,data));
 data['prep-desk-college-diet-v1'].practice=[{id:'p1',title:'Explain BFS',topic:'Graphs',notes:'Use a queue',review:'2026-11-19'}];
 data['prep-desk-college-diet-v1'].interviews=[{id:'i1',company:'Example',round:'Technical',date:'2027-01-20',time:'09:00',status:'Scheduled',notes:''}];
 remote=await workspace(worker,DB,'alice','PUT',mutation(remote,data));
 assert.deepEqual(remote.entries,data);
 const invalid=structuredClone(data);invalid['prep-desk-college-diet-v1'].interviews[0].status='Unknown';
 await workspace(worker,DB,'alice','PUT',mutation(remote,invalid),400);
 assert.deepEqual((await workspace(worker,DB,'bob')).entries,{});
});
test('library and calendar create edit search plan and persist in both guest and account workspaces',async()=>{
 const {server,url}=await startPreview();
 const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
 try{
  for(const path of ['/?guest=1','/__test_signin?actor=alice']){
   const p=await browser.newPage();p.setDefaultTimeout(15000);
   const go=async(hash,title)=>{await p.evaluate(h=>location.hash=h,hash);await p.getByRole('heading',{level:1,name:title,exact:true}).waitFor()};
   const save=async()=>{await p.getByRole('button',{name:'Save',exact:true}).click();await p.waitForFunction(()=>!document.getElementById('dialog').open&&!history.state?.prepDeskDialog)};
   await p.goto(url+path);await p.locator('#view h1').waitFor();
   await go('library','Practice Library');await p.getByRole('button',{name:'Add practice note',exact:true}).click();
   await p.getByLabel('Title',{exact:true}).fill('BFS explanation');await p.getByLabel('Topic',{exact:true}).fill('Graphs');
   await p.getByLabel('Explanation or question').fill('A queue visits vertices by distance.');
   await p.getByLabel('Review date (optional)').fill('2026-01-01');await save();
   await p.getByLabel('Search practice').fill('missing');await p.getByText('No notes match these filters.').waitFor();
   await p.getByLabel('Search practice').fill('BFS');
   await p.getByRole('button',{name:'Due for review',exact:true}).click();
   await p.getByRole('button',{name:'Edit',exact:true}).click();
   await p.getByLabel('Explanation or question').fill('Visit vertices by distance and mark them when enqueuing.');
   await save();
   await p.reload();await p.getByText('Visit vertices by distance and mark them when enqueuing.').waitFor();
   await p.getByRole('button',{name:'Plan session',exact:true}).click();await save();
   await go('queue','Next tasks');await p.getByText('BFS explanation',{exact:true}).waitFor();
   await go('interviews','Interview Calendar');await p.getByRole('button',{name:'Add interview',exact:true}).click();
   await p.getByLabel('Company',{exact:true}).fill('Example Company');await p.getByLabel('Round or role').fill('Backend interview');
   await p.getByLabel('Date',{exact:true}).fill('2027-06-15');await p.getByLabel('Preparation and follow-up').fill('Explain the query plan.');await save();
   await p.reload();await p.getByRole('heading',{name:'Example Company',exact:true}).waitFor();
   await p.getByRole('button',{name:'Edit',exact:true}).click();await p.getByLabel('Status',{exact:true}).selectOption('Completed');await save();
   await p.locator('#roundStatus').getByText('Completed',{exact:true}).waitFor();
   for(const width of [320,375,768,1440])for(const colorScheme of ['light','dark']){
    await p.setViewportSize({width,height:812});await p.emulateMedia({colorScheme});
    for(const [hash,title] of [['library','Practice Library'],['interviews','Interview Calendar']]){
     await go(hash,title);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    }
   }
   await go('interviews','Interview Calendar');
   p.once('dialog',dialog=>dialog.accept());await p.getByRole('button',{name:'Remove',exact:true}).click();
   await p.getByRole('heading',{name:'Your next opportunity starts here'}).waitFor();
   await go('library','Practice Library');
   p.once('dialog',dialog=>dialog.accept());await p.getByRole('button',{name:'Remove',exact:true}).click();
   await p.getByText('Save a useful explanation or a question to revisit.').waitFor();
   await p.close();
  }
 }finally{await browser.close();server.close()}
});

test('first exam continues after creating a subject',async()=>{
 const {server,url}=await startPreview();
 const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
 try{
  const p=await browser.newPage();await p.goto(url+'/?guest=1#exams');
  await p.getByRole('button',{name:'＋ Add exam',exact:true}).click();
  await p.getByLabel('Subject name').fill('Algorithms');await p.getByRole('button',{name:'Save',exact:true}).click();
  await p.getByRole('heading',{name:'Add exam',exact:true}).waitFor();
  await p.getByLabel('Exam date').fill('2027-01-20');await p.getByRole('button',{name:'Save',exact:true}).click();
  await p.getByText('2027-01-20',{exact:true}).waitFor();
 }finally{await browser.close();server.close()}
});

