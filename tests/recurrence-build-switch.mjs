import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {before,after,test} from 'node:test';
import {startPreview} from './preview.mjs';
import {entries} from './rollback-fixture.mjs';

const {chromium}=createRequire(import.meta.url)(process.env.PREP_DESK_PLAYWRIGHT||'playwright-core');
const key='prep-desk-v1';
const recurrence={
 taskSeries:[{id:'series1',title:'Solve 3 DSA questions',plannedDate:'2026-12-07',repeat:'Weekly',type:'DSA',topic:'Practice',minutes:10,weekdays:[1,3,5]}],
 taskExceptions:[{id:'series1_2026-12-09',seriesId:'series1',original:'2026-12-09',movedTo:'2026-12-10'}]
};
let directory,older,browser;
before(async()=>{
 directory=await mkdtemp(join(tmpdir(),'prepdesk-older-'));
 const archive=join(directory,'old.tar');
 execFileSync('git',['archive','--format=tar','-o',archive,'19e1e51fe26059fc83f0a36ce2c2e29c9d3b3bb2','web','worker','scripts','drizzle']);
 execFileSync('tar',['-xf',archive,'-C',directory]);
 execFileSync(process.execPath,['scripts/build.mjs'],{cwd:directory});
 older=(await import(pathToFileURL(join(directory,'dist/server/index.js')))).default;
 browser=await chromium.launch({executablePath:process.env.PREP_DESK_EDGE||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
});
after(async()=>{await browser?.close();if(directory)await rm(directory,{recursive:true,force:true})});

for(const guest of [true,false])for(const alreadyOpen of [false,true]){
 test((guest?'guest':'account')+' / '+(alreadyOpen?'already open':'fresh revision'),async t=>{
  const {url,server}=await startPreview();
  const context=await browser.newContext({viewport:{width:360,height:800},serviceWorkers:'block'});
  try{
   const path=url+(guest?'/?guest=1':'/')+'#dashboard';
   const writer=await context.newPage();
   if(!guest)await writer.goto(url+'/__test_signin?actor=alice');
   await writer.goto(path);
   await writer.waitForFunction(()=>typeof state!=='undefined'&&remote);
   async function writeCore(fields){
    assert.equal(await writer.evaluate(fields=>workspaceWrite(key,Object.assign(state,fields)),fields),true);
    await writer.waitForFunction(()=>!busy&&!draft);
   }
   await writeCore(entries('Ordinary task')[key]);
   const old=await context.newPage();
   let oldScripts=0;
   await old.route(url+'/**',async route=>{
    const u=new URL(route.request().url());
    if(u.pathname.startsWith('/api/'))return route.continue();
    const headers=guest?{}:{'oai-authenticated-user-id':'alice'};
    const result=await older.fetch(new Request(u,{headers}),{});
    if(u.pathname==='/app.js'&&result.ok)oldScripts++;
    await route.fulfill({status:result.status,headers:Object.fromEntries(result.headers),body:Buffer.from(await result.arrayBuffer())});
   });
   const complete=old.getByRole('button',{name:'Complete Ordinary task',exact:true});
   async function openOlder(){
    await old.goto(path);await complete.waitFor({timeout:8000});assert.ok(oldScripts>0);
   }
   if(alreadyOpen){await openOlder();assert.equal(await old.evaluate(()=>Boolean(state.taskSeries)),false)}
   await writeCore(recurrence);
   if(!alreadyOpen){await openOlder();assert.deepEqual(await old.evaluate(()=>state.taskExceptions),recurrence.taskExceptions)}
   await complete.click();
   await old.waitForFunction(()=>Boolean(conflict)||(!busy&&!draft&&state.logs.some(row=>row.title==='Ordinary task')));
   const blocked=await old.evaluate(()=>Boolean(conflict));
   if(blocked){await old.locator('#recovery').waitFor();assert.match(await old.locator('#recovery').innerText(),/draft|conflict|saved/i)}
   const readerContext=guest?context:await browser.newContext({serviceWorkers:'block'});
   try{
    const reader=await readerContext.newPage();
    if(!guest)await reader.goto(url+'/__test_signin?actor=alice');
    await reader.goto(path);
    await reader.waitForFunction(()=>typeof state!=='undefined'&&remote);
    const core=await reader.evaluate(()=>structuredClone(state));
    for(const [field,records] of Object.entries(recurrence))assert.deepEqual(core[field],records);
    assert.equal(core.queue.filter(r=>r.title==='Ordinary task').length,blocked?1:0);
    assert.equal(core.logs.filter(r=>r.title==='Ordinary task').length,blocked?0:1);
    t.diagnostic(blocked?'older save visibly blocked; authoritative records retained':'older save preserved recurrence and completed the ordinary task');
   }finally{if(!guest)await readerContext.close()}
  }finally{await context.close();server.close()}
 });
}
