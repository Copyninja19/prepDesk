import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const ctx=vm.createContext({Intl,Date});vm.runInContext(readFileSync('web/focus-ledger.js','utf8'),ctx);
const at=s=>Date.parse(s),segment=(a,b)=>({start:at(a),end:at(b)});
const log=(id,segments,timeZone='UTC')=>({id,minutes:999,focus:{version:1,timeZone,segments}});
test('daily tracked totals union overlaps, exclude generic logs and deduplicate live ID',()=>{
 const segments=[segment('2026-11-28T08:00Z','2026-11-28T09:00Z')];
 const logs=[log('a',segments),log('b',[segment('2026-11-28T08:30Z','2026-11-28T09:30Z')]),{id:'old',minutes:120,date:'2026-11-28'}];
 const result=ctx.focusDailyProgress(logs,{id:'a',timeZone:'UTC',segments},'2026-11-28',at('2026-11-28T10:00Z'),120);
 assert.equal(result.committedMinutes,90);assert.equal(result.provisionalMinutes,0);assert.equal(result.percent,75);
});
test('captured zone splits midnight and paused intervals add no time',()=>{
 const segments=[segment('2026-11-28T18:00Z','2026-11-28T19:00Z')];
 const logs=[log('a',segments,'Asia/Kolkata')];
 assert.equal(ctx.focusDailyProgress(logs,null,'2026-11-28',at('2026-11-29T00:00Z'),60).totalMinutes,30);
 assert.equal(ctx.focusDailyProgress(logs,null,'2026-11-29',at('2026-11-29T00:00Z'),60).totalMinutes,30);
});
test('provisional excludes logged overlap and preserves unallocated legacy elapsed',()=>{
 const now=at('2026-11-28T09:30Z');
 const session={id:'new',mode:'stopwatch',elapsedMs:600000,runningSince:at('2026-11-28T09:00Z'),segmentStartedAt:at('2026-11-28T09:00Z'),timeZone:'UTC',segments:[]};
 const result=ctx.focusDailyProgress([log('old',[segment('2026-11-28T08:30Z','2026-11-28T09:15Z')])],session,'2026-11-28',now,60);
 assert.equal(result.committedMinutes,45);assert.equal(result.provisionalMinutes,15);assert.equal(result.unallocatedMinutes,10);assert.equal(result.percent,100);
 assert.equal(ctx.focusDailyProgress([],null,'2026-11-28',now,60).committedMinutes,0);
});
test('countdown caps running segment at deadline and invalid zones fail closed',()=>{
 const session={id:'a',duration:10,remainingMs:600000,deadline:at('2026-11-28T08:10Z'),segmentStartedAt:at('2026-11-28T08:00Z'),timeZone:'UTC',segments:[]};
 assert.equal(ctx.focusDailyProgress([],session,'2026-11-28',at('2026-11-29T09:00Z'),60).provisionalMinutes,10);
 assert.equal(ctx.focusDailyProgress([log('bad',[{start:0,end:100000000}], 'no-zone')],null,'1970-01-01',100000000,60).totalMinutes,0);
});

test('log transition snapshot changes only when persisted timer anchors or segments change',()=>{
 const saved={id:'same',mode:'countdown',duration:25,deadline:100000,remainingMs:1500000,timeZone:'UTC',segments:[],segmentStartedAt:1};
 const original=ctx.focusTransitionSnapshot(saved);assert.equal(ctx.focusTransitionSnapshot({...saved}),original);
 for(const changed of [{deadline:0},{remainingMs:100},{elapsedMs:100},{runningSince:1},{segmentStartedAt:2},{segments:[{start:1,end:2}]}])assert.notEqual(ctx.focusTransitionSnapshot({...saved,...changed}),original);
});
test('resume at the interval capacity preserves a paused countdown and stopwatch',async()=>{
 const source=readFileSync('web/app.js','utf8');const fn=source.slice(source.indexOf('async function timerAction('),source.indexOf('function focusTransitionEvidence'));
 for(const mode of ['countdown','stopwatch']){
 const notice={textContent:''};const context=vm.createContext({session:{id:'bounded',mode,duration:25,remainingMs:10000,deadline:0,elapsedMs:5000,runningSince:0,segments:Array.from({length:256},(_,i)=>({start:i*10,end:i*10+5}))},withFocusLock:async callback=>callback(),storeFocus:()=>{throw Error('must not persist resume')},$:()=>notice,setWorkspaceStatus:message=>{context.status=message},focusLimitMs:86400000,elapsedMs:()=>5000,remainingMs:()=>10000});vm.runInContext(fn,context);await context.timerAction('timer');assert.match(notice.textContent,/log.*first/i);assert.match(context.status,/log.*first/i);assert.equal(context.session.deadline,0);assert.equal(context.session.runningSince,0);
 }
});

test('unrelated single-day history skips hourly splitting and reuses bounded zone formatters',()=>{
 let formatterCount=0,formatCount=0;
 const isolated=vm.createContext({Intl:{DateTimeFormat:function(...args){formatterCount++;const real=new Intl.DateTimeFormat(...args);return {formatToParts(value){formatCount++;return real.formatToParts(value)}}}},Date});vm.runInContext(readFileSync('web/focus-ledger.js','utf8'),isolated);
 const logs=Array.from({length:1000},(_,i)=>log('history-'+i,[segment('2025-01-01T00:00Z','2025-01-02T00:00Z')]));
 assert.equal(isolated.focusDailyProgress(logs,null,'2026-11-28',Date.now(),60).totalMinutes,0);assert.equal(formatterCount,1);assert.ok(formatCount<=2000);
 for(const zone of Intl.supportedValuesOf('timeZone').slice(0,70))isolated.focusDayIntervals([{start:0,end:1000}],zone,'1970-01-01');assert.ok(vm.runInContext('focusZoneFormatters.size',isolated)<=64);
});

test('completion rechecks the active binding after lock acquisition and after digest',async()=>{
 const source=readFileSync('web/app.js','utf8'),fn=source.slice(source.indexOf('async function focusFirstCompleteTask('),source.indexOf('function focusFirstEditTarget'));
 for(const phase of ['lock','digest']){
  let active=false,opened=0,writeCount=0;
  const task={id:'task',title:'Task',type:'General',topic:'General',minutes:10};
  const context=vm.createContext({blocked:false,conflict:false,deleting:false,state:{queue:[task],logs:[]},growth:{goals:[]},setWorkspaceStatus(){},focusView:()=>({task:active?task:null}),openFocusLog:()=>opened++,withFocusLock:async callback=>{if(phase==='lock')active=true;return callback()},currentTimerKey:()=> 'owner',completionId:async()=>{if(phase==='digest')active=true;return 'done-task'},save:()=>{writeCount++;return true},workspaceSettled:async()=>true,render(){},dateKey:()=> '2026-11-28',Date});vm.runInContext(fn,context);assert.equal(await context.focusFirstCompleteTask('task'),false);assert.equal(opened,1);assert.equal(writeCount,0);assert.equal(context.state.queue.length,1);assert.equal(context.state.logs.length,0);
 }
});
