import {revealTaskDetails} from './ui.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {startPreview} from './preview.mjs';
import worker from '../dist/server/index.js';
import {openDatabase} from './database.mjs';
import {entries,workspace,mutation} from './rollback-fixture.mjs';
const {chromium}=createRequire(import.meta.url)(process.env.PREP_DESK_PLAYWRIGHT||'playwright-core');
test('task planning metadata validates without changing legacy records',async()=>{
 const DB=openDatabase();let remote=await workspace(worker,DB,'alice');
 const data=entries('Legacy task');remote=await workspace(worker,DB,'alice','PUT',mutation(remote,data));
 Object.assign(data['prep-desk-v1'].queue[0],{plannedDate:'2026-11-23',startTime:'09:30',priority:'high'});
 remote=await workspace(worker,DB,'alice','PUT',mutation(remote,data));assert.deepEqual(remote.entries,data);
 const bad=structuredClone(data);bad['prep-desk-v1'].queue[0].startTime='29:00';
 await workspace(worker,DB,'alice','PUT',mutation(remote,bad),400);
});
test('planner creates scheduled tasks, edits their day and persists metadata',async()=>{
 const {server,url}=await startPreview();
 const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
 try{
  const p=await browser.newPage();p.setDefaultTimeout(5000);await p.goto(url+'/?guest=1#queue');
  await p.locator('[data-act=addTask]').click();
  await revealTaskDetails(p);await p.getByLabel('Topic or project').fill('Graphs');await p.getByLabel('Title',{exact:true}).fill('Trace shortest paths');
  await p.getByLabel('Plan date (optional)').fill('2026-11-23');
  await p.getByLabel('Start time (optional)').fill('09:30');await p.getByLabel('Priority',{exact:true}).selectOption('high');
  await p.getByRole('button',{name:'Save',exact:true}).click();
  await p.locator('#dialog').waitFor({state:'hidden'});await p.reload();
  await p.getByText('Trace shortest paths',{exact:true}).waitFor();
  await p.locator('[data-act=editTask]').click();await revealTaskDetails(p);assert.equal(await p.getByLabel('Start time (optional)').inputValue(),'09:30');
  await p.getByLabel('Plan date (optional)').fill('2026-11-24');await p.getByRole('button',{name:'Save',exact:true}).click();
  await p.locator('#dialog').waitFor({state:'hidden'});
  const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('guest:prep-desk-v1')).queue[0]);
  assert.equal(saved.plannedDate,'2026-11-24');assert.equal(saved.priority,'high');
 }finally{await browser.close();server.close()}
});
