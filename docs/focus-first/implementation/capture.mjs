import {createRequire} from 'node:module';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {startPreview} from '../../../tests/preview.mjs';
const {chromium}=createRequire(import.meta.url)(process.env.PREP_DESK_PLAYWRIGHT||'playwright-core');
const preview=await startPreview(),browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
const dir='docs/focus-first/implementation',evidence={captures:[],errors:[],checks:[]};
await mkdir(dir+'/images',{recursive:true});
try{
for(const size of ['desktop','mobile'])for(const theme of ['light','dark']){
 const context=await browser.newContext({viewport:size==='desktop'?{width:1440,height:1000}:{width:390,height:844},timezoneId:'UTC'}),p=await context.newPage();
 p.setDefaultTimeout(15000);p.on('pageerror',e=>evidence.errors.push(e.message));await p.clock.setFixedTime(Date.parse('2026-11-28T08:00Z'));
 await p.goto(preview.url+'/?guest=1');await p.locator('#view h1').waitFor();
 await p.evaluate(theme=>{
  localStorage.setItem('prep-desk-theme',JSON.stringify(theme));document.documentElement.dataset.theme=theme;
  duration=25;
  state.queue=[{id:'t1',title:'Revise the first unit',deadline:'2026-11-27',type:'General',topic:'Semester',minutes:25},{id:'t2',title:'Draft the project introduction',deadline:'2026-11-29',priority:'high',type:'General',topic:'Project',minutes:25},{id:'t3',title:'Read for twenty minutes',type:'General',topic:'Reading',minutes:20},...['t5','t6'].map(id=>({id,title:id==='t5'?'Revise the second unit':'Work through past papers',type:'General',topic:'Semester',minutes:25,plannedDate:'2026-12-01'}))];
  const base={description:'',workspaceId:null,categoryId:null,target:100,unit:'',progress:0,deadline:'',status:'active',taskRefs:[]};
  growth.goals=[{...base,id:'semester',title:'Prepare for the semester',mode:'tasks',milestones:[{id:'m1',title:'Understand the foundations'},{id:'m2',title:'Apply what you know'}],taskRefs:[{collection:'queue',id:'t1',status:'open',milestoneId:'m1'},{collection:'queue',id:'t4',status:'completed',title:'Summarize the first unit',milestoneId:'m1'},...['t5','t6'].map(id=>({collection:'queue',id,status:'open',milestoneId:'m2'}))]},{...base,id:'reading',title:'Build a reading habit',mode:'target',target:200,progress:80,unit:'pages'}];
  growth.focusSettings={dailyTargetMinutes:120,breakMinutes:5};state.logs=[{id:'sample-log',title:'Morning study',type:'General',topic:'Semester',minutes:90,date:'2026-11-28',focus:{version:1,timeZone:'UTC',segments:[{start:Date.parse('2026-11-28T06:00Z'),end:Date.parse('2026-11-28T07:30Z')}]}}];
  workspaceWrite(growthKey,growth);save();location.hash='dashboard';render();
 },theme);
 const shot=async(scene)=>{await p.evaluate(()=>{scrollTo(0,0);if(document.activeElement?.matches('h1'))document.activeElement.blur()});await p.evaluate(()=>document.fonts.ready);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,scene+' overflow');const file=`${scene}-${size}-${theme}.png`;await p.screenshot({path:dir+'/images/'+file});evidence.captures.push(file)};
 await shot('today');
 if(size==='mobile'){for(const width of [360,375,390,412]){await p.setViewportSize({width,height:812});const box=await p.getByRole('button',{name:'Revise the first unit',exact:true}).boundingBox();assert.ok(box.y+box.height<735,'Next task initially visible at '+width);const target=await p.getByRole('button',{name:'Complete Revise the first unit',exact:true}).boundingBox();assert.ok(target.width>=44&&target.height>=44);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);evidence.checks.push(`${theme} ${width}px next task visible, 44px completion target`)}await p.setViewportSize({width:390,height:844});}
 await p.getByRole('button',{name:'Add task',exact:true}).click();await shot('task');await p.getByRole('button',{name:'Cancel',exact:true}).click();await p.waitForFunction(()=>!document.getElementById('dialog').open&&!history.state?.prepDeskDialog);
 await p.evaluate(()=>{location.hash='goals/semester';render()});await p.getByRole('heading',{name:'Prepare for the semester',exact:true}).waitFor();await shot('goal');
 await p.evaluate(()=>{storeFocus(newSession(state.queue[0],growth.goals[0],25,'countdown'));location.hash='focus';render()});await p.clock.setFixedTime(Date.parse('2026-11-28T08:05Z'));await p.evaluate(()=>tick());await shot('focus-running');
 if(await p.getByRole('button',{name:'Fullscreen',exact:true}).count()){await p.getByRole('button',{name:'Fullscreen',exact:true}).click();const active=await p.evaluate(()=>!!document.fullscreenElement);evidence.checks.push(`${size} ${theme} native fullscreen ${active?'entered':'unavailable; fallback remains usable'}`);if(active)await p.evaluate(()=>document.exitFullscreen())}
 await p.evaluate(()=>{focusPresentation='overlay';render()});await shot('focus-overlay');assert.equal(await p.locator('.sidebar').evaluate(n=>n.inert),true);await p.getByRole('link',{name:'Back to Today',exact:false}).focus();await p.keyboard.press('Shift+Tab');assert.equal(await p.evaluate(()=>!!document.activeElement.closest('.grove-focus-page')),true);evidence.checks.push(`${size} ${theme} inert background and overlay keyboard wrap`);
 await p.getByRole('button',{name:'Pause',exact:true}).click();await p.getByRole('button',{name:'Resume',exact:true}).waitFor();assert.equal(await p.locator('.grove-focus-page').getAttribute('data-state'),'paused');await shot('focus-paused');
 await p.getByRole('button',{name:'Resume',exact:true}).click();await p.getByRole('button',{name:'Pause',exact:true}).waitFor();await p.clock.setFixedTime(Date.parse('2026-11-28T08:25Z'));await p.evaluate(()=>{focusPresentation='solid';tick();render()});assert.equal(await p.locator('.grove-focus-page').getAttribute('data-state'),'finished');await shot('focus-finished');
 await context.close();
}
assert.deepEqual(evidence.errors,[]);await writeFile(dir+'/evidence.json',JSON.stringify(evidence,null,2));
let html='';for(const scene of ['today','task','goal','focus-running','focus-overlay','focus-paused','focus-finished'])for(const size of ['desktop','mobile']){html+=`<h2>${scene} · ${size}</h2><div class="pair ${size}">`;for(const theme of ['light','dark']){const name=`${scene}-${size}-${theme}.png`;html+=`<figure><figcaption>${theme}</figcaption><img src="data:image/png;base64,${(await readFile(dir+'/images/'+name)).toString('base64')}" alt="${scene} ${size} ${theme}"></figure>`}html+='</div>'}
await writeFile(dir+'/gallery.html',`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Focus-first · Working application</title><style>body{background:#f6f6f2;color:#22334b;font:14px/1.5 system-ui;padding:24px}h2{font-size:18px;margin-top:32px}.pair{display:grid;grid-template-columns:1fr 1fr;gap:20px}.mobile{max-width:800px}figure{margin:0}img{width:100%}@media(max-width:700px){.pair{grid-template-columns:1fr}}</style><h1>Focus-first · Working application</h1><p>Actual local application. Identical disposable sample records, 1440×1000 / 390×844, both themes. Production unchanged.</p>${html}</html>`);
console.log(JSON.stringify(evidence));
}finally{await browser.close();preview.server.close()}
