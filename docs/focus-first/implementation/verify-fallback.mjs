import {pathToFileURL} from 'node:url';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
const root=resolve(process.argv[2]&&!process.argv[2].startsWith('--')?process.argv[2]:'.sites-release/focus-first-fallback');
const {default:worker}=await import(pathToFileURL(root+'/dist/server/index.js'));
const {openDatabase}=await import(pathToFileURL(root+'/tests/database.mjs'));
const DB=openDatabase(),ctx=vm.createContext({});vm.runInContext(readFileSync(root+'/web/growth-model.js','utf8'),ctx);
const growth=ctx.growthDefaults({});growth.focusSettings={dailyTargetMinutes:120,breakMinutes:5};
growth.goals=[{id:'g',title:'Preserved',description:'',workspaceId:null,categoryId:null,mode:'tasks',target:100,unit:'',progress:0,deadline:'',status:'active',milestones:[{id:'m',title:'First'}],taskRefs:[{collection:'queue',id:'t',milestoneId:'m',status:'open'}]}];
const entries={'prep-desk-growth-v3':JSON.parse(JSON.stringify(growth)),'prep-desk-v1':{stack:'',goal:5,queue:[{id:'t',title:'Retained task',type:'General',topic:'General',minutes:10,deadline:'2026-11-28'}],logs:[{id:'l',title:'Measured',type:'General',topic:'General',date:'2026-11-28',minutes:1,notes:'',focus:{version:1,timeZone:'UTC',segments:[{start:100,end:60100}]}}]}};
const call=(method,body)=>worker.fetch(new Request('https://fallback.test/api/workspace',{method,headers:{'oai-authenticated-user-id':'alice',Origin:'https://fallback.test','Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})}),{DB});
let base=await (await call('GET')).json();
const mutation=(schema)=>({scope:base.scope,generation:base.generation,revision:base.revision,mutation:crypto.randomUUID(),clientSchema:schema,entries});
let response=await call('PUT',mutation(4));assert.equal(response.status,200,await response.clone().text());base=await response.json();
assert.deepEqual((await (await call('GET')).json()).entries,entries);
response=await call('PUT',mutation(3));assert.equal(response.status,426);
response=await call('PUT',mutation(4));assert.equal(response.status,200,await response.clone().text());
assert.deepEqual((await (await call('GET')).json()).entries,entries);
assert.match(readFileSync(root+'/web/focus-first-today.js','utf8'),/original daily composition/);
assert.match(readFileSync(root+'/web/shell.js','utf8'),/More/);
console.log('Fallback verified: extension-aware write/read/retry, old writer rejected, canonical records + evidence retained, conservative shell restored.');
if(process.argv.includes('--browser')){
 const {createRequire}=await import('node:module');const {chromium}=createRequire(import.meta.url)(process.env.PREP_DESK_PLAYWRIGHT||'playwright-core');
 const {startPreview}=await import(pathToFileURL(root+'/tests/preview.mjs'));const preview=await startPreview(),browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
 try{
  const page=await browser.newPage();page.setDefaultTimeout(15000);
  await page.route('**/api/workspace',async route=>{const request=route.request(),headers=new Headers(request.headers());headers.set('oai-authenticated-user-id','alice');const reply=await worker.fetch(new Request(request.url(),{method:request.method(),headers,...(['GET','HEAD'].includes(request.method())?{}:{body:request.postDataBuffer()})}),{DB});await route.fulfill({status:reply.status,headers:Object.fromEntries(reply.headers),body:Buffer.from(await reply.arrayBuffer())})});
  await page.goto(preview.url+'/__test_signin?actor=alice');await page.goto(preview.url+'/#queue');await page.locator('[data-act=editTask][data-id=t]').click();await page.locator('.focus-task-details summary').click();await page.getByLabel('Title',{exact:true}).fill('Edited through fallback');await page.getByRole('button',{name:'Save',exact:true}).click();await page.locator('#dialog').waitFor({state:'hidden'});await page.getByRole('status').filter({hasText:'Workspace saved.'}).first().waitFor();
  const saved=(await (await call('GET')).json()).entries;assert.equal(saved['prep-desk-v1'].queue[0].title,'Edited through fallback');assert.deepEqual(saved['prep-desk-growth-v3'],entries['prep-desk-growth-v3']);assert.deepEqual(saved['prep-desk-v1'].logs,entries['prep-desk-v1'].logs);
  await page.evaluate(()=>location.hash='dashboard');await page.getByRole('heading',{name:'Today',exact:true,level:1}).waitFor();assert.equal(await page.locator('.ff-focus-hero').count(),0);
  console.log('Fallback browser verified: conservative Today + real task edit retain milestone/settings/Focus extensions.');
 }finally{await browser.close();preview.server.close()}
}
