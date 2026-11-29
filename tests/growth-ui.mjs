import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createRequire} from 'node:module';
import {startPreview} from './preview.mjs';
const {chromium}=createRequire(import.meta.url)(process.env.PREP_DESK_PLAYWRIGHT||'C:/Users/copyn/AppData/Local/Temp/prepdesk-browser/node_modules/playwright-core');
async function setup(t){
 const {server,url}=await startPreview();t.after(()=>server.close());
 const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});t.after(()=>browser.close());
 const page=await browser.newPage();page.setDefaultTimeout(6000);await page.goto(url+'/?guest=1#goals');await page.locator('#view h1').waitFor();return page;
}
async function save(page){await page.getByRole('button',{name:'Save',exact:true}).click();await page.locator('#dialog').waitFor({state:'hidden'})}
test('viewing goals is read only; independent goal CRUD survives reload',async t=>{
 const page=await setup(t);
 assert.equal(await page.evaluate(()=>workspaceEntries['prep-desk-growth-v3']),undefined);
 await page.getByRole('button',{name:'Add goal',exact:true}).click();await page.getByLabel('Goal title').fill('Read <a book>');await page.getByLabel('Current progress').fill('25');await save(page);
 await page.reload();await page.getByRole('heading',{name:'Read <a book>',exact:true}).waitFor();assert.ok(await page.locator('#view').textContent().then(text=>text.includes('25%')));
 await page.locator('[data-growth=editGoal]').click();await page.getByLabel('Goal title').fill('Read a book');await save(page);
 await page.locator('[data-growth=completeGoal]').click();await save(page);assert.equal(await page.locator('.growth-badge').textContent(),'Completed');
 await page.locator('[data-growth=deleteGoal]').click();await save(page);await page.getByRole('heading',{name:'What would you like to make room for?'}).waitFor();
});
test('workspace add rename reorder and hide preserve legacy destinations on mobile',async t=>{
 const page=await setup(t);await page.evaluate(()=>location.hash='spaces');
 await page.getByRole('button',{name:'Add workspace',exact:true}).click();await page.getByLabel('Name',{exact:true}).fill('Writing');await save(page);
 let row=page.locator('.growth-workspace-row').filter({hasText:'Writing'});await row.getByRole('button',{name:'Rename',exact:true}).click();await page.getByLabel('Name',{exact:true}).fill('Creative work');await save(page);
 row=page.locator('.growth-workspace-row').filter({hasText:'Creative work'});await row.locator('[data-growth=upWorkspace]').click();await save(page);await row.getByRole('button',{name:'Hide',exact:true}).click();await save(page);
 await page.reload();await page.locator('#view h1').waitFor();assert.equal(await page.evaluate(()=>growth.workspaces.find(w=>w.name==='Creative work').enabled),false);
 await page.setViewportSize({width:360,height:800});await page.getByRole('button',{name:/^(More|Explore)$/,exact:true}).click();
 assert.equal(await page.locator('#moreNav').getByRole('link',{name:'Workspace preferences',exact:true}).isVisible(),true);await page.evaluate(()=>location.hash='diet');await page.getByRole('heading',{name:'Diet',exact:true}).waitFor();
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
});
test('linked goals distinguish completed and unavailable tasks without inferring from deletion',async t=>{
 const page=await setup(t);await page.evaluate(async()=>{state.queue=[{id:'link-task',title:'Linked task',type:'General',topic:'Reading',minutes:10}];save();await workspaceSettled();render()});
 await page.getByRole('button',{name:'Add goal',exact:true}).click();await page.getByLabel('Goal title').fill('Linked goal');await page.getByLabel('Track progress').selectOption('tasks');await page.getByLabel('Linked task',{exact:true}).check();await save(page);
 await page.evaluate(async()=>{state.queue=[];save();await workspaceSettled();render()});
 assert.match(await page.locator('.growth-goal').textContent(),/0 \/ 1 linked tasks completed/);assert.match(await page.locator('.growth-goal').textContent(),/unavailable/);
 await page.reload();await page.locator('#view h1').waitFor();assert.match(await page.locator('.growth-goal').textContent(),/0 \/ 1 linked tasks completed/);
});
test('quota failure retains the goal dialog and retry saves exactly once',async t=>{
 const page=await setup(t);await page.getByRole('button',{name:'Add goal',exact:true}).click();await page.getByLabel('Goal title').fill('A durable goal');
 await page.evaluate(()=>{window.restoreGrowthStorage=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw new DOMException('Quota exceeded','QuotaExceededError')}});
 await page.getByRole('button',{name:'Save',exact:true}).click();await page.locator('#growthNotice').filter({hasText:/could not/i}).waitFor();assert.equal(await page.locator('#dialog').evaluate(dialog=>dialog.open),true);
 await page.evaluate(()=>Storage.prototype.setItem=window.restoreGrowthStorage);await save(page);await page.reload();await page.locator('#view h1').waitFor();assert.equal(await page.evaluate(()=>growth.goals.length),1);
});
test('explicit planner completion records linked goal progress',async t=>{
 const page=await setup(t);await page.evaluate(async()=>{state.queue=[{id:'complete-task',title:'Finish reading',type:'General',topic:'Reading',minutes:10}];save();await workspaceSettled();render()});
 await page.getByRole('button',{name:'Add goal',exact:true}).click();await page.getByLabel('Goal title').fill('Finish my reading');await page.getByLabel('Track progress').selectOption('tasks');await page.getByLabel('Finish reading',{exact:true}).check();await save(page);
 await page.evaluate(()=>location.hash='queue');await page.locator('[data-act=done][data-id=complete-task]').click();await page.waitForFunction(()=>!state.queue.some(t=>t.id==='complete-task'));assert.equal(await page.evaluate(()=>state.logs.length),1);
 await page.evaluate(()=>location.hash='goals');await page.locator('.growth-goal').waitFor();assert.match(await page.locator('.growth-goal').textContent(),/1 \/ 1 linked tasks completed/);
 await page.reload();await page.locator('#view h1').waitFor();assert.match(await page.locator('.growth-goal').textContent(),/1 \/ 1 linked tasks completed/);
});
