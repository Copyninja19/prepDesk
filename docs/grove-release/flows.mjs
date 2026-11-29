import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {startPreview} from '../../tests/preview.mjs';
const {chromium}=createRequire(import.meta.url)(process.env.PREP_DESK_PLAYWRIGHT||'playwright-core');
const {server,url}=await startPreview();
const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
const results=[];
try{
 for(const [device,width,height,theme] of [['desktop',1440,1000,'light'],['phone',390,844,'dark'],['desktop-dark',1440,1000,'dark'],['phone-light',390,844,'light']]){
  const page=await browser.newPage({viewport:{width,height},colorScheme:theme,timezoneId:'Asia/Kolkata'});
  page.setDefaultTimeout(6000);page.on('pageerror',e=>{throw e});
  const capture=async state=>{
   await page.evaluate(async()=>{await document.fonts.ready});
   if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth))throw Error(device+' '+state+' overflows');
   await page.screenshot({path:fileURLToPath(new URL('./images/flow-'+device+'-'+state+'.png',import.meta.url))});results.push(device+' '+state);
  };
  await page.goto(url);await page.getByRole('heading',{name:'Your study workspace'}).waitFor();await capture('welcome');
  await page.getByRole('link',{name:'Continue as guest'}).click();await page.locator('#view h1').waitFor();await capture('empty');
  await page.evaluate(()=>location.hash='queue');await page.getByRole('button',{name:'＋ Add task',exact:true}).click();
  await page.getByLabel('Topic or project').fill('Databases');await page.getByLabel('Title',{exact:true}).fill('Compare query access paths');
  await page.getByLabel('Plan date (optional)').fill('2026-11-20');await page.getByLabel('Start time (optional)').fill('14:00');await capture('task-form');
  await page.getByRole('button',{name:'Save',exact:true}).click();await page.locator('#dialog').waitFor({state:'hidden'});
  await page.getByRole('button',{name:'Week',exact:true}).click();await capture('week');
  await page.evaluate(()=>location.hash='library');await page.getByRole('button',{name:'Add practice note',exact:true}).click();
  await page.getByLabel('Title',{exact:true}).fill('Explain index selectivity');await page.getByLabel('Topic',{exact:true}).fill('Databases');
  await page.getByLabel('Explanation or question').fill('An index narrows the set of rows the database must inspect.\n\nExplain how selectivity affects the choice between an index lookup and a sequential scan.');
  await page.getByRole('button',{name:'Save',exact:true}).click();await page.locator('#dialog').waitFor({state:'hidden'});
  await page.getByRole('button',{name:'Test recall',exact:true}).click();await capture('recall');
  await page.getByRole('button',{name:'Reveal explanation',exact:true}).click();await capture('reveal');
  await page.keyboard.press('Control+k');await page.getByLabel('Search all records').fill('index');await capture('search');await page.keyboard.press('Escape');
  if(device.startsWith('phone')){await page.getByRole('button',{name:'More',exact:true}).click();await capture('more');await page.keyboard.press('Escape')}
  await page.getByRole('button',{name:'Review',exact:true}).click();await page.getByLabel('Recall',{exact:true}).selectOption('good');
  await page.evaluate(()=>{window.restoreStorage=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw new DOMException('Quota exceeded','QuotaExceededError')}});
  await page.getByRole('button',{name:'Save',exact:true}).click();await page.locator('#extraEditorNotice').filter({hasText:/could not/i}).waitFor();await capture('save-error');
  await page.close();
 }
 console.log(results.length+' rendered flow states inspected for overflow; no runtime errors');
}finally{await browser.close();server.close()}
