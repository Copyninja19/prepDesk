import {createRequire} from 'node:module';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('E:/PrepDesk/.sites-release/browser-tools/node_modules/playwright-core');
await mkdir('docs/focus-first/images',{recursive:true});
const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
const evidence={captures:[],errors:[],checks:[]};
try{
for(const [size,viewport]of [['desktop',{width:1440,height:1000}],['mobile',{width:390,height:844}]])for(const theme of ['light','dark']){
 const p=await browser.newPage({viewport});p.on('pageerror',e=>evidence.errors.push(e.message));await p.clock.setFixedTime(Date.parse('2026-11-28T08:00:00Z'));await p.goto('http://127.0.0.1:8094/');await p.evaluate(theme=>{document.body.classList.toggle('dark',theme==='dark')},theme);await p.evaluate(()=>document.fonts.ready);
 for(const screen of ['today','task','goal','focus','focus-paused','focus-finished','focus-solid']){
  await p.evaluate(screen=>{reset();go('today');if(screen==='task')editTask('t2');if(screen==='goal')go('goals');if(screen.startsWith('focus')){presentation=screen==='focus-solid'?'solid':'overlay';startImmediate();if(screen==='focus-paused'){elapsed=125;running=false}if(screen==='focus-finished'){elapsed=1500;running=false}showFocus();}window.scrollTo(0,0)},screen);
  await p.screenshot({path:`docs/focus-first/images/${screen}-${size}-${theme}.png`});
  const overflow=await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth);assert.equal(overflow,false,screen+' '+size);evidence.captures.push({screen,size,theme,overflow});
  if(screen==='task')await p.evaluate(()=>editor.close());
 }
 await p.evaluate(()=>{cancelSession=()=>{};running=false;sessionActive=false;elapsed=0;go('today');reset()});
 const before=await p.evaluate(()=>percent());await p.getByRole('button',{name:'Complete Revise the first unit',exact:true}).click();assert.equal(await p.evaluate(()=>percent()),50);assert.equal(before,25);
 await p.evaluate(()=>editTask('t2'));await p.getByLabel('What do you want to do?').fill('Edited project task');await p.getByRole('button',{name:'Save changes',exact:true}).click();assert.equal(await p.evaluate(()=>tasks[1].title),'Edited project task');
 await p.evaluate(()=>{startImmediate();elapsed=125;anchor=Date.now();pauseResume()});const paused=await p.evaluate(()=>time());await p.waitForTimeout(100);assert.equal(await p.evaluate(()=>time()),paused);await p.evaluate(()=>finishSession());assert.equal(await p.evaluate(()=>logged),92);
 evidence.checks.push(size+' '+theme+': linked task progress, edit, pause, explicit partial logging');await p.close();
}
assert.deepEqual(evidence.errors,[]);await writeFile('docs/focus-first/evidence.json',JSON.stringify(evidence,null,2));
let sections='';for(const screen of ['today','task','goal','focus','focus-paused','focus-finished','focus-solid'])for(const size of ['desktop','mobile']){sections+=`<h2>${screen} · ${size}</h2><div class="pair ${size}">`;for(const theme of ['light','dark']){const file=`${screen}-${size}-${theme}.png`;sections+=`<figure><figcaption>${theme}</figcaption><img src="data:image/png;base64,${(await readFile('docs/focus-first/images/'+file)).toString('base64')}" alt="${screen} ${size} ${theme}"></figure>`}sections+='</div>'}
await writeFile('docs/focus-first/gallery.html',`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Prep Desk · Focus-first design review</title><style>body{background:#f6f6f2;color:#22334b;font:14px/1.5 system-ui;padding:30px}h1{font-size:28px}h2{margin-top:40px;font-size:18px;text-transform:capitalize}.pair{display:grid;grid-template-columns:1fr 1fr;gap:20px}.pair.mobile{grid-template-columns:repeat(2,minmax(0,390px))}figure{margin:0}img{width:100%;display:block}figcaption{text-transform:uppercase;font-size:11px;margin-bottom:8px}@media(max-width:700px){.pair,.pair.mobile{grid-template-columns:1fr}}</style><h1>Focus first. A calmer everyday desk.</h1><p>Stage A approval study. Identical illustrative data in both themes. Four experiences at 1440×1000 and 390×844. <a href="http://127.0.0.1:8094/">Try the interactive prototype</a>.</p>${sections}</html>`);
console.log(JSON.stringify({captures:evidence.captures.length,errors:evidence.errors,checks:evidence.checks.length}));
}finally{await browser.close()}
