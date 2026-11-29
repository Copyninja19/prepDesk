import {revealTaskDetails,revealDailyTools} from './ui.mjs';
import assert from 'node:assert/strict';
import {after,before,test} from 'node:test';
import {createRequire} from 'node:module';
import {startPreview} from './preview.mjs';

const {chromium}=createRequire(import.meta.url)(process.env.PREP_DESK_PLAYWRIGHT||'playwright-core');
let browser,server,url;
const epoch=Date.parse('2026-11-19T08:00:00Z');
const button=(page,name)=>page.getByRole('button',{name,exact:true});
before(async()=>{({server,url}=await startPreview());browser=await chromium.launch({executablePath:process.env.PREP_DESK_EDGE||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'})});
after(async()=>{await browser?.close();server?.close()});
async function setup(t){
 const context=await browser.newContext();t.after(()=>context.close());
 const page=await context.newPage();page.setDefaultTimeout(5000);await page.clock.setFixedTime(epoch);
 await page.goto(url+'/?guest=1#focus');await page.locator('#view h1').waitFor();return page;
}
async function clock(page,time){await page.clock.setFixedTime(time);await page.evaluate(()=>tick())}
async function reload(page){await page.reload();await page.locator('#view h1').waitFor()}
async function fillLog(page){await button(page,'Log session').click();await revealTaskDetails(page);await page.getByLabel('Topic or project').fill('Personal');await page.getByLabel('Title',{exact:true}).fill('A focused session')}

test('idle setup switches modes, validates custom duration and starts the selected countdown',async t=>{
 const page=await setup(t);
 await button(page,'Stopwatch').click();assert.equal(await page.locator('#clock').textContent(),'00:00');
 await button(page,'Countdown').click();await page.getByText('Custom duration',{exact:true}).click();
 await page.getByLabel('Minutes',{exact:true}).fill('0');await button(page,'Apply').click();
 assert.equal(await page.evaluate(()=>focusView().duration),10,'invalid duration cannot change setup');
 await page.getByLabel('Minutes',{exact:true}).fill('7');await button(page,'Apply').click();
 await button(page,'Start focus').click();await button(page,'Pause').waitFor();
 assert.equal(await page.locator('#clock').textContent(),'07:00');
 assert.equal(await page.evaluate(()=>focusView().mode),'countdown');
 await clock(page,epoch+180000);assert.equal(await page.locator('#clock').textContent(),'04:00');
 const progress=await page.locator('[data-focus-progress]').getAttribute('aria-valuenow');assert.equal(Number(progress),43);
});

test('stopwatch measures anchors across navigation, reload, sleep and pause without counting paused time',async t=>{
 const page=await setup(t);await button(page,'Stopwatch').click();await button(page,'Start focus').click();await button(page,'Pause').waitFor();
 await clock(page,epoch+125000);assert.equal(await page.locator('#clock').textContent(),'02:05');
 await button(page,'Leave immersive view').click();assert.equal(await page.locator('.focus-session-active').count(),0);
 await page.evaluate(()=>location.hash='queue');await page.locator('#view h1').waitFor();
 await clock(page,epoch+325000);await page.evaluate(()=>location.hash='focus');await button(page,'Pause').waitFor();
 await reload(page);assert.equal(await page.locator('#clock').textContent(),'05:25');
 await button(page,'Pause').click();await button(page,'Resume').waitFor();
 await clock(page,epoch+925000);await reload(page);assert.equal(await page.locator('#clock').textContent(),'05:25');
 await button(page,'Resume').click();await button(page,'Pause').waitFor();await clock(page,epoch+990000);await reload(page);
 assert.equal(await page.locator('#clock').textContent(),'06:30');
 await fillLog(page);assert.equal(await page.locator('[name=minutes]').inputValue(),'6');
 await button(page,'Cancel').click();assert.equal(await button(page,'Pause').count(),1);
});

test('expired countdown is bounded, never auto logs and legacy sessions still restore',async t=>{
 const page=await setup(t);await button(page,'Start focus').click();await button(page,'Pause').waitFor();
 await page.evaluate(()=>{const old={...session};delete old.mode;localStorage.setItem(timerKey,JSON.stringify(old))});
 await clock(page,epoch+900000);await reload(page);
 assert.equal(await page.locator('#clock').textContent(),'00:00');assert.equal(await page.evaluate(()=>state.logs.length),0);
 assert.equal(await page.locator('[data-focus-progress]').getAttribute('aria-valuenow'),'100');
 await fillLog(page);assert.equal(await page.locator('[name=minutes]').inputValue(),'10');
 await button(page,'Save').click();await page.locator('#dialog').waitFor({state:'hidden'});
 assert.equal(await page.evaluate(()=>state.logs.length),1);
});

test('linked goal snapshot survives deletion and duplicate tabs log a session once',async t=>{
 const page=await setup(t);
 await page.evaluate(()=>{growth.goals.push({id:'book-goal',title:'Read a book',description:'',workspaceId:null,categoryId:null,mode:'manual',target:100,unit:'',progress:0,deadline:'',status:'active',taskRefs:[]});workspaceWrite(growthKey,growth);render()});
 await page.getByLabel('Goal (optional)').selectOption('book-goal');await button(page,'Stopwatch').click();
 await button(page,'Start focus').click();await button(page,'Pause').waitFor();await clock(page,epoch+125000);
 await page.evaluate(()=>{growth.goals=[];save();render()});assert.equal(await page.locator('#view').getByText('Read a book',{exact:true}).count(),1);
 await fillLog(page);
 const other=await page.context().newPage();await other.clock.setFixedTime(epoch+125000);await other.goto(url+'/?guest=1#focus');await other.locator('#view h1').waitFor();await fillLog(other);
 await button(page,'Save').click();await page.locator('#dialog').waitFor({state:'hidden'});await button(other,'Save').click();
 await reload(page);assert.equal(await page.evaluate(()=>state.logs.length),1);
 assert.equal(await page.evaluate(()=>state.logs[0].goalId),'book-goal');
 assert.equal(await page.evaluate(()=>state.logs[0].goalTitle),'Read a book');
 await page.evaluate(()=>openEditor('log',state.logs[0]));await button(page,'Save').click();await page.locator('#dialog').waitFor({state:'hidden'});
 assert.equal(await page.evaluate(()=>state.logs[0].goalId),'book-goal','editing historical log preserves the link');
});

test('immersive focus traps keyboard, restores focus on exit and allows returning without losing time',async t=>{
 const page=await setup(t);await button(page,'Start focus').click();await button(page,'Pause').waitFor();
 assert.equal(await page.locator('[role=dialog][aria-modal=true]').count(),1);
 assert.equal(await page.locator('.sidebar').evaluate(node=>node.inert),true);
 await button(page,'Leave immersive view').focus();await page.keyboard.press('Shift+Tab');
 assert.equal(await page.evaluate(()=>!!document.activeElement.closest('.grove-focus-page')),true);
 await button(page,'Leave immersive view').click();await button(page,'Enter immersive view').waitFor();
 assert.equal(await button(page,'Enter immersive view').evaluate(node=>node===document.activeElement),true);
 await button(page,'Enter immersive view').click();await page.keyboard.press('Escape');
 await page.waitForFunction(()=>location.hash==='#dashboard');assert.equal(await page.evaluate(()=>focusView().active),true);
 assert.equal(await page.locator('.sidebar').evaluate(node=>node.inert),false);
 await page.evaluate(()=>location.hash='focus');await button(page,'Pause').waitFor();
 assert.equal(await page.locator('#clock').textContent(),'10:00');
});

test('stopwatch bounds unattended time, preserves a canceled discard and never auto logs',async t=>{
 const page=await setup(t);await button(page,'Stopwatch').click();await button(page,'Start focus').click();await button(page,'Pause').waitFor();
 await clock(page,epoch+172800000);assert.equal(await page.locator('#clock').textContent(),'1440:00');
 assert.equal(await page.locator('[data-focus-progress]').getAttribute('aria-valuenow'),'100');
 assert.equal(await page.evaluate(()=>state.logs.length),0);
 const dismissed=new Promise((resolve,reject)=>page.once('dialog',dialog=>dialog.dismiss().then(resolve,reject)));await button(page,'Reset').click();await dismissed;
 assert.equal(await page.evaluate(()=>focusView().active),true);
 const accepted=new Promise((resolve,reject)=>page.once('dialog',dialog=>dialog.accept().then(resolve,reject)));await button(page,'Reset').click();await accepted;await button(page,'Start focus').waitFor();
 assert.equal(await page.evaluate(()=>state.logs.length),0);
});

test('Today quick timer starts a countdown after stopwatch setup was selected elsewhere',async t=>{
 const page=await setup(t);await button(page,'Stopwatch').click();
 await page.evaluate(()=>location.hash='dashboard');await page.locator('#view h1').waitFor();
 await page.getByText('More for your day',{exact:true}).click();
 await revealDailyTools(page);await page.locator('#quickTimer summary').click();await page.locator('#quickTimer [data-act=timer]').click();await button(page,'Pause').waitFor();
 assert.equal(await page.evaluate(()=>focusView().mode),'countdown');
 assert.equal(await page.locator('#clock').getAttribute('aria-label'),'Time remaining');
});

test('phone setup keeps Start focus visible while optional task and goal bindings remain usable',async t=>{
 const page=await setup(t);await page.setViewportSize({width:375,height:812});await reload(page);
 await page.evaluate(()=>{state.queue.push({id:'reading-task',type:'General',topic:'Reading',title:'Read a chapter',minutes:10});growth.goals.push({id:'reading-goal',title:'Read more books',description:'',workspaceId:null,categoryId:null,mode:'manual',target:100,unit:'',progress:0,deadline:'',status:'active',taskRefs:[]});workspaceWrite(growthKey,growth);save();render()});
 const start=await button(page,'Start focus').boundingBox();
 const navigation=await page.locator('.bottom-nav').boundingBox();
 assert.ok(start&&start.y>=0&&start.y+start.height<=Math.min(812,navigation?.y??812),'primary action fits above mobile navigation before scrolling');
 const purpose=page.locator('.growth-focus-purpose');assert.equal(await purpose.getAttribute('open'),null);
 await purpose.locator('summary').click();await page.getByLabel('Task (optional)').selectOption('reading-task');
 await page.getByLabel('Goal (optional)').selectOption('reading-goal');await purpose.locator('summary').click();
 await button(page,'Start focus').click();await button(page,'Pause').waitFor();
 assert.equal(await page.evaluate(()=>focusView().task.title),'Read a chapter');
 assert.equal(await page.evaluate(()=>focusView().goal.title),'Read more books');
});
