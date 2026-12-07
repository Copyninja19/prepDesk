import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {test} from 'node:test';
import {startPreview} from './preview.mjs';
import {entries,mutation} from './rollback-fixture.mjs';
const {chromium}=createRequire(import.meta.url)(process.env.PREP_DESK_PLAYWRIGHT||'playwright-core');
for(const guest of [true,false])test(guest?'guest compatibility':'account compatibility',async()=>{
 const {url,server}=await startPreview();
 let browser;
 try {
  browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
  const page=await browser.newPage({viewport:{width:360,height:800},serviceWorkers:'block'});
  const data=entries('Ordinary task'),key='prep-desk-v1',core=data[key];
  core.taskSeries=[{id:'series1',title:'Solve 3 DSA questions',plannedDate:'2026-12-07',repeat:'Weekly',type:'DSA',topic:'Practice',minutes:10,weekdays:[1,3,5]}];
  core.taskExceptions=[{id:'series1_2026-12-09',seriesId:'series1',original:'2026-12-09',movedTo:'2026-12-10'}];
  const path=url+(guest?'/?guest=1':'/')+'#dashboard';
  if(guest){
   await page.goto(path);
   await page.evaluate(data=>Object.entries(data).forEach(([k,v])=>localStorage.setItem('guest:'+k,JSON.stringify(v))),data);
  }else{
   await page.goto(url+'/__test_signin?actor=alice');
   const before=await (await page.request.get(url+'/api/workspace')).json();
   const saved=await page.request.put(url+'/api/workspace',{headers:{Origin:url},data:mutation(before,data)});
   assert.equal(saved.status(),200);
  }
  await page.goto(path);await page.reload();
  await page.getByRole('button',{name:'Complete Ordinary task',exact:true}).click({timeout:5000});
  await page.waitForFunction(()=>!state.queue.length&&!draft&&!busy);
  await page.reload();await page.waitForFunction(()=>typeof state!=='undefined' && state.logs.some(row=>row.title==='Ordinary task'));
  const persisted=guest?await page.evaluate(k=>JSON.parse(localStorage.getItem('guest:'+k)),key):(await (await page.request.get(url+'/api/workspace')).json()).entries[key];
  assert.deepEqual(persisted.taskSeries,core.taskSeries);
  assert.deepEqual(persisted.taskExceptions,core.taskExceptions);
  assert.equal(persisted.queue.length,0);
  assert.equal(persisted.logs.filter(x=>x.title==='Ordinary task').length,1);
 }finally{await browser?.close();server.close()}
});

