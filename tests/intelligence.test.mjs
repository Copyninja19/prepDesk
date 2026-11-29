import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import worker from '../dist/server/index.js';
import {openDatabase} from './database.mjs';
import {workspace,mutation,entries} from './rollback-fixture.mjs';
const api=runInNewContext(readFileSync(new URL('../web/intelligence.js',import.meta.url),'utf8')+';({scheduleReview,studyInsights})',{document:{addEventListener(){}}});
test('revision dates advance by local calendar days and difficulty resets the interval',()=>{
 const note={stage:2};
 assert.equal(api.scheduleReview(note,'good','2026-12-30').review,'2027-01-06');
 assert.equal(api.scheduleReview(note,'again','2026-12-30').review,'2026-12-31');
 assert.equal(api.scheduleReview(note,'hard','2026-12-30').stage,1);
 assert.equal(api.scheduleReview({},'good','2026-11-19').stage,1);
});
test('server accepts review metadata and rejects invalid ratings and stages',async()=>{
 const DB=openDatabase();
 let saved=await workspace(worker,DB,'alice');
 const data=entries('Legacy task');
 data['prep-desk-college-diet-v1'].practice=[{id:'p1',title:'Indexes',topic:'SQL',notes:'Lookup',review:'2026-11-20',stage:1,reviews:[{id:'r1',date:'2026-11-19',rating:'hard'}]}];
 saved=await workspace(worker,DB,'alice','PUT',mutation(saved,data));
 for(const change of [n=>n.stage=99,n=>n.reviews=null,n=>n.reviews[0].rating='perfect']){
  const invalid=structuredClone(data);change(invalid['prep-desk-college-diet-v1'].practice[0]);
  await workspace(worker,DB,'alice','PUT',mutation(saved,invalid),400);
 }
});
test('insights derive minutes, review difficulty and syllabus counts from records',()=>{
 const result=api.studyInsights({logs:[{date:'2026-11-19',minutes:25,type:'DSA',topic:'Graphs'}]},
 {practice:[{topic:'Graphs',reviews:[{rating:'again',date:'2026-11-18'}]}],subjects:[{title:'Maths',units:[{done:true},{done:false}]}]},'2026-11-19');
 assert.equal(result.minutes,25);assert.equal(result.activeDays,1);
 assert.equal(result.weak[0].topic,'Graphs');assert.equal(result.syllabus[0].done,1);
 assert.equal(api.studyInsights({logs:[]},{},'2026-11-19').minutes,0);
});
