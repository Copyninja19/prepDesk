import {revealTaskDetails} from './ui.mjs';
import assert from 'node:assert/strict';
import {after, before, test} from 'node:test';
import {createRequire} from 'node:module';
import {startPreview} from './preview.mjs';

const {chromium}=createRequire(import.meta.url)(process.env.PREP_DESK_PLAYWRIGHT || 'playwright-core');
const executablePath=process.env.PREP_DESK_EDGE || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
let browser, server, url;
before(async()=>{
 ({server,url}=await startPreview());
 browser=await chromium.launch({executablePath});
});
after(async()=>{await browser?.close();server?.close()});

const title='Explain a graph traversal';
const epoch=Date.parse('2026-11-19T08:00:00Z');
const button=(p,name)=>p.getByRole('button',{name,exact:true});
const ready=p=>p.locator('#view h1').waitFor();
async function pageFor(t,path='/?guest=1'){
 const context=await browser.newContext();
 t.after(()=>context.close());
 const page=await context.newPage();
 // Account switches load the full document; timer correctness uses a fixed clock.
 page.setDefaultTimeout(15000);
 await page.clock.setFixedTime(epoch);
 await page.goto(url+path);
 await ready(page);
 return page;
}
async function go(page,route){
 await page.evaluate(hash=>location.hash=hash,route);
 if(route==='queue')await page.locator('[data-act=addTask]').first().waitFor();
 if(route==='activity')await page.getByRole('heading',{name:'Activity log',exact:true}).waitFor();
}
async function addAndStart(page){
 await go(page,'queue');
 await page.locator('[data-act=addTask]').click();
 await page.locator('.focus-task-details summary').click();
 await revealTaskDetails(page);await page.getByLabel('Topic or project').fill('Graphs');
 await page.getByLabel('Title',{exact:true}).fill(title);
 await button(page,'Save').click();
 await page.locator('[data-act=focus]').click();
 await button(page,'Pause').waitFor();
}
async function log(page){
 if(!await page.locator('[data-act=timerLog]').count()){await go(page,'focus');await button(page,'Log session').waitFor()}
 await page.locator('[data-act=timerLog]').click();
 await page.locator('#dialog[open]').waitFor();
}
async function save(page){
 await button(page,'Save').click();
 await page.locator('#dialog').waitFor({state:'hidden'});
}
async function checkQueue(page,count){
 await go(page,'queue');
 assert.equal(await page.locator('#view').getByText(title,{exact:true}).count(),count);
}

test('running, paused and elapsed focus retain task and measured time through reload',async t=>{
 const page=await pageFor(t);
 await addAndStart(page);
 await page.clock.setFixedTime(epoch+125000);
 await page.reload();
 await ready(page);
 assert.equal(await button(page,'Pause').count(),1,'running focus survives reload');
 assert.equal(await page.locator('#clock').textContent(),'07:55');
 await button(page,'Pause').click();
 await button(page,'Resume').waitFor();
 await page.clock.setFixedTime(epoch+325000);
 await page.reload();
 await button(page,'Resume').waitFor();
 assert.equal(await page.locator('#clock').textContent(),'07:55');
 await log(page);
 assert.equal(await page.getByLabel('Title',{exact:true}).inputValue(),title);
 assert.equal(await page.locator('[name=minutes]').inputValue(),'2');
 await button(page,'Cancel').click();
 await button(page,'Resume').click();
 await button(page,'Pause').waitFor();
 await page.clock.setFixedTime(epoch+1200000);
 await page.reload();
 await ready(page);
 assert.equal(await page.locator('#clock').textContent(),'00:00');
 await log(page);
 assert.equal(await page.locator('[name=minutes]').inputValue(),'10');
 assert.equal(await page.getByLabel('Title',{exact:true}).inputValue(),title);
});

test('two partial logs keep the task; cancel keeps focus; explicit completion logs exactly once',async t=>{
 const page=await pageFor(t);
 await addAndStart(page);
 await page.clock.setFixedTime(epoch+2000);
 await log(page);
 assert.equal(await page.locator('[name=minutes]').inputValue(),'0','two seconds is zero whole minutes');
 await button(page,'Cancel').click();
 await button(page,'Pause').waitFor();
 await checkQueue(page,1);
 await go(page,'dashboard');
 await log(page);
 await save(page);
 await checkQueue(page,1);
 await page.locator('[data-act=focus]').click();
 await log(page);
 await page.locator('[name=minutes]').fill('3');
 await save(page);
 await checkQueue(page,1);
 await page.locator('[data-act=focus]').click();
 await log(page);
 await page.getByRole('checkbox',{name:/complete/i}).check();
 await save(page);
 await page.reload();
 await ready(page);
 await checkQueue(page,0);
 await go(page,'activity');
 assert.equal(await page.locator('#view').getByText(title,{exact:true}).count(),3);
});

test('other tabs can log a removed task once without restoring its queue entry',async t=>{
 const page=await pageFor(t);
 await addAndStart(page);
 await log(page);
 const other=await page.context().newPage();
 await other.goto(url+'/?guest=1#queue');
 await ready(other);
 other.once('dialog',dialog=>dialog.accept());
 await other.locator('[data-act=removeTask]').click();
 await other.locator('[data-act=removeTask]').waitFor({state:'detached'});
 await go(other,'dashboard');
 await log(other);
 assert.equal(await other.getByRole('checkbox',{name:/complete/i}).count(),0);
 await save(other);
 await button(page,'Save').click();
 await page.reload();
 await ready(page);
 await checkQueue(page,0);
 await go(page,'activity');
 assert.equal(await page.locator('#view').getByText(title,{exact:true}).count(),1);
});

test('focus stays with its account and generation, including when a log acknowledgement is lost',async t=>{
 const page=await pageFor(t,'/__test_signin?actor=alice');
 await addAndStart(page);
 await page.locator('.storage').filter({hasText:'Workspace saved.'}).waitFor();
 await page.goto(url+'/__test_signin?actor=bob');
 await ready(page);
 assert.equal(await button(page,'Pause').count(),0);
 await page.goto(url+'/?guest=1');
 await ready(page);
 assert.equal(await button(page,'Pause').count(),0);
 await page.goto(url+'/__test_signin?actor=alice');
 await ready(page);
 assert.equal(await button(page,'Pause').count(),1,'the saved session belongs to Alice');
 await page.route('**/api/workspace',async route=>{
  if(route.request().method()!=='PUT')return route.continue();
  await route.fetch();
  await route.abort();
 });
 await log(page);
 await save(page);
 await page.locator('.storage').filter({hasText:/failed|pending/i}).waitFor();
 await page.unroute('**/api/workspace');
 await page.reload();
 await page.locator('.storage').filter({hasText:'Workspace saved.'}).waitFor();
 await checkQueue(page,1);
 await go(page,'activity');
 assert.equal(await page.locator('#view').getByText(title,{exact:true}).count(),1);
 await go(page,'queue');
 await page.locator('[data-act=focus]').click();
 await button(page,'Pause').waitFor();
 await go(page,'profile');
 page.once('dialog',dialog=>dialog.accept());
 await Promise.all([page.waitForNavigation(),button(page,'Delete my workspace').click()]);
 await ready(page);
 await go(page,'dashboard');
 assert.equal(await button(page,'Pause').count(),0);
 assert.equal(await page.evaluate(name=>Object.values(localStorage).some(data=>data.includes(name)),title),false);
});
