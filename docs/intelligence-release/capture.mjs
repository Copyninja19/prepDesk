import {createRequire} from 'node:module';
import {startPreview as current} from '../../tests/preview.mjs';
import {startPreview as previous} from '../../.sites-release/phase3-baseline/restored/tests/preview.mjs';
const {chromium}=createRequire(import.meta.url)(process.env.PREP_DESK_PLAYWRIGHT);
const b=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
const routes={dashboard:'Today',queue:'Next tasks',activity:'Activity log',exams:'Exams',diet:'Diet',library:'Practice Library',interviews:'Interview Calendar',settings:'Settings',profile:'Profile'};
try{
for(const [version,start] of [['before',previous],['after',current]]){
 const {server,url}=await start();
 try{
 const p=await b.newPage();await p.clock.setFixedTime(Date.parse('2026-11-19T08:00:00Z'));
 await p.goto(url+'/?guest=1');await p.locator('#view h1').waitFor();
 await p.evaluate(()=>{
 localStorage.setItem('guest:prep-desk-v1',JSON.stringify({goal:5,stack:'Node',queue:[{id:'q',title:'Explain a database index',type:'Backend',topic:'Databases',minutes:25}],logs:[{id:'l',title:'Trace the query plan',type:'Backend',topic:'Databases',minutes:25,date:'2026-11-19',notes:'Compare scan and index access.'}]}));
 localStorage.setItem('guest:prep-desk-college-diet-v1',JSON.stringify({name:'',subjects:[{id:'s',title:'Algorithms',units:[{id:'u',title:'Graph traversal',notes:'',done:false}]}],exams:[{id:'e',subject:'s',date:'2026-11-21',time:'10:00',location:'Room 2'}],meals:[],
 practice:[{id:'p',title:'Why indexes help range queries',topic:'Databases',notes:'Recall how a B-tree narrows the range, then explain the cost of looking up each matching row.',review:'2026-11-19',stage:0,reviews:[{id:'r',date:'2026-11-18',rating:'hard'}]}],
 interviews:[{id:'i',company:'Example Company',round:'Backend technical round',date:'2026-11-20',time:'14:00',status:'Scheduled',notes:'Review database tradeoffs and rehearse the project walkthrough.'}]}));
 });await p.reload();await p.locator('#view h1').waitFor();
 for(const [device,width,colorScheme] of [['desktop',1440,'light'],['phone',375,'dark']]){
 await p.setViewportSize({width,height:900});await p.emulateMedia({colorScheme});
 for(const [hash,heading] of Object.entries(routes)){
 await p.evaluate(h=>location.hash=h,hash);await p.getByRole('heading',{level:1,name:heading,exact:true}).waitFor();
 await p.evaluate(async()=>{await document.fonts.ready;document.activeElement?.blur()});
 await p.screenshot({path:'docs/intelligence-release/images/'+version+'-'+device+'-'+hash+'.png'});
 }
 }await p.close();
 }finally{server.close()}
}
}finally{await b.close()}
