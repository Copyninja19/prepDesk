import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {inflateRawSync} from 'node:zlib';
import {createContext,runInContext} from 'node:vm';

// Read the frozen ZIP directly: a restored checkout may receive compatibility fixes.
function archivedSource(){
 const zip=readFileSync('.sites-release/readiness-baseline/source.zip');
 let end=zip.length-22;
 while(end>=Math.max(0,zip.length-65557)&&zip.readUInt32LE(end)!==0x06054b50)end--;
 assert.ok(end>=0,'baseline ZIP has a directory');
 let offset=zip.readUInt32LE(end+16);
 for(let count=zip.readUInt16LE(end+10);count>0;count--){
  assert.equal(zip.readUInt32LE(offset),0x02014b50);
  const method=zip.readUInt16LE(offset+10),size=zip.readUInt32LE(offset+20);
  const nameLength=zip.readUInt16LE(offset+28),extraLength=zip.readUInt16LE(offset+30),commentLength=zip.readUInt16LE(offset+32);
  const name=zip.subarray(offset+46,offset+46+nameLength).toString();
  if(name==='web/app.js'){
   const local=zip.readUInt32LE(offset+42);
   const start=local+30+zip.readUInt16LE(local+26)+zip.readUInt16LE(local+28);
   const data=zip.subarray(start,start+size);
   assert.ok(method===0||method===8,'supported baseline ZIP compression');
   return (method===8?inflateRawSync(data):data).toString();
  }
  offset+=46+nameLength+extraLength+commentLength;
 }
 throw Error('Frozen baseline does not contain web/app.js');
}
const epoch=Date.parse('2026-11-19T08:00:00Z');
const stopwatch={id:'saved-session',mode:'stopwatch',duration:25,remainingMs:1500000,deadline:0,elapsedMs:60000,runningSince:epoch+60000,goalId:'book',goal:{id:'book',title:'Read a book'},task:null};
function restoredView(source,record,now=epoch+125000,idleMode='countdown'){
 const context=createContext({session:null,timerKey:null,timerInterval:0,duration:10,focusMode:idleMode,focusLimitMs:86400000,
  currentTimerKey:()=> 'account-generation-focus',readLocal:()=>structuredClone(record),Date:{now:()=>now},clearInterval(){},setInterval:()=>1,tick(){}});
 for(const name of ['readFocus','remainingMs','elapsedMs','focusView']){
  const declaration=source.match(new RegExp('function '+name+'\\([^]*?\\n}'))?.[0];
  if(declaration)runInContext(declaration,context);
 }
 return JSON.parse(runInContext('readFocus();JSON.stringify(focusView())',context));
}

test('frozen pre-stopwatch release silently misreads a running stopwatch as a paused countdown',()=>{
 const view=restoredView(archivedSource(),stopwatch);
 assert.equal(view.active,true);
 assert.equal(view.mode,undefined);
 assert.equal(view.status,'paused');
 assert.equal(view.remaining,1500,'old reader uses the countdown remainder and ignores elapsed anchors');
});

const readers=[['current',resolve('web/app.js')]];
if(process.env.PREP_DESK_FOCUS_FALLBACK)readers.push(['compatible fallback',resolve(process.env.PREP_DESK_FOCUS_FALLBACK,'web/app.js')]);
for(const [label,path] of readers){
 test(label+' Focus reader restores stopwatch anchors, snapshots and legacy countdowns',()=>{
  const source=readFileSync(path,'utf8');
  const running=restoredView(source,stopwatch);
  assert.equal(running.mode,'stopwatch');assert.equal(running.status,'running');assert.equal(running.remaining,125);
  assert.equal(running.elapsed,125);assert.equal(running.goal.title,'Read a book');
  const paused=restoredView(source,{...stopwatch,elapsedMs:125000,runningSince:0},epoch+725000);
  assert.equal(paused.status,'paused');assert.equal(paused.remaining,125,'background time cannot count while paused');
  const resumed=restoredView(source,{...stopwatch,elapsedMs:125000,runningSince:epoch+725000},epoch+755000);
  assert.equal(resumed.remaining,155);
  const legacy={id:'legacy-countdown',duration:25,deadline:epoch+1500000,remainingMs:1500000};
  const countdown=restoredView(source,legacy,epoch+125000,'stopwatch');
  assert.equal(countdown.mode,'countdown');assert.equal(countdown.status,'running');assert.equal(countdown.remaining,1375);
  const ended=restoredView(source,legacy,epoch+3600000);
  assert.equal(ended.status,'elapsed');assert.equal(ended.remaining,0);assert.equal(ended.progress,1);
 });
}
