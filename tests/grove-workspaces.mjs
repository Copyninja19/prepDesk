import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createRequire} from 'node:module';
import {startPreview} from './preview.mjs';
const {chromium}=createRequire(import.meta.url)(process.env.PREP_DESK_PLAYWRIGHT||'playwright-core');

test('Grove library filters topics, opens mobile reading and records recall against the selected note',async()=>{
 const {server,url}=await startPreview();
 const browser=await chromium.launch({executablePath:process.env.PREP_DESK_EDGE||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844}});p.setDefaultTimeout(5000);
  await p.goto(url+'/?guest=1#library');await p.getByRole('heading',{name:'Practice Library',exact:true}).waitFor();
  await p.evaluate(()=>{
   extras.practice=[{id:'queue',title:'Explain a queue',topic:'Graphs',notes:'First in, first out.',review:'2026-01-01'},
    {id:'join',title:'Choose a join',topic:'Databases',notes:'Compare rows using a join predicate.'}];
   state.logs=[{id:'older',type:'DSA',topic:'Graphs',title:'Archived traversal',notes:'An older session remains searchable.',date:'2020-01-01',minutes:15}];
   saveExtras();save();render();
  });
  await p.getByLabel('Filter practice topic').selectOption('Databases');
  assert.equal(await p.locator('[data-work="selectPractice"]').count(),1);
  await p.getByRole('button',{name:/Choose a join/}).click();
  await p.getByRole('heading',{name:'Choose a join',exact:true}).waitFor();
  assert.ok(await p.getByRole('button',{name:'All notes',exact:true}).isVisible());
  await p.getByRole('button',{name:'Test recall',exact:true}).click();
  await p.getByRole('button',{name:'Reveal explanation',exact:true}).click();
  await p.getByText('Compare rows using a join predicate.',{exact:true}).waitFor();
  await p.getByRole('button',{name:'Good',exact:true}).click();
  assert.deepEqual(await p.evaluate(()=>extras.practice.map(n=>({id:n.id,reviews:n.reviews?.map(r=>r.rating)||[]}))),[{id:'queue',reviews:[]},{id:'join',reviews:['good']}]);
  await p.getByRole('button',{name:'All notes',exact:true}).click();
  await p.getByLabel('Filter practice topic').selectOption('');
  await p.getByLabel('Search practice').fill('Archived traversal');
  await p.getByRole('button',{name:/Archived traversal/}).waitFor();
  await p.reload();
  assert.equal(await p.evaluate(()=>extras.practice.find(n=>n.id==='join').reviews[0].rating),'good');
 }finally{await browser.close();server.closeAllConnections();server.close()}
});

test('Grove interview filter selects a real round and persists its outcome and preparation task',async()=>{
 const {server,url}=await startPreview();
 const browser=await chromium.launch({executablePath:process.env.PREP_DESK_EDGE||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
 try{
  const p=await browser.newPage();p.setDefaultTimeout(5000);
  await p.goto(url+'/?guest=1#interviews');await p.getByRole('heading',{name:'Interview Calendar',exact:true}).waitFor();
  await p.evaluate(()=>{
   extras.interviews=[{id:'a',company:'Acorn',round:'Technical',date:'2027-06-15',time:'09:00',status:'Scheduled',notes:'Explain the queue.'},
    {id:'b',company:'Birch',round:'Project discussion',date:'2027-06-16',time:'14:00',status:'Scheduled',notes:'Rehearse the project tradeoff.'}];
   saveExtras();render();
  });
  await p.getByLabel('Filter by company').selectOption('Birch');
  assert.equal(await p.locator('[data-work="selectInterview"]').count(),1);
  await p.getByRole('heading',{name:'Birch',exact:true}).waitFor();
  await p.getByLabel('Round outcome').selectOption('Completed');
  await p.reload();
  assert.equal(await p.evaluate(()=>extras.interviews.find(n=>n.id==='b').status),'Completed');
  await p.getByLabel('Filter by company').selectOption('Birch');
  await p.getByRole('button',{name:'Plan preparation',exact:true}).click();
  await p.getByRole('button',{name:'Save',exact:true}).click();
  assert.ok(await p.evaluate(()=>state.queue.some(n=>n.title==='Prepare for Project discussion'&&n.topic==='Birch')));
  await p.setViewportSize({width:390,height:844});
  await p.getByLabel('Filter by company').selectOption('');
  await p.getByRole('button',{name:/Acorn Technical/}).focus();await p.keyboard.press('Enter');
  assert.equal(await p.evaluate(()=>document.activeElement.id),'roundTitle');
  for(const width of [320,390,768,1440]){
   await p.setViewportSize({width,height:844});
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
 }finally{await browser.close();server.closeAllConnections();server.close()}
});




