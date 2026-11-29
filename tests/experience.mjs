import assert from 'node:assert/strict';
import {test} from 'node:test';
import {existsSync,readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const modulePath=new URL('../web/experience.js',import.meta.url);
function environment(overrides={}){
 const listeners={};
 const storage=new Map();
 const context={
  Date, Map, Set, console,
  document:{body:{dataset:{}},addEventListener(type,handler){listeners[type]=handler},getElementById(){return null}},
  window:{addEventListener(){}},
  state:{logs:[],queue:[],goal:5,stack:'Node'},extras:{practice:[],subjects:[]},
  esc:value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char])),
  dateKey:date=>[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-'),
  shift:(date,days)=>{const next=new Date(date);next.setDate(next.getDate()+days);return next},
  fmt:(date,options)=>date.toLocaleDateString('en-IN',options),
  formatClock:seconds=>[Math.floor(seconds/60),seconds%60].map(value=>String(value).padStart(2,'0')).join(':'),
  session:null,growth:{},focusPresentation:'solid',focusBreakDeadline:0,focusDailyProgress:()=>({totalMinutes:0,committedMinutes:0,provisionalMinutes:0,percent:0,unallocatedMinutes:0}),focusImmersive:true,focusTaskId:'',focusGoalId:'',growthView:()=>({goals:[]}),
  focusView:()=>({active:false,status:'idle',mode:'countdown',task:null,duration:25,remaining:1500,elapsed:0,progress:0}),
  logRows:(items,editable)=>items.map(item=>'<article>'+item.id+' '+item.title+(editable?' Edit Remove':'')+'</article>').join(''),
  readLocal:(key,fallback=null)=>storage.has(key)?storage.get(key):fallback,
  writeLocal:(key,value)=>{storage.set(key,value);return true},
  duration:10,...overrides
 };
 const source=existsSync(modulePath)?readFileSync(modulePath,'utf8'):'';
 const api=runInNewContext(source+';({focus:typeof renderGroveFocus==="function"?renderGroveFocus:null,insights:typeof renderGroveInsights==="function"?renderGroveInsights:null,settings:typeof renderGroveSettings==="function"?renderGroveSettings:null,install:typeof installExperience==="function"?installExperience:null,activity:typeof groveActivityPage==="function"?groveActivityPage:null})',context);
 return {api,context,storage,listeners};
}

test('focus renders one clock and preserves the timer transition controls',()=>{
 const {api,context}=environment();
 assert.equal(typeof api.focus,'function','Focus experience renderer is available');
 const idle=api.focus();
 assert.equal((idle.match(/id="clock"/g)||[]).length,1);
 assert.match(idle,/data-act="timer"/);
 assert.match(idle,/id="focusMinutes"/);
 assert.match(idle,/data-act="durationCustom"/);
 context.focusView=()=>({active:true,status:'paused',mode:'countdown',task:{title:'<Review SQL>',topic:'Indexes',type:'Backend'},duration:25,remaining:1430,elapsed:70,progress:70/1500});
 const paused=api.focus();
 assert.match(paused,/Resume/);assert.match(paused,/data-act="timerLog"/);assert.match(paused,/data-act="reset"/);
 assert.match(paused,/&lt;Review SQL&gt;/);assert.doesNotMatch(paused,/id="focusMinutes"/);
 context.focusView=()=>({active:true,status:'elapsed',mode:'countdown',task:null,duration:25,remaining:0,elapsed:1500,progress:1});
 const elapsed=api.focus();
 assert.match(elapsed,/Time is up/);assert.doesNotMatch(elapsed,/data-act="timer"/);
});

test('insights use seven days of real logs with a daily totals table and study evidence',()=>{
 const now=new Date(2026,10,20);
 const {api}=environment({state:{goal:5,logs:[
  {id:'1',title:'Today',date:'2026-11-20',minutes:25,type:'DSA'},
  {id:'2',title:'Yesterday',date:'2026-11-19',minutes:10,type:'Backend'},
  {id:'3',title:'Old',date:'2026-11-01',minutes:999,type:'Projects'}
 ]},extras:{practice:[{topic:'SQL <joins>',reviews:[{rating:'hard'}]}],subjects:[{title:'Algorithms',units:[{done:true},{done:false}]}]}});
 assert.equal(typeof api.insights,'function');
 const html=api.insights('insights',now);
 assert.match(html,/>35<\/strong>/);assert.doesNotMatch(html,/>1034<\/strong>/);
 assert.match(html,/<table/);assert.match(html,/<caption>Daily study totals/);
 assert.match(html,/SQL &lt;joins&gt;/);assert.match(html,/1 of 2 units/);
 assert.match(html,/Insights/);assert.match(api.insights('activity',now),/Activity log/);
});

test('activity pagination and search retain editable access to older records',()=>{
 const logs=Array.from({length:65},(_,index)=>({id:'log-'+index,title:index===64?'Oldest unique entry':'Session '+index,date:'2026-11-'+String(30-Math.floor(index/3)).padStart(2,'0'),minutes:10,type:'DSA',topic:'Graphs'}));
 const {api}=environment({state:{logs,goal:5}});
 assert.equal(typeof api.activity,'function');
 const first=api.activity('',0);assert.equal(first.total,65);assert.equal(first.pageCount,4);assert.equal(first.items.length,20);
 const last=api.activity('',3);assert.equal(last.items.length,5);assert.ok(last.items.some(row=>row.id==='log-64'));
 const search=api.activity('oldest unique',0);assert.equal(search.total,1);assert.equal(search.items[0].id,'log-64');
 const html=api.insights('activity');assert.match(html,/Search activity/);assert.match(html,/data-experience-page="1"/);assert.match(html,/Edit Remove/);
});

test('local preferences validate stored values and update density and idle timer default',()=>{
 const {api,context,storage,listeners}=environment();
 assert.equal(typeof api.install,'function');
 storage.set('prep-desk:density','compact');storage.set('prep-desk:focus-default',40);
 api.install();
 assert.equal(context.document.body.dataset.density,'compact');assert.equal(context.duration,40);
 const html=api.settings();assert.match(html,/id="stack"/);assert.match(html,/id="goal"/);assert.match(html,/id="themePreference"/);assert.match(html,/data-act="settings"/);
 listeners.change({target:{id:'densityPreference',value:'comfortable'}});
 assert.equal(storage.get('prep-desk:density'),'comfortable');assert.equal(context.document.body.dataset.density,'comfortable');
 listeners.change({target:{id:'focusDefaultPreference',value:'50',reportValidity:()=>true}});
 assert.equal(storage.get('prep-desk:focus-default'),50);assert.equal(context.duration,50);
 storage.set('prep-desk:focus-default',9999);api.install();assert.equal(context.duration,10);
});

test('changing the default never replaces a running session and failed storage is reported',()=>{
 const elements={experienceNotice:{textContent:''}};
 const {api,context,listeners,storage}=environment({
  document:{body:{dataset:{}},addEventListener(type,handler){listeners[type]=handler},getElementById:id=>elements[id]||null},
  focusView:()=>({active:true,status:'running',duration:25,remaining:1200})
 });
 api.install();
 listeners.change({target:{id:'focusDefaultPreference',value:'45',reportValidity:()=>true}});
 assert.equal(storage.get('prep-desk:focus-default'),45);assert.equal(context.duration,10);
 context.writeLocal=()=>false;
 listeners.change({target:{id:'densityPreference',value:'compact'}});
 assert.equal(context.document.body.dataset.density,'comfortable');
 assert.match(elements.experienceNotice.textContent,/could not be saved/);
});
