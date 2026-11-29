import {revealTaskDetails} from './ui.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {startPreview} from './preview.mjs';
const {chromium}=createRequire(import.meta.url)(process.env.PREP_DESK_PLAYWRIGHT||'playwright-core');
test('fresh guest and account task creation uses General and atomically saves its foundation',async t=>{
 const {server,url}=await startPreview();t.after(()=>server.close());
 const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});t.after(()=>browser.close());
 for(const path of ['/?guest=1#queue','/__test_signin?actor=alice']){
  const page=await browser.newPage();await page.goto(url+path);await page.locator('#view h1').waitFor();await page.evaluate(()=>location.hash='queue');
  await page.locator('[data-act=addTask]').click();assert.equal(await page.locator('select[name=type]').inputValue(),'General');
  await revealTaskDetails(page);await page.getByLabel('Topic or project').fill('Writing');await page.getByLabel('Title',{exact:true}).fill('Write an essay');await page.getByRole('button',{name:'Save',exact:true}).click();await page.locator('#dialog').waitFor({state:'hidden'});
  await page.reload();await page.locator('#view h1').waitFor();
  assert.equal(await page.evaluate(()=>state.queue[0].type),'General');assert.ok(await page.evaluate(()=>workspaceEntries['prep-desk-growth-v3'].categories.some(c=>c.name==='General')));
  await page.close();
 }
});
