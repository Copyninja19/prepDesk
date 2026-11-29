// Equivalent illustrative states only: never opens a real account or user profile.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {startPreview as startAfter} from '../../tests/preview.mjs';
import {startPreview as startBefore} from '../../.sites-release/readiness-baseline/restored/tests/preview.mjs';
const {chromium}=createRequire(import.meta.url)(process.env.PREP_DESK_PLAYWRIGHT||'playwright-core');
const out=new URL('./images/',import.meta.url);await mkdir(out,{recursive:true});
const fixture=JSON.parse(await readFile(new URL('../growth-foundation/migrated-sample.json',import.meta.url),'utf8')).before;
fixture['prep-desk-v1'].queue[0]={id:'task-1',type:'Projects',topic:'Writing',title:'Draft the opening chapter',minutes:25,plannedDate:'2026-11-28',priority:'high'};
const model=runInNewContext(await readFile('web/growth-model.js','utf8')+';({growthDefaults})');
fixture['prep-desk-growth-v3']=JSON.parse(JSON.stringify(model.growthDefaults(fixture)));
fixture['prep-desk-growth-v3'].goals=[
 {id:'goal-1',title:'Write a first draft',description:'Build a steady writing habit, one chapter at a time.',workspaceId:'work',categoryId:null,mode:'tasks',target:1,unit:'',progress:0,deadline:'2026-12-15',status:'active',taskRefs:[{collection:'queue',id:'task-1'}]},
 {id:'goal-2',title:'Read 240 pages',description:'A little reading before the day gets busy.',workspaceId:null,categoryId:null,mode:'target',target:240,unit:'pages',progress:80,deadline:'',status:'active',taskRefs:[]}
];
const before=await startBefore(),after=await startAfter();
const browser=await chromium.launch({executablePath:process.env.PREP_DESK_EDGE||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
const evidence={illustrativeOnly:true,capturedAt:new Date().toISOString(),candidateWorkerSHA256:createHash('sha256').update(await readFile('dist/server/index.js')).digest('hex'),baselineSHA256:'701c1bd2cd0c5481744980697d6d4505f18d84a5b95815148303653d652070ca',captures:[],runtimeErrors:[]};
try{
 for(const [size,viewport] of [['desktop',{width:1440,height:1000}],['phone',{width:390,height:844}]])for(const theme of ['light','dark'])for(const [version,preview] of [['before',before],['after',after]]){
  const context=await browser.newContext({viewport});const page=await context.newPage();page.setDefaultTimeout(12000);
  page.on('pageerror',error=>evidence.runtimeErrors.push({version,size,theme,message:error.message}));
  await page.clock.setFixedTime(Date.parse('2026-11-28T08:00:00Z'));
  await page.goto(preview.url+'/?guest=1#goals');await page.locator('#view h1').waitFor();
  await page.evaluate(({fixture,theme})=>{for(const [key,value] of Object.entries(fixture))localStorage.setItem('guest:'+key,JSON.stringify(value));localStorage.setItem('prep-desk-theme',JSON.stringify(theme))},{fixture,theme});
  await page.reload();await page.locator('#view h1').waitFor();
  if(version==='after')await page.evaluate(()=>writeLocal(onboardingKey(),true));
  for(const [view,route] of [['today','dashboard'],['goals','goals'],['spaces','spaces'],['focus-setup','focus'],['focus-active','focus']]){
   await page.evaluate(route=>location.hash=route,route);await page.locator('#view h1').waitFor();
   if(view==='focus-setup'){
    if(version==='after')await page.getByRole('button',{name:'25 min',exact:true}).click();
    else await page.evaluate(()=>{duration=25;render()});
   }
   if(view==='focus-active'){
    if(version==='after'){
     const purpose=page.locator('.growth-focus-purpose');
     if(await purpose.count()&&!await purpose.evaluate(node=>node.open))await purpose.locator('summary').click();
     await page.getByLabel('Task (optional)',{exact:true}).selectOption('task-1');await page.getByLabel('Goal (optional)',{exact:true}).selectOption('goal-1');
    }
    if(version==='before')await page.evaluate(async()=>{await timerAction('focus',state.queue[0]);render()});
    else await page.getByRole('button',{name:'Start focus',exact:true}).click();
    await page.getByRole('button',{name:'Pause',exact:true}).waitFor();
   }
   await page.evaluate(async()=>{await document.fonts.ready;window.scrollTo(0,0)});await page.waitForTimeout(100);
   const filename=`${version}-${view}-${size}-${theme}.png`;await page.screenshot({path:fileURLToPath(new URL(filename,out)),fullPage:false});
   const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);
   evidence.captures.push({filename,version,view,size,theme,overflow});
   const actual=await page.evaluate(()=>workspaceEntries);assert.deepEqual(actual,fixture,'Viewing or starting Focus does not rewrite records');
  }
  await context.close();
 }
 assert.deepEqual(evidence.runtimeErrors,[]);assert.equal(evidence.captures.filter(c=>c.overflow).length,0);
 await writeFile(new URL('./capture-evidence.json',import.meta.url),JSON.stringify(evidence,null,2)+'\n');
 const sections=[];
 for(const size of ['desktop','phone'])for(const theme of ['light','dark'])for(const view of ['today','goals','spaces','focus-setup','focus-active']){
  const panels=[];for(const version of ['before','after']){const filename=`${version}-${view}-${size}-${theme}.png`;const data=(await readFile(new URL(filename,out))).toString('base64');panels.push(`<figure><figcaption>${version} · ${size} · ${theme}</figcaption><img alt="${version} ${view} ${size} ${theme}" src="data:image/png;base64,${data}"></figure>`)}
  sections.push(`<section><h2>${view} · ${size} · ${theme}</h2><div class="pair ${size}">${panels.join('')}</div></section>`);
 }
 await writeFile(new URL('./compare.html',import.meta.url),`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Prep Desk readiness comparisons</title><style>*{box-sizing:border-box}body{margin:0;padding:30px;background:#f4f1e9;color:#272c28;font:14px/1.6 system-ui}main{max-width:1700px;margin:auto}h1{font-size:30px;letter-spacing:-.04em}h2{font-size:18px;margin:35px 0 12px}p{max-width:90ch}figure{margin:0}figcaption{text-transform:uppercase;font-size:11px;margin-bottom:8px;letter-spacing:.08em}.pair{display:grid;grid-template-columns:1fr 1fr;gap:20px;align-items:start}.pair.phone{grid-template-columns:repeat(2,minmax(0,390px))}img{display:block;width:100%;border:1px solid #cdd0c8}@media(max-width:700px){body{padding:16px}.pair,.pair.phone{grid-template-columns:1fr}}</style><main><h1>Prep Desk · readiness candidate</h1><p>Actual local captures of the frozen 3.0 foundation and this candidate. Equivalent illustrative records, date, viewport and theme; no real account data. Focus setup is 25 minutes on both sides; only the candidate supports selecting a goal in setup. Active Focus uses the same 25-minute task on both sides. These captures show implementation changes, not a comparison with the original pre-Grove application.</p>${sections.join('')}</main></html>`);
 console.log(JSON.stringify({captures:evidence.captures.length,runtimeErrors:evidence.runtimeErrors.length,overflow:evidence.captures.filter(c=>c.overflow).length}));
}finally{await browser.close();before.server.close();after.server.close()}
