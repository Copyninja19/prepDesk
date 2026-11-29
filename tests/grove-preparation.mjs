import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {startPreview} from './preview.mjs';

const {chromium}=createRequire(import.meta.url)(process.env.PREP_DESK_PLAYWRIGHT || 'playwright-core');
const edge=process.env.PREP_DESK_EDGE || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const key='prep-desk-college-diet-v1';
async function setup(t){
 const {server,url}=await startPreview();t.after(()=>server.close());
 const browser=await chromium.launch({executablePath:edge});t.after(()=>browser.close());
 const page=await browser.newPage({acceptDownloads:true});page.setDefaultTimeout(5000);
 await page.goto(url+'/?guest=1#exams');await page.locator('#view h1').waitFor();
 return {page,url};
}
const save=page=>page.getByRole('button',{name:'Save',exact:true}).click();
test('extras editor keeps undurable input open and offers its downloadable draft',async t=>{
 const {page}=await setup(t);
 await page.getByRole('button',{name:'＋ Add subject',exact:true}).click();
 await page.getByLabel('Subject name').fill('Storage recovery');
 await page.evaluate(()=>{Storage.prototype.setItem=()=>{throw new DOMException('Quota exceeded','QuotaExceededError')}});
 await save(page);
 assert.equal(await page.locator('#dialog').evaluate(el=>el.open),true);
 assert.equal(await page.getByLabel('Subject name').inputValue(),'Storage recovery');
 const file=page.waitForEvent('download');
 await page.locator('#dialog').getByRole('button',{name:'Download draft',exact:true}).click();
 const entries=JSON.parse(await readFile(await (await file).path(),'utf8'));
 assert.equal(entries[key].subjects[0].title,'Storage recovery');
});
test('a removed subject cannot be recreated by an already open edit form',async t=>{
 const {page}=await setup(t);
 await page.getByRole('button',{name:'＋ Add subject',exact:true}).click();
 await page.getByLabel('Subject name').fill('Algorithms');await save(page);
 await page.locator('#dialog').waitFor({state:'hidden'});
 await page.locator('[data-id^="subject~"]').first().click();
 await page.getByLabel('Subject name').fill('Stale title');
 await page.evaluate(()=>{
  const entries=structuredClone(workspaceEntries);
  entries['prep-desk-college-diet-v1'].subjects=[];
  applyEntries(entries);
 });
 await save(page);
 assert.equal(await page.locator('#dialog').evaluate(el=>el.open),true);
 await page.locator('#extraEditorNotice').filter({hasText:/removed/i}).waitFor();
 assert.equal(await page.evaluate(()=>extras.subjects.length),0);
});
test('food search retains stable food IDs and recent selections after saving',async t=>{
 const {page}=await setup(t);
 await page.evaluate(()=>location.hash='diet');
 await page.getByRole('button',{name:'＋ Add food',exact:true}).click();
 await page.getByLabel('Find a food').fill('rice');
 await page.locator('select[name=food]').selectOption('1');
 await page.getByLabel('Number of servings').fill('2');await save(page);
 await page.getByText('Cooked rice',{exact:true}).waitFor();
 assert.equal(await page.evaluate(()=>extras.meals[0].food),'1');
 assert.equal(await page.evaluate(()=>extras.meals[0].nutrients[0]),170);
 await page.getByRole('button',{name:'＋ Add food',exact:true}).click();
 await page.getByRole('button',{name:'Cooked rice · 1 cup',exact:true}).click();
 assert.equal(await page.locator('select[name=food]').inputValue(),'1');
});
test('subject, syllabus and exam changes persist through reload and subject removal cascades',async t=>{
 const {page}=await setup(t);
 await page.getByRole('button',{name:'＋ Add subject',exact:true}).click();
 await page.getByLabel('Subject name').fill('Database systems');await save(page);
 await page.getByRole('button',{name:'＋ Add syllabus item',exact:true}).click();
 await page.getByLabel('Unit or topic').fill('Transactions');
 await page.getByLabel('Notes (optional)').fill('Review isolation levels.');await save(page);
 await page.getByRole('checkbox',{name:/Transactions/}).check();
 await page.getByRole('button',{name:'＋ Add exam',exact:true}).click();
 await page.getByLabel('Exam date').fill('2027-02-14');
 await page.getByLabel('Start time').fill('10:30');
 await page.getByLabel('Venue (optional)').fill('Room 204');await save(page);
 await page.reload();await page.getByRole('checkbox',{name:/Transactions/}).waitFor();
 assert.equal(await page.getByRole('checkbox',{name:/Transactions/}).isChecked(),true);
 await page.getByText('Room 204',{exact:true}).waitFor();
 page.once('dialog',dialog=>dialog.accept());
 await page.locator('.subject-controls [data-id^="removeSubject~"]').click();
 await page.getByText('Add a subject to build its syllabus checklist.',{exact:true}).waitFor();
 await page.reload();await page.locator('#view h1').waitFor();
 assert.deepEqual(await page.evaluate(()=>[extras.subjects.length,extras.exams.length]),[0,0]);
});
test('retrying an extras create after quota recovery persists one record',async t=>{
 const {page}=await setup(t);
 await page.getByRole('button',{name:'＋ Add subject',exact:true}).click();
 await page.getByLabel('Subject name').fill('First draft');
 await page.evaluate(()=>{window.restoreStorage=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw new DOMException('Quota exceeded','QuotaExceededError')}});
 await save(page);
 await page.locator('#extraEditorNotice').filter({hasText:/could not/i}).waitFor();
 await page.getByLabel('Subject name').fill('Recovered draft');
 await page.evaluate(()=>Storage.prototype.setItem=window.restoreStorage);
 await save(page);await page.locator('#dialog').waitFor({state:'hidden'});
 await page.reload();await page.locator('#view h1').waitFor();
 assert.deepEqual(await page.evaluate(()=>extras.subjects.map(s=>s.title)),['Recovered draft']);
});
