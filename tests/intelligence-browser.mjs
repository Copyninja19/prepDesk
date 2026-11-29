import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {startPreview} from './preview.mjs';
const {chromium}=createRequire(import.meta.url)(process.env.PREP_DESK_PLAYWRIGHT||'playwright-core');
test('review feedback schedules the next attempt, persists and informs insights and search',async()=>{
 const {server,url}=await startPreview();
 const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
 try{
  for(const path of ['/?guest=1','/__test_signin?actor=alice']){
   const page=await browser.newPage();
   await page.clock.setFixedTime(Date.parse('2026-11-19T08:00:00Z'));
   await page.goto(url+path);await page.locator('#view h1').waitFor();
   await page.evaluate(()=>location.hash='library');
   await page.getByRole('button',{name:'Add practice note',exact:true}).click();
   await page.getByLabel('Title',{exact:true}).fill('Explain indexes');
   await page.getByLabel('Topic',{exact:true}).fill('Databases');
   await page.getByLabel('Explanation or question').fill('Use the index to narrow the search.');
   await page.getByRole('button',{name:'Save',exact:true}).click();
   await page.getByRole('button',{name:'Review',exact:true}).click();
   await page.getByLabel('Recall',{exact:true}).selectOption('hard');
   await page.getByRole('button',{name:'Save',exact:true}).click();
   await page.reload();await page.getByText('Review 2026-11-20',{exact:true}).waitFor();
   await page.evaluate(()=>location.hash='activity');
   const topic=page.locator('.grove-revisit-list li').filter({has:page.getByText('Databases',{exact:true})});
   await topic.getByText('1 note rated Hard or Again',{exact:true}).waitFor();
   await page.keyboard.press('Control+k');
   await page.getByLabel('Search all records').fill('indexes');
   await page.locator('#searchResults a').getByText('Explain indexes',{exact:true}).waitFor();
   await page.locator('#searchResults a').click();
   await page.getByRole('heading',{level:1,name:'Practice Library'}).waitFor();
   for(const width of [320,375,768,1440])for(const colorScheme of ['light','dark']){
    await page.setViewportSize({width,height:812});await page.emulateMedia({colorScheme});
    for(const [route,heading] of Object.entries({dashboard:'Today',queue:'Next tasks',activity:'Activity log',exams:'Exams',diet:'Diet',library:'Practice Library',interviews:'Interview Calendar',settings:'Settings',profile:'Profile'})){
     await page.evaluate(hash=>location.hash=hash,route);await page.getByRole('heading',{level:1,name:heading,exact:true}).waitFor();
     assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),route+' at '+width);
    }
   }
   await page.close();
  }
 }finally{await browser.close();server.close()}
});
