// Read-only product audit against a disposable local SQLite preview.
import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {startPreview} from '../../tests/preview.mjs';

const {chromium}=createRequire(import.meta.url)(process.env.PREP_DESK_PLAYWRIGHT || 'playwright-core');
const evidence=fileURLToPath(new URL('./evidence/',import.meta.url));
await mkdir(evidence,{recursive:true});
const {server,url}=await startPreview();
const browser=await chromium.launch({executablePath:process.env.PREP_DESK_EDGE || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
const observations={layout:[],flows:{},screens:[]};
const headings={dashboard:'Dashboard',queue:'Next tasks',exams:'Exams',activity:'Activity log',profile:'Profile',settings:'Settings',diet:'Diet'};
const click=(p,name)=>p.getByRole('button',{name,exact:true}).click();
const go=async(p,hash)=>{
 await p.evaluate(h=>location.hash=h,hash);
 await p.locator('#view h1').getByText(headings[hash],{exact:true}).or(p.locator('#view h1').filter({hasText:new RegExp('^'+headings[hash]+'$')})).first().waitFor();
};
const guest=async p=>{await p.goto(url+'/?guest=1');await p.locator('#view h1').waitFor()};
const account=async(p,actor)=>{await p.goto(url+'/__test_signin?actor='+actor);await p.locator('#view h1').waitFor()};
const capture=async(p,name)=>{
 await p.evaluate(()=>document.fonts.ready);
 await p.screenshot({path:evidence+'/'+name+'.png',animations:'disabled'});
 observations.screens.push(name);
};
const addTask=async(p,title)=>{
 await go(p,'queue');await click(p,'＋ Add task');
 await p.getByLabel('Topic or project').fill('Graph traversal');await p.getByLabel('Title',{exact:true}).fill(title);
 await click(p,'Save');await p.getByText(title,{exact:true}).waitFor();
};
const saved=p=>p.locator('.storage').getByText('Workspace saved.',{exact:true}).or(p.locator('.storage').filter({hasText:/^Workspace saved\.$/})).first().waitFor();
const list=async p=>(await(await p.request.get(url+'/api/workspace')).json()).entries['prep-desk-v1']?.queue.map(t=>t.title) || [];
try{
 const context=await browser.newContext({viewport:{width:1440,height:900},colorScheme:'light'});
 const page=await context.newPage();
 await page.goto(url);await capture(page,'01-welcome');await guest(page);await capture(page,'02-empty-dashboard');
 await addTask(page,'Explain breadth-first search');await addTask(page,'Trace a recursive DFS');
 await capture(page,'03-task-queue');
 await page.locator('[data-act=focus]').first().click();await page.locator('#clock').waitFor();
 await page.waitForFunction(()=>document.querySelector('#clock')?.textContent==='09:58');await capture(page,'04-focus');
 await click(page,'Log session');observations.flows.partialMinutes=await page.locator('[name=minutes]').inputValue();await click(page,'Save');
 await go(page,'queue');observations.flows.partialTaskPresent=await page.getByText('Explain breadth-first search',{exact:true}).count();
 await go(page,'activity');observations.flows.partialActivityPresent=await page.getByText('Explain breadth-first search',{exact:true}).count();await capture(page,'05-activity');
 await go(page,'queue');await page.locator('[data-act=focus]').first().click();await page.locator('#clock').waitFor();
 await page.reload();await page.locator('#clock').waitFor();observations.flows.timerAfterReload=await page.locator('#focusLabel').innerText();
 await go(page,'exams');await click(page,'＋ Add exam');observations.flows.firstExamOpens=await page.locator('#formTitle').innerText();
 await page.getByLabel('Subject name').fill('Algorithms');await click(page,'Save');
 observations.flows.examFormContinued=await page.locator('dialog[open]').count();
 await click(page,'＋ Add exam');await page.getByLabel('Exam date').fill('2027-01-20');await click(page,'Save');await capture(page,'06-timetable');
 await page.getByRole('link',{name:/Algorithms/}).click();await click(page,'＋ Add syllabus item');await page.getByLabel('Unit or topic').fill('Graph traversal');await click(page,'Save');await capture(page,'07-syllabus');
 await go(page,'diet');await click(page,'＋ Add food');observations.flows.foodOptions=await page.locator('[name=food] option').count();await page.locator('[name=food]').selectOption('1');await click(page,'Save');await capture(page,'08-food-log');
 await go(page,'settings');await capture(page,'09-settings');await go(page,'profile');await capture(page,'10-guest-profile');
 for(const width of [320,375,768,1440])for(const theme of ['light','dark']){
  await page.setViewportSize({width,height:width<500?812:900});await page.emulateMedia({colorScheme:theme});
  for(const route of Object.keys(headings)){
   await go(page,route);await page.evaluate(()=>document.fonts.ready);
   const values=await page.evaluate(()=>({heading:document.querySelector('#view h1').innerText,theme:document.documentElement.dataset.theme,overflow:document.documentElement.scrollWidth-innerWidth}));
   observations.layout.push({width,requestedTheme:theme,route,...values});
   if(width===375&&theme==='dark'&&['dashboard','queue','diet'].includes(route))await capture(page,'phone-dark-'+route);
   if(width===375&&theme==='light'&&route==='queue')await capture(page,'phone-light-queue');
  }
 }
 await page.setViewportSize({width:375,height:812});await click(page,'More');await capture(page,'phone-more');await click(page,'Close menu');
 await page.getByRole('navigation',{name:'Mobile workspace'}).getByRole('link',{name:'Tasks'}).focus();await page.keyboard.press('Enter');await page.locator('#view h1').filter({hasText:'Next tasks'}).waitFor();
 observations.flows.navigationFocus=await page.evaluate(()=>document.activeElement.outerHTML.slice(0,210));
 await account(page,'alice');await go(page,'profile');await click(page,'Import browser records');await saved(page);
 observations.flows.importServerBefore=await list(page);await go(page,'queue');
 observations.flows.importVisible=await page.getByText('Trace a recursive DFS',{exact:true}).count();
 await addTask(page,'Prepare an interview explanation');await saved(page);observations.flows.importServerAfter=await list(page);
 const guestContext=await browser.newContext();const a=await guestContext.newPage(),b=await guestContext.newPage();
 await guest(a);await guest(b);await addTask(a,'Tab A task');await addTask(b,'Tab B task');await a.reload();await go(a,'queue');
 observations.flows.guestTabs={first:await a.getByText('Tab A task',{exact:true}).count(),second:await a.getByText('Tab B task',{exact:true}).count()};
 const other=await browser.newPage();await account(other,'alice');await addTask(other,'Later device task');await saved(other);
 await go(page,'profile');page.once('dialog',d=>d.accept());await click(page,'Delete my workspace');
 await page.locator('.storage').filter({hasText:'The saved workspace changed'}).waitFor();await go(page,'queue');
 observations.flows.deleteCollisionVisible=await page.getByText('Later device task',{exact:true}).count();
 await addTask(page,'Edit after cancelled deletion');await saved(page);observations.flows.deleteCollisionServerAfter=await list(page);
 console.log(JSON.stringify({flows:observations.flows,layoutCount:observations.layout.length,overflow:observations.layout.filter(x=>x.overflow>0),themesMismatch:observations.layout.filter(x=>x.requestedTheme!==x.theme).length}));
}finally{
 await writeFile(evidence+'/observations.json',JSON.stringify(observations,null,2)+'\n');
 await browser.close();server.close();
}
