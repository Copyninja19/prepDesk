import {revealDailyTools} from './ui.mjs';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createRequire} from 'node:module';
import {startPreview} from './preview.mjs';

const {chromium}=createRequire(import.meta.url)(process.env.PREP_DESK_PLAYWRIGHT || 'playwright-core');
const executablePath=process.env.PREP_DESK_EDGE || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const routes={dashboard:'Today',queue:'Next tasks',activity:'Activity log',exams:'Exams',diet:'Diet',settings:'Settings',profile:'Profile'};

test('Today puts the first action before statistics and keeps every workspace accessible',async()=>{
 const {server,url}=await startPreview();
 const browser=await chromium.launch({executablePath});
 try{
  const page=await browser.newPage();
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  for(const width of [320,375,768,1024,1440]){
   for(const colorScheme of ['light','dark']){
    await page.setViewportSize({width,height:812});
    await page.emulateMedia({colorScheme});
    await page.goto(url+'/?guest=1#dashboard');
    await page.getByRole('heading',{level:1,name:'Today',exact:true}).waitFor({timeout:4500});
    assert.equal(await page.locator('html').getAttribute('data-theme'),colorScheme);
    const action=page.getByRole('button',{name:'Add task',exact:true});
    const box=await action.boundingBox();
    assert.ok(box && box.y+box.height<735,'First action is above the bottom navigation');
    assert.equal(await page.getByText('DSA solved',{exact:true}).count(),0);
    for(const [hash,heading] of Object.entries(routes)){
     await page.evaluate(hash=>location.hash=hash,hash);
     await page.getByRole('heading',{level:1,name:heading,exact:true}).waitFor();
     assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,hash+' at '+width);
    }
   }
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close();server.close()}
});

test('Today selects the next task, nearest exam and real study history from existing records',async()=>{
 const {server,url}=await startPreview();
 const browser=await chromium.launch({executablePath});
 try{
  const page=await browser.newPage();
  await page.goto(url+'/?guest=1');
  await page.evaluate(()=>{
   const d=new Date(),key=[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
   const task=(id,title)=>({id,title,type:'Backend',topic:'SQL',minutes:10});
   localStorage.setItem('guest:prep-desk-v1',JSON.stringify({stack:'Node',goal:5,queue:[task('a','Explain an index'),task('b','Trace the query plan')],logs:[{...task('c','Read about joins'),minutes:12,date:key,notes:''}]}));
   localStorage.setItem('guest:prep-desk-college-diet-v1',JSON.stringify({subjects:[{id:'math',title:'Discrete maths',units:[]}],exams:[{id:'exam',subject:'math',date:key,time:'23:59',location:'A2'}],meals:[],name:''}));
  });
  await page.reload();
  await page.getByRole('button',{name:'Explain an index',exact:true}).waitFor({timeout:15000});await revealDailyTools(page);
  await page.getByText('Trace the query plan',{exact:true}).waitFor();
  await page.getByRole('link',{name:/Discrete maths/}).waitFor();
  await page.evaluate(()=>location.hash='activity');await page.getByText('Read about joins',{exact:true}).waitFor();await page.evaluate(()=>location.hash='dashboard');await revealDailyTools(page);
  await page.getByRole('link',{name:/Discrete maths/}).click();
  await page.getByRole('heading',{level:1,name:'Exams',exact:true}).waitFor();
  await page.getByRole('heading',{level:2,name:'Discrete maths',exact:true}).waitFor();
  assert.equal(await page.locator('#view h1').evaluate(el=>el===document.activeElement),true);
 }finally{await browser.close();server.close()}
});

test('failed initialization presents working recovery links without inactive log controls',async()=>{
 const {server,url}=await startPreview();
 const browser=await chromium.launch({executablePath});
 try{
  const page=await browser.newPage();
  await page.route('**/api/workspace',route=>route.abort());
  await page.goto(url+'/__test_signin?actor=alice');
  await page.getByRole('heading',{name:'Workspace unavailable'}).waitFor();
  assert.equal(await page.getByRole('button',{name:'Log activity'}).isVisible(),false);
  await page.getByRole('link',{name:'Open guest workspace'}).click();
  await page.getByRole('heading',{level:1,name:'Today'}).waitFor();
 }finally{await browser.close();server.close()}
});
