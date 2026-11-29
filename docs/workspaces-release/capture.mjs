import {createRequire} from 'node:module';
import {startPreview} from '../../tests/preview.mjs';
const {chromium}=createRequire(import.meta.url)(process.env.PREP_DESK_PLAYWRIGHT);
const {server,url}=await startPreview();
const b=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
try{
 const p=await b.newPage();
 await p.goto(url+'/?guest=1');await p.locator('#view h1').waitFor();
 await p.evaluate(()=>{
 const k='guest:prep-desk-college-diet-v1';
 localStorage.setItem(k,JSON.stringify({name:'',subjects:[],exams:[],meals:[],
 practice:[{id:'p1',title:'Why breadth-first search finds the shortest path',topic:'Graphs',notes:'A queue processes vertices in increasing distance from the source. Track visited vertices when enqueuing.',review:'2026-11-19'}],
 interviews:[{id:'i1',company:'Example Company',round:'Backend engineering · Technical round',date:'2027-01-20',time:'10:00',status:'Scheduled',notes:'Review the project architecture. Practise explaining database indexes and one difficult implementation decision.'}]}));
 });
 await p.reload();await p.locator('#view h1').waitFor();
 for(const [name,width,scheme] of [['desktop',1440,'light'],['phone',375,'dark']]){
 await p.setViewportSize({width,height:900});await p.emulateMedia({colorScheme:scheme});
 for(const [route,heading] of Object.entries({dashboard:'Today',library:'Practice Library',interviews:'Interview Calendar',queue:'Next tasks',exams:'Exams',diet:'Diet',activity:'Activity log',profile:'Profile',settings:'Settings'})){
 await p.evaluate(r=>location.hash=r,route);await p.getByRole('heading',{level:1,name:heading,exact:true}).waitFor();
 await p.evaluate(async()=>{await document.fonts.ready;document.activeElement?.blur()});
 await p.screenshot({path:'docs/workspaces-release/images/'+name+'-'+route+'.png'});
 }
 }
}finally{await b.close();server.close()}
