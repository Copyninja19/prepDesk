// Generate matched before/after evidence with only local, disposable records.
import {mkdir,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {startPreview as candidate} from '../../tests/preview.mjs';
import {startPreview as baseline} from '../../.sites-release/baseline-v8/restore-local/tests/preview.mjs';
const {chromium}=createRequire(import.meta.url)(process.env.PREP_DESK_PLAYWRIGHT || 'playwright-core');
const output=fileURLToPath(new URL('./images/',import.meta.url));
await mkdir(output,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.PREP_DESK_EDGE || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
const records=[];
const seed={
 'prep-desk-v1':{goal:5,stack:'Node.js',queue:[
  {id:'a',title:'Explain breadth-first search',topic:'Graph traversal',type:'DSA',minutes:25},
  {id:'b',title:'Trace a recursive DFS',topic:'Graph traversal',type:'DSA',minutes:15},
  {id:'c',title:'Rehearse the project walkthrough',topic:'Portfolio',type:'Interview',minutes:10}],
 logs:[
  {id:'l1',title:'Compare SQL joins',type:'Backend',topic:'Databases',minutes:15,date:'2026-11-19',notes:''},
  {id:'l2',title:'Review tree traversal',type:'DSA',topic:'Trees',minutes:20,date:'2026-11-17',notes:''}]},
 'prep-desk-college-diet-v1':{name:'',subjects:[{id:'alg',title:'Algorithms',units:[]}],exams:[{id:'e1',subject:'alg',date:'2026-11-20',time:'10:00',location:'Room 204'}],meals:[]}
};
try{
 for(const [version,start] of [['before',baseline],['after',candidate]]){
  const {server,url}=await start();
  try{
   for(const [name,viewport,colorScheme] of [['desktop',{width:1440,height:900},'light'],['phone',{width:375,height:812},'dark']]){
    const p=await browser.newPage({viewport,colorScheme,timezoneId:'Asia/Kolkata'});
    try{
     await p.clock.setFixedTime(Date.parse('2026-11-19T08:00:00Z'));
     await p.goto(url+'/?guest=1');await p.locator('#view h1').waitFor();
     const capture=async state=>{
      await p.evaluate(()=>document.fonts.ready);
      await p.screenshot({path:output+'/'+version+'-'+name+'-'+state+'.png',animations:'disabled'});
      records.push({version,name,state,...await p.evaluate(()=>({heading:document.querySelector('#view h1')?.textContent,theme:document.documentElement.dataset.theme,width:innerWidth,overflow:document.documentElement.scrollWidth-innerWidth}))});
     };
     await capture('empty');
     await p.evaluate(data=>Object.entries(data).forEach(([k,v])=>localStorage.setItem('guest:'+k,JSON.stringify(v))),seed);
     await p.reload();await p.getByRole('heading',{name:'Explain breadth-first search',exact:true}).waitFor();await capture('queue');
     await p.locator('#view [data-act=focus][data-id=a]').click();
     await p.getByRole('button',{name:'Pause',exact:true}).waitFor();await capture('focus');
     await p.getByRole('button',{name:'Log session',exact:true}).click();
     await p.locator('#dialog[open]').waitFor();await capture('log');
    }finally{await p.close()}
   }
  }finally{server.close()}
 }
 await writeFile(new URL('./captures.json',import.meta.url),JSON.stringify(records,null,2)+'\n');
 console.log(records.length+' matched state captures, '+records.filter(x=>x.overflow).length+' overflows');
}finally{await browser.close()}
