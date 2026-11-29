import {readFile,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PREP_DESK_PLAYWRIGHT||'playwright-core');
const root=new URL('./',import.meta.url),source=await readFile(new URL('prototype.html',root));
const server=createServer((request,response)=>{response.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});response.end(source)}).listen(0,'127.0.0.1');await once(server,'listening');
const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'}),url='http://127.0.0.1:'+server.address().port;
const results=[];
const check=(name,fn)=>fn().then(()=>{results.push(name);console.log('PASS '+name)});
async function page(options={}){const p=await browser.newPage(options);p.setDefaultTimeout(8000);await p.clock.install({time:new Date('2026-11-20T08:00:00Z')});await p.goto(url);await p.getByRole('heading',{level:1,name:'Today',exact:true}).waitFor();await p.clock.pauseAt(new Date('2026-11-20T08:01:00Z'));return p}
const visible=async(p,selector)=>p.locator(selector).waitFor({state:'visible'});
try{
 await check('workspace preferences preserve shared records and survive reload',async()=>{
  const p=await page();await p.getByRole('button',{name:'Manage workspaces',exact:true}).click();
  await p.getByLabel('Workspace name Work',{exact:true}).fill('Studio');await p.getByLabel('Workspace name Work',{exact:true}).press('Tab');
  await p.getByLabel('Enable Work',{exact:true}).uncheck();await p.getByRole('button',{name:'Done',exact:true}).click();
  assert.equal(await p.evaluate(()=>data.tasks.filter(t=>t.workspace==='work').length),1);
  assert.equal(await p.locator('#workspaceNav').getByRole('button',{name:'Studio',exact:true}).count(),0);
  await p.reload();assert.equal(await p.evaluate(()=>data.workspaces.find(w=>w.id==='work').name),'Studio');
  await p.getByRole('button',{name:'Manage workspaces',exact:true}).click();await p.getByLabel('New workspace name').fill('Family');await p.getByRole('button',{name:'Add workspace',exact:true}).click();
  await p.getByRole('button',{name:'Done',exact:true}).click();await p.locator('#workspaceNav').getByRole('button',{name:'Family',exact:true}).click();
  await p.getByRole('heading',{level:1,name:'Family',exact:true}).waitFor();await p.close();
 });
 await check('stopwatch pauses, reloads, returns and logs measured partial time once',async()=>{
  const p=await page();await p.locator('#desktopNav [data-route=focus]').click();await p.getByRole('button',{name:'Stopwatch',exact:true}).click();await p.getByRole('button',{name:'Begin focus',exact:true}).click();
  await p.clock.fastForward(45000);assert.equal(await p.locator('#focusClock').textContent(),'00:45');
  await p.locator('#pauseButton').click();await p.clock.fastForward(90000);assert.equal(await p.locator('#focusClock').textContent(),'00:45');
  await p.getByRole('button',{name:'Back to your desk',exact:true}).click();await p.reload();
  await p.getByRole('button',{name:'Open active focus session',exact:true}).click();assert.equal(await p.locator('#focusClock').textContent(),'00:45');
  await p.locator('#pauseButton').click();await p.clock.fastForward(15000);await p.getByRole('button',{name:'Finish & log',exact:true}).click();
  await p.getByRole('button',{name:'Save session',exact:true}).click();
  assert.equal(await p.evaluate(()=>data.logs.length),1);assert.equal(await p.evaluate(()=>data.logs[0].elapsedMs),60000);
  assert.equal(await p.evaluate(()=>data.tasks.find(t=>t.id==='t1').done),false);await p.close();
 });
 await check('Pomodoro break remains separate from logged work and never auto-starts future work',async()=>{
  const p=await page();await p.locator('#desktopNav [data-route=focus]').click();await p.getByLabel('Minutes',{exact:true}).fill('1');await p.getByRole('button',{name:'Begin focus',exact:true}).click();
  await p.clock.fastForward(60000);assert.equal(await p.locator('#focusStatus').textContent(),'Time is up');assert.equal(await p.evaluate(()=>data.logs.length),0);
  await p.locator('[data-break=short]').click();await p.getByRole('button',{name:'Save & begin break',exact:true}).click();
  assert.equal(await p.evaluate(()=>data.session.phase),'short');assert.equal(await p.evaluate(()=>data.logs.length),1);
  await p.clock.fastForward(900000);assert.equal(await p.evaluate(()=>data.session.phase),'short');assert.equal(await p.evaluate(()=>data.logs.length),1);
  await p.getByRole('button',{name:'End break',exact:true}).click();assert.equal(await p.evaluate(()=>data.session),null);await p.close();
 });
 await check('failed log persistence preserves the session and allows exactly one retry',async()=>{
  const p=await page();await p.getByRole('button',{name:'Begin focus',exact:true}).click();await p.clock.fastForward(10000);await p.getByRole('button',{name:'Finish & log',exact:true}).click();
  await p.evaluate(()=>{window.restoreStorage=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw new DOMException('Quota exceeded','QuotaExceededError')}});
  await p.getByRole('button',{name:'Save session',exact:true}).click();await p.locator('#logNotice').filter({hasText:/could not/i}).waitFor();
  assert.deepEqual(await p.evaluate(()=>[data.logs.length,Boolean(data.session)]),[0,true]);
  await p.evaluate(()=>Storage.prototype.setItem=window.restoreStorage);await p.getByRole('button',{name:'Save session',exact:true}).click();
  assert.equal(await p.evaluate(()=>data.logs.length),1);assert.equal(await p.evaluate(()=>data.logs[0].elapsedMs),10000);await p.close();
 });
 await check('actual task duration, keyboard search and reduced motion work',async()=>{
  const p=await page({reducedMotion:'reduce'});await p.getByRole('button',{name:'Focus on Draft the opening argument',exact:true}).click();
  assert.equal(await p.evaluate(()=>data.session.durationMs),3000000);
  assert.equal(await p.locator('#app').evaluate(el=>getComputedStyle(el).filter),'none');
  await p.keyboard.press('Escape');assert.equal(await p.locator('#focusDialog').evaluate(el=>el.open),false);
  await p.keyboard.press('Control+k');await p.getByRole('searchbox').fill('research');await p.keyboard.press('Escape');assert.equal(await p.locator('#searchDialog').evaluate(el=>el.open),false);await p.close();
 });
 await check('desktop and phone navigation/Focus fit both themes',async()=>{
  for(const [device,width,height] of [['desktop',1440,1000],['phone',390,844],['small-phone',320,812]])for(const theme of ['light','dark']){
   const p=await page({viewport:{width,height}});const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.evaluate(theme=>{data.theme=theme;document.documentElement.dataset.theme=theme;save();render()},theme);
   await p.evaluate(()=>document.fonts.ready);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await p.screenshot({path:fileURLToPath(new URL('images/'+device+'-'+theme+'-today.png',root))});
   if(width<900){await p.getByRole('button',{name:'More',exact:true}).click();await p.screenshot({path:fileURLToPath(new URL('images/'+device+'-'+theme+'-navigation.png',root))});await p.keyboard.press('Escape')}
   await p.getByRole('button',{name:'Begin focus',exact:true}).click();await p.locator('#focusClock').waitFor();
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await p.screenshot({path:fileURLToPath(new URL('images/'+device+'-'+theme+'-focus.png',root))});
   assert.deepEqual(errors,[]);await p.close();
  }
 });
 const zip=await readFile(new URL('../../PrepDesk-release.zip',root));assert.equal(createHash('sha256').update(zip).digest('hex'),'8031a3713323ae955b0cf3759efb4204013854c2dfc72911e49b9776333866fe');
 const baseline=JSON.parse(await readFile(new URL('../../.sites-release/grove-package-check/RELEASE-MANIFEST.json',root),'utf8'));
 const files=baseline.filter(n=>/^(web|worker|drizzle|scripts|tests|\.openai)\//.test(n.path));
 for(const item of files){const bytes=await readFile(new URL('../../'+item.path,root));assert.equal(createHash('sha256').update(bytes).digest('hex'),item.sha256,item.path)}
 results.push('Grove ZIP and '+files.length+' application/config/test source hashes unchanged');
 await writeFile(new URL('verification.json',root),JSON.stringify({checks:results,appChanged:false,productionChanged:false},null,2));
 console.log(results.at(-1));
}finally{await browser.close();server.close()}
