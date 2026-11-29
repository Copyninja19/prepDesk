import {createRequire} from 'node:module';
import {writeFile} from 'node:fs/promises';
import {startPreview} from '../../tests/preview.mjs';
import {openDatabase} from '../../tests/database.mjs';

const {chromium}=createRequire(import.meta.url)(process.env.PREP_DESK_PLAYWRIGHT || 'playwright-core');
const {server,url}=await startPreview();
const browser=await chromium.launch({executablePath:process.env.PREP_DESK_EDGE || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
const metrics={browser:browser.version(),runs:[]};
try{
 const db=openDatabase();
 metrics.lookup=(await db.prepare('EXPLAIN QUERY PLAN SELECT payload FROM workspace WHERE user_id = ?').bind('fixture').first()).detail;
 for(const count of [0,1000]){
  const p=await browser.newPage({viewport:{width:375,height:812},colorScheme:'light'});
  await p.goto(url+'/?guest=1');await p.locator('#view h1').waitFor();
  await p.evaluate(n=>{
   const logs=Array.from({length:n},(_,i)=>({id:'record-'+i,type:'DSA',title:'Practice '+i,topic:'Graphs',notes:'',date:'2026-11-19',minutes:10}));
   localStorage.setItem('guest:prep-desk-v1',JSON.stringify({stack:'',goal:5,queue:[],logs}));
  },count);
  await p.goto(url+'/?guest=1#activity');await p.reload();
  if(count)await p.locator('#view .row').first().waitFor();
  await p.locator('#view h1').filter({hasText:'Activity log'}).waitFor();await p.evaluate(()=>document.fonts.ready);await p.locator('#mobileNav a').first().waitFor({state:'attached'});
  metrics.runs.push(await p.evaluate(n=>({records:n,renderedRows:document.querySelectorAll('#view .row').length,
   domElements:document.querySelectorAll('*').length,decodedResources:performance.getEntriesByType('resource').map(e=>({file:new URL(e.name).pathname,bytes:e.decodedBodySize})),
   statusFromTop:Math.round(document.querySelector('.storage').getBoundingClientRect().top+scrollY)}),count));
  await p.close();
 }
 const p=await browser.newPage({viewport:{width:375,height:812},colorScheme:'light'});
 await p.goto(url+'/?guest=1');await p.locator('#clock').waitFor();await p.evaluate(()=>document.fonts.ready);
 metrics.mobile=await p.evaluate(()=>({viewport:innerHeight,startY:Math.round(document.querySelector('[data-act=timer]').getBoundingClientRect().top),navY:Math.round(document.querySelector('#mobileNav').getBoundingClientRect().top),statusY:Math.round(document.querySelector('.storage').getBoundingClientRect().top)}));
 await p.route('**/api/workspace',r=>r.abort());await p.goto(url+'/__test_signin?actor=bob');await p.getByRole('heading',{name:'Workspace unavailable'}).waitFor();
 metrics.startup={logControlVisible:await p.locator('#log').isVisible(),links:await p.locator('#view a').allTextContents()};
 await p.locator('#log').click();metrics.startup.dialogOpened=await p.locator('dialog[open]').count();
 await p.screenshot({path:new URL('./evidence/startup-error.png',import.meta.url).pathname.replace(/^\/(\w:)/,'$1')});
 const routine=await browser.newPage({viewport:{width:375,height:812},colorScheme:'dark'});
 await routine.goto(url+'/?guest=1#profile');await routine.getByRole('button',{name:'Edit display name'}).click();
 await routine.getByRole('textbox',{name:'Display name',exact:true}).fill('Practice tester');await routine.getByRole('button',{name:'Save',exact:true}).click();
 await routine.evaluate(()=>location.hash='settings');await routine.getByLabel('Weekly active-day goal').fill('4');
 await routine.getByLabel('Active backend stack (optional)').fill('Node');await routine.getByRole('button',{name:'Save settings'}).click();
 metrics.themeSelector=await routine.locator('#themePreference').ariaSnapshot();
 await routine.locator('#themePreference').selectOption('light');await routine.reload();
 await routine.getByLabel('Weekly active-day goal').waitFor();
 metrics.preferences={goal:await routine.getByLabel('Weekly active-day goal').inputValue(),stack:await routine.getByLabel('Active backend stack (optional)').inputValue(),theme:await routine.locator('html').getAttribute('data-theme')};
 await routine.evaluate(()=>location.hash='profile');await routine.locator('#view').getByText('Practice tester',{exact:true}).waitFor();metrics.preferences.displayName=true;
 await routine.getByRole('button',{name:'Edit display name'}).click();await routine.keyboard.press('Escape');metrics.preferences.escapeClosed=!(await routine.locator('#dialog').isVisible());
 await routine.goto(new URL('./directions.html',import.meta.url).href);
 metrics.concepts=[];
 for(const width of [375,1440]){
  await routine.setViewportSize({width,height:width===375?812:980});await routine.evaluate(()=>document.fonts.ready);
  metrics.concepts.push(await routine.evaluate(()=>({width:innerWidth,overflow:document.documentElement.scrollWidth-innerWidth,options:document.querySelectorAll('article').length})));
 }
 await routine.screenshot({path:new URL('./evidence/directions.png',import.meta.url).pathname.replace(/^\/(\w:)/,'$1'),fullPage:true});
 await writeFile(new URL('./evidence/measurements.json',import.meta.url),JSON.stringify(metrics,null,2)+'\n');
 console.log(JSON.stringify({lookup:metrics.lookup,mobile:metrics.mobile,startup:metrics.startup,runs:metrics.runs.map(({decodedResources,...run})=>({...run,decodedBytes:decodedResources.reduce((n,e)=>n+e.bytes,0)}))}));
}finally{await browser.close();server.close()}
