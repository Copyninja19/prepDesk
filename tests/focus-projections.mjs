import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

test('Today and Planner describe a running stopwatch as elapsed focus, including an independent goal',()=>{
 const session={active:true,status:'running',mode:'stopwatch',duration:10,remaining:77,goal:{title:'Read more'},task:null};
 const context={document:{addEventListener(){}},window:{addEventListener(){}},state:{queue:[],logs:[]},focusView:()=>session,plannedTasks:()=>[],selectedPlanDate:()=>'',esc:String,btn:()=>'',formatClock:()=> '01:17'};
 const today=runInNewContext(readFileSync('web/today.js','utf8')+';todayFocusPanel',{...context})(session);
 const planner=runInNewContext(readFileSync('web/planning.js','utf8')+';groveFocusPanel',{...context})();
 for(const html of [today,planner]){
  assert.match(html,/Stopwatch/);
  assert.match(html,/Time focused/);
  assert.match(html,/Read more/);
  assert.doesNotMatch(html,/10 min/);
 }
});
