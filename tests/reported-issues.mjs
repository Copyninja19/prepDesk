import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {test} from 'node:test';
import {startPreview} from './preview.mjs';
const {chromium}=createRequire(import.meta.url)(process.env.PREP_DESK_PLAYWRIGHT||'playwright-core');
test('series search, colliding move, backdated completion, targets and Focus copy',async()=>{
 const {url,server}=await startPreview();let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.PREP_DESK_EDGE||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
  const p=await browser.newPage({viewport:{width:360,height:800},timezoneId:'Asia/Kolkata'});
  p.setDefaultTimeout(8000);
  await p.clock.setFixedTime(new Date('2026-12-09T09:00:00+05:30'));
  await p.goto(url+'/?guest=1#queue');
  await p.waitForFunction(()=>typeof state!=='undefined'&&remote);
  await p.evaluate(()=>{
   state.taskSeries=[{id:'repeat1',type:'DSA',topic:'Graphs',title:'Solve graphs',minutes:10,repeat:'Weekly',weekdays:[1,3,5],plannedDate:'2026-12-07'}];
   save();
  });
  await p.waitForFunction(()=>!draft&&!busy);
  await p.reload();await p.getByRole('button',{name:'Week',exact:true}).waitFor();
  await p.keyboard.press('Control+k');await p.locator('#globalQuery').fill('Solve graphs');
  const results=p.locator('#searchResults a');assert.equal(await results.count(),1);
  await results.click();await p.getByRole('heading',{name:'Edit repeating series'}).waitFor();await p.locator('#cancel').click();
  await p.getByRole('button',{name:'Week',exact:true}).click();
  const column=d=>p.locator('.plan-column[data-drop-day="2026-12-'+d+'"]');
  await column('07').getByText('Edit',{exact:true}).click();await p.locator('#occurrenceDate').fill('2026-12-09');
  p.once('dialog',d=>d.dismiss());await p.locator('#moveOccurrence').click();await p.locator('#skipOccurrence').waitFor();
  p.once('dialog',d=>d.accept());await p.locator('#moveOccurrence').click();
  assert.equal(await column('09').locator('.week-task').count(),2);
  await column('09').getByText(/Moved from Mon/).waitFor();
  await p.evaluate(()=>location.hash='#dashboard');await p.locator('.desk-task-name').filter({hasText:/Moved from Mon/}).waitFor();
  await p.clock.setFixedTime(new Date('2026-12-10T09:00:00+05:30'));
  await p.getByRole('link',{name:'Open week plan'}).click();
  await column('09').locator('.week-task').filter({hasNotText:'Moved from'}).getByText('Edit').click();
  await p.locator('#completeOccurrence').click();await p.waitForFunction(()=>!draft&&!busy);
  await p.reload();await p.getByRole('button',{name:'Week',exact:true}).click();
  assert.equal(await column('09').locator('.week-task').count(),1);await column('09').getByText(/Moved from Mon/).waitFor();
  assert.deepEqual(await p.evaluate(()=>state.logs.map(log=>log.date)),['2026-12-09']);
  assert.equal(await column('11').locator('.week-task').count(),1);
  await p.evaluate(()=>location.hash='#fitness/goals');
  for(const [field,value] of Object.entries({kcal:'2100',protein:'95',weekly:'150'}))await p.locator('#fitnessGoalForm [name='+field+']').fill(value);
  await p.getByRole('button',{name:'Save targets'}).click();await p.getByText('Targets saved.').waitFor();
  await p.reload();assert.equal(await p.locator('[name=kcal]').inputValue(),'2100');assert.equal(await p.locator('[name=protein]').inputValue(),'95');assert.equal(await p.locator('[name=weekly]').inputValue(),'150');assert.equal(await p.locator('#goalKind').inputValue(),'');
  await p.evaluate(()=>location.hash='#focus');await p.getByRole('button',{name:'Start focus',exact:true}).click();
  for(let i=0;i<2;i++){
   await p.getByRole('button',{name:'Finish session',exact:true}).click();await p.getByText(/^Elapsed when opened · /).waitFor();await p.keyboard.press('Escape');
  }
 }finally{await browser?.close();server.close()}
});
