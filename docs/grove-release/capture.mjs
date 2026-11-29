import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import {startPreview as current} from '../../tests/preview.mjs';
import {startPreview as baseline} from '../../.sites-release/grove-baseline/restored/tests/preview.mjs';
const {chromium}=createRequire(import.meta.url)(process.env.PREP_DESK_PLAYWRIGHT||'playwright-core');
await mkdir(new URL('./images/',import.meta.url),{recursive:true});
const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
const results=[];
const tasks=[
 {id:'t1',type:'Backend',topic:'Databases',title:'Explain database indexes',minutes:25,plannedDate:'2026-11-20',startTime:'14:00',priority:'high'},
 {id:'t2',type:'DSA',topic:'Graph traversal',title:'Practise shortest paths',minutes:30,plannedDate:'2026-11-20',startTime:'15:00'},
 {id:'t3',type:'Interview',topic:'Project walkthrough',title:'Rehearse the architecture decision',minutes:20},
 {id:'t4',type:'Projects',topic:'Portfolio',title:'Document the caching tradeoff',minutes:25,plannedDate:'2026-11-23',startTime:'10:00'}
];
const notes=[
 {id:'p1',title:'Why indexes change a query',topic:'Databases',notes:'An index gives the database a shorter path to the rows it needs.\n\nA sorted structure groups nearby values. Follow the matching range, then compare the work with scanning every row.\n\nSelective lookups benefit from a narrow access path. Broad queries may cost less as a sequential scan than as many separate lookups.',review:'2026-11-20',stage:1,reviews:[{id:'r1',date:'2026-11-18',rating:'hard'}]},
 {id:'p2',title:'Choosing the right index',topic:'Databases',notes:'Start from the predicates and sort order. Check the query plan and compare reads.',review:'2026-11-23'},
 {id:'p3',title:'Explain BFS without notes',topic:'Graph traversal',notes:'A queue visits vertices in increasing distance from the source. Mark vertices when enqueuing.',review:'2026-11-20'}
];
const data={
 'prep-desk-v1':{stack:'Node.js and PostgreSQL',goal:5,queue:tasks,logs:Array.from({length:9},(_,i)=>({id:'l'+i,type:i%2?'DSA':'Backend',topic:i%2?'Graphs':'Databases',title:i%2?'Trace graph traversal':'Compare scan and index access',date:'2026-11-'+String(20-i%7).padStart(2,'0'),minutes:15+i*3,notes:i===0?'Explain why selectivity changes the best access path.':''}))},
 'prep-desk-college-diet-v1':{name:'',subjects:[{id:'s1',title:'Algorithms',units:[{id:'u1',title:'Graph traversal',notes:'BFS, DFS and connected components',done:true},{id:'u2',title:'Shortest paths',notes:'Dijkstra and Bellman–Ford',done:false},{id:'u3',title:'Dynamic programming',notes:'State and transition',done:false},{id:'u4',title:'Complexity analysis',notes:'Time and space tradeoffs',done:true}]},{id:'s2',title:'Database systems',units:[{id:'u5',title:'Normalization',notes:'',done:false}]}],exams:[{id:'e1',subject:'s1',date:'2026-11-24',time:'10:00',location:'Room 204'}],practice:notes,interviews:[{id:'i1',company:'Example Company',round:'Backend technical round',date:'2026-11-23',time:'14:00',status:'Scheduled',notes:'Explain a database tradeoff.\nRehearse the project walkthrough.\nPrepare two thoughtful questions.'},{id:'i2',company:'Northstar Labs',round:'Project discussion',date:'2026-11-26',time:'11:00',status:'Scheduled',notes:'Describe the implementation decision you would revisit.'}],meals:[{id:'m1',date:'2026-11-20',group:'Lunch',food:'1',title:'Cooked rice',serving:'1 cup',quantity:1,nutrients:[170,3.5,38,.4]},{id:'m2',date:'2026-11-20',group:'Lunch',food:'2',title:'Plain dal',serving:'½ cup',quantity:2,nutrients:[100,6,15,2]}]}
};
const routes={dashboard:'Today',queue:'Next tasks',library:'Practice Library',interviews:'Interview Calendar',exams:'Exams',activity:'Activity log',focus:'Focus',diet:'Diet',profile:'Profile',settings:'Settings'};
try{
 for(const [version,start] of [['before',baseline],['after',current]]){
  const {server,url}=await start();
  try{
   for(const [device,width,height,theme] of [['desktop',1440,1000,'light'],['phone',390,844,'dark'],['desktop-dark',1440,1000,'dark'],['phone-light',390,844,'light']]){
    const page=await browser.newPage({viewport:{width,height},colorScheme:theme,timezoneId:'Asia/Kolkata'});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.clock.setFixedTime(Date.parse('2026-11-20T08:00:00Z'));
    await page.goto(url+'/?guest=1');await page.locator('#view h1').waitFor();
    await page.evaluate(({data,task})=>{
     for(const [key,value] of Object.entries(data))localStorage.setItem('guest:'+key,JSON.stringify(value));
     localStorage.setItem('prep-desk:focus:guest:0',JSON.stringify({id:'focus-fixture',duration:25,remainingMs:1500000,deadline:Date.now()+1500000,task:{id:task.id,title:task.title,type:task.type,topic:task.topic}}));
    },{data,task:tasks[0]});
    await page.reload();await page.locator('#view h1').waitFor();
    for(const [route,heading] of Object.entries(routes)){
     await page.evaluate(hash=>location.hash=hash,route);
     await page.getByRole('heading',{level:1,name:version==='before'&&route==='focus'?'Today':heading,exact:true}).waitFor();
     if(version==='after'&&route==='library'&&device.startsWith('phone')){
      await page.locator('[data-work=selectPractice]').first().click();
     }
     await page.evaluate(async()=>{await document.fonts.ready;document.activeElement?.blur()});
     await page.screenshot({path:new URL('./images/'+version+'-'+device+'-'+route+'.png',import.meta.url).pathname.replace(/^\/(\w:)/,'$1')});
     results.push({version,device,route,overflow:await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)});
    }
    if(errors.length)throw Error(errors.join('; '));
    await page.close();
   }
  }finally{server.close()}
 }
 await writeFile(new URL('./captures.json',import.meta.url),JSON.stringify(results,null,2));
 console.log(results.length+' matched captures; overflows '+results.filter(r=>r.overflow>0).length);
}finally{await browser.close()}
