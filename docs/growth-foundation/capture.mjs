// Reproducible, disposable illustrative captures. Never reads a real user account.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {startPreview as startAfter} from '../../tests/preview.mjs';
import {startPreview as startBefore} from '../../.sites-release/grove-package-check/tests/preview.mjs';
const {chromium}=createRequire(import.meta.url)('C:/Users/copyn/AppData/Local/Temp/prepdesk-browser/node_modules/playwright-core');
const directory=new URL('./',import.meta.url),images=new URL('./images/',directory);
await mkdir(images,{recursive:true});
const fixture=JSON.parse(await readFile(new URL('migrated-sample.json',directory),'utf8')).before;
const before=await startBefore(),after=await startAfter();
const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
const evidence={illustrativeOnly:true,capturedAt:new Date().toISOString(),legacyRecordsPreserved:false,runtimeErrors:[],captures:[]};
try{
 for(const [size,viewport] of [['desktop',{width:1440,height:1000}],['phone',{width:390,height:844}]]){
  for(const theme of ['light','dark']){
   for(const [version,preview] of [['before',before],['after',after]]){
    const page=await browser.newPage({viewport});page.setDefaultTimeout(12000);
    page.on('pageerror',error=>evidence.runtimeErrors.push({version,size,theme,message:error.message}));
    await page.goto(preview.url+'/?guest=1');await page.locator('#view h1').waitFor();
    await page.evaluate(({fixture,theme})=>{for(const [key,value] of Object.entries(fixture))localStorage.setItem('guest:'+key,JSON.stringify(value));localStorage.setItem('prep-desk-theme',JSON.stringify(theme))},{fixture,theme});
    await page.reload();await page.locator('#view h1').waitFor();assert.equal(await page.locator('html').getAttribute('data-theme'),theme);
    if(version==='after'){
     await page.evaluate(()=>location.hash='goals');
     await page.getByRole('button',{name:'Add goal',exact:true}).click();await page.getByLabel('Goal title').fill('Finish the essay');await page.getByLabel('Description').fill('Make steady space for a thoughtful first draft.');await page.getByLabel('Track progress').selectOption('tasks');await page.getByLabel('Write an essay',{exact:true}).check();await page.getByLabel('Workspace (optional)').selectOption('student');await page.getByLabel('Deadline (optional)').fill('2026-11-30');
     await page.getByRole('button',{name:'Save',exact:true}).click();await page.locator('#dialog').waitFor({state:'hidden'});
     await page.getByRole('button',{name:'Add goal',exact:true}).click();await page.getByLabel('Goal title').fill('Read 240 pages');await page.getByLabel('Description').fill('A personal goal, independent of any workspace.');await page.getByLabel('Track progress').selectOption('target');await page.getByLabel('Current progress').fill('80');await page.getByLabel('Target',{exact:true}).fill('240');await page.getByLabel('Unit',{exact:true}).fill('pages');
     await page.getByRole('button',{name:'Save',exact:true}).click();await page.locator('#dialog').waitFor({state:'hidden'});
     const unchanged=await page.evaluate(()=>Object.fromEntries(Object.entries(workspaceEntries).filter(([key])=>key!=='prep-desk-growth-v3')));assert.deepEqual(unchanged,fixture);evidence.legacyRecordsPreserved=true;
    }
    for(const [view,route] of (version==='after'?[['today','dashboard'],['goals','goals'],['spaces','spaces'],['focus','focus']]:[['today','dashboard'],['focus','focus']])){
     await page.evaluate(route=>location.hash=route,route);await page.locator('#view h1').waitFor();
     if(view==='focus'){await page.getByRole('button',{name:'Start focus',exact:true}).click();await page.getByRole('button',{name:'Pause',exact:true}).waitFor();}
     await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(150);
     const filename=version+'-'+view+'-'+size+'-'+theme+'.png';await page.screenshot({path:new URL(filename,images).pathname.slice(1),fullPage:true});
     const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);
     evidence.captures.push({filename,version,view,size,theme,overflow});
    }
    await page.close();
   }
  }
 }
 assert.deepEqual(evidence.runtimeErrors,[]);assert.equal(evidence.captures.filter(c=>c.overflow).length,0);
 const embed=async filename=>'data:image/png;base64,'+(await readFile(new URL(filename,images))).toString('base64');
 let body='';
 for(const size of ['desktop','phone'])for(const theme of ['light','dark']){
  body+='<section><h2>'+size+' · '+theme+'</h2>';
  for(const view of ['today','focus','goals','spaces']){
   body+='<h3>'+({today:'Today',focus:'Active Focus',goals:'Goals',spaces:'Workspace preferences'}[view])+'</h3><div class="comparison '+(size==='phone'?'phone':'')+'">';
   for(const version of ['before','after']){
    const capture=evidence.captures.find(c=>c.version===version&&c.view===view&&c.size===size&&c.theme===theme);
    body+='<figure><figcaption>'+version.toUpperCase()+(version==='before'?' · frozen Grove release':' · growth foundation')+'</figcaption>'+(capture?'<a href="'+await embed(capture.filename)+'"><img loading="lazy" alt="'+version+' '+view+' '+size+' '+theme+'" src="'+await embed(capture.filename)+'"></a>':'<div class="absent">This view did not exist in the Grove release.</div>')+'</figure>';
   }
   body+='</div>';
  }
  body+='</section>';
 }
 const html='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Prep Desk — growth foundation comparison</title><style>*{box-sizing:border-box}body{margin:0;padding:40px;background:#f3f2ed;color:#252a24;font:14px/1.6 system-ui,sans-serif}main{max-width:1600px;margin:auto}h1{font-size:34px;letter-spacing:-.04em;margin:0}header p{max-width:850px;color:#60675c}h2{text-transform:capitalize;font-size:24px;margin-top:50px;border-top:1px solid #ccd0c6;padding-top:30px}h3{font-size:18px;margin:30px 0 12px}.comparison{display:grid;grid-template-columns:1fr 1fr;gap:20px;align-items:start}figure{margin:0}figcaption{font-size:11px;letter-spacing:.06em;color:#626a5b;margin:0 0 8px}img{display:block;width:100%;height:auto;border:1px solid #d0d4c9;border-radius:6px}.phone{grid-template-columns:repeat(2,minmax(0,390px));justify-content:start}.absent{min-height:180px;display:grid;place-items:center;padding:25px;border:1px dashed #b9c0b0;color:#69735e;border-radius:6px}.evidence{background:#e4eadd;padding:15px 20px;border-radius:6px;margin:24px 0;font-size:13px}a{color:inherit}@media(max-width:700px){body{padding:20px}.comparison{grid-template-columns:1fr}h1{font-size:27px}}</style><main><header><h1>Prep Desk: growth foundation</h1><p>Actual local application captures of the frozen Grove release and the integrated candidate. All records are illustrative fixtures in disposable guest browser contexts. No account data was used.</p><div class="evidence">Same legacy records on both sides. Goals were created through the candidate UI. Original legacy collections remained byte-for-byte equivalent as JSON values. 24 captures · desktop 1440px / phone 390px · light / dark · no runtime errors or horizontal overflow.</div><p>Today retains the existing task, study and nutrition workflows. The foundation adds independent goals, optional workspace organization, a grouped neutral sidebar and the Focus presentation. Goals and workspace preferences have no matching earlier view. The timer remains the existing timer engine.</p></header>'+body+'</main></html>';
 await writeFile(new URL('compare.html',directory),html);
 await writeFile(new URL('capture-evidence.json',directory),JSON.stringify(evidence,null,2)+'\n');
 console.log(JSON.stringify({captures:evidence.captures.length,runtimeErrors:evidence.runtimeErrors.length,overflow:evidence.captures.filter(c=>c.overflow).length,legacyRecordsPreserved:evidence.legacyRecordsPreserved,comparison:new URL('compare.html',directory).pathname}));
}finally{await browser.close();before.server.close();after.server.close()}
