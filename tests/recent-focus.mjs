import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {test} from 'node:test';
import {startPreview} from './preview.mjs';
const {chromium}=createRequire(import.meta.url)(process.env.PREP_DESK_PLAYWRIGHT||'playwright-core');
test('idle recent Focus sessions',async t=>{
 const {url,server}=await startPreview();let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.PREP_DESK_EDGE||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
  for(const width of [320,360])for(const theme of ['light','dark']){
   const page=await browser.newPage({viewport:{width,height:740},colorScheme:theme,isMobile:true,hasTouch:true});
   page.setDefaultTimeout(8000);
   await page.goto(url+'/?guest=1#focus');
   const disclosure=page.locator('.recent-focus'),summary=disclosure.locator('summary'),dial=page.locator('.session-dial');
   const button=name=>page.getByRole('button',{name,exact:true});
   await summary.waitFor();
   assert.equal(await page.locator('html').getAttribute('data-theme'),theme);
   assert.equal(await disclosure.evaluate(el=>el.open),false);
   await page.evaluate(()=>{
    state.logs.push({id:'manual',date:dateKey(new Date()),title:'Manual activity',minutes:8,topic:'Test',type:'DSA'});save();render();
   });
   await summary.tap();await page.getByText('No focus sessions yet.',{exact:true}).waitFor();
   await page.evaluate(()=>{
    for(let i=1;i<=3;i++)state.logs.push({id:'tracked'+i,date:'2025-01-0'+i,title:i===3?'LongTitle'.repeat(16):'Older '+i,minutes:i,topic:'Test',type:'DSA',focus:{version:1,timeZone:'Asia/Kolkata',segments:[]}});
    save();render();
   });
   await button('Start focus').tap();await button('Pause').waitFor();assert.equal(await disclosure.count(),0);
   await button('Pause').tap();await button('Resume').waitFor();assert.equal(await disclosure.count(),0);
   await button('Finish session').tap();
   await page.locator('#fields [name=title]').fill('Just saved');await page.locator('#fields [name=topic]').fill('Test');
   await page.locator('#fields [name=minutes]').fill('7');await page.locator('#form .actions button:last-child').tap();
   await summary.waitFor();await page.evaluate(()=>document.fonts.ready);
   const position=()=>dial.evaluate(el=>[el.offsetTop,el.offsetLeft,el.offsetWidth,el.offsetHeight]);
   const before=await position();await summary.tap();assert.deepEqual(await position(),before);
   assert.deepEqual(await disclosure.locator('li strong').allTextContents(),['Just saved','LongTitle'.repeat(16),'Older 2']);
   assert.match(await disclosure.locator('li').first().innerText(),/7 min/);
   assert.equal(await disclosure.locator('time').first().getAttribute('datetime'),await page.evaluate(()=>dateKey(new Date())));
   assert.ok(await disclosure.evaluate(el=>el.scrollWidth<=el.clientWidth&&document.documentElement.scrollWidth<=innerWidth));
   await disclosure.getByRole('link',{name:'Your activity'}).tap();await page.locator('#groveActivityTitle').waitFor();
   assert.equal(await page.evaluate(()=>document.activeElement.id),'groveActivityTitle');
   t.diagnostic(width+'px '+theme+' passed');await page.close();
  }
 }finally{await browser?.close();server.close()}
});
