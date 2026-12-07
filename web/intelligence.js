function calendarOffset(day,offset){
 const date=new Date(day+'T12:00:00');
 date.setDate(date.getDate()+offset);
 return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
}
function scheduleReview(note,rating,today){
 const stage=rating==='again'?0:rating==='hard'?Math.max(0,(note.stage||0)-1):Math.min(6,(note.stage||0)+1);
 const interval=rating==='again'?1:[1,1,3,7,14,30,60][stage];
 return {stage,review:calendarOffset(today,interval)};
}
function studyInsights(prep,college,today){
 const start=calendarOffset(today,-6);
 const logs=prep.logs.filter(log=>log.date>=start&&log.date<=today);
 const weak=new Map();
 for(const note of college.practice||[]){
  const last=note.reviews?.at(-1);
  if(last&&last.rating!=='good'){
   const key=note.topic.trim().toLowerCase();
   const row=weak.get(key)||{topic:note.topic,count:0};row.count++;weak.set(key,row);
  }
 }
 return {minutes:logs.reduce((sum,log)=>sum+log.minutes,0),sessions:logs.length,activeDays:new Set(logs.map(log=>log.date)).size,
  weak:[...weak.values()].sort((a,b)=>b.count-a.count),
  syllabus:(college.subjects||[]).map(subject=>({title:subject.title,done:subject.units.filter(unit=>unit.done).length,total:subject.units.length})),
  areas:[...new Set(prep.logs.map(log=>log.type))].sort().map(type=>({type,sessions:logs.filter(log=>log.type===type).length}))};
}
function readinessPanel(){
 const data=studyInsights(state,extras,dateKey(new Date()));
 return '<section class="insight-panel"><h2>Preparation evidence</h2><p class="insight-caption">Last 7 days · based on your logs and review responses</p>'+
  '<div class="evidence-totals"><span><b>'+data.minutes+'</b> minutes</span><span><b>'+data.sessions+'</b> sessions</span><span><b>'+data.activeDays+'</b> active days</span></div>'+
  '<dl class="area-evidence">'+data.areas.map(n=>'<div><dt>'+n.type+'</dt><dd>'+n.sessions+' sessions</dd></div>').join('')+'</dl>'+
  '<h3>Topics to revisit</h3>'+(data.weak.length?'<ul>'+data.weak.slice(0,5).map(n=>'<li>'+esc(n.topic)+' · '+n.count+' notes rated Hard or Again</li>').join('')+'</ul>':
   '<p>Rate a practice review to identify topics that need another attempt.</p>')+
  (data.syllabus.length?'<h3>Syllabus coverage</h3>'+data.syllabus.map(n=>'<p>'+esc(n.title)+' · '+n.done+' / '+n.total+' checked</p>').join(''):'')+'</section>';
}
function dailyPriorities(){
 const today=dateKey(new Date()),soon=calendarOffset(today,3);
 const reviews=practiceRecords().filter(n=>n.review&&n.review<=today).length;
 const rounds=interviewRecords().filter(n=>n.status==='Scheduled'&&n.date>=today&&n.date<=soon);
 const exams=extras.exams.filter(n=>n.date>=today&&n.date<=soon);
 if(!reviews&&!rounds.length&&!exams.length)return '';
 return '<section class="daily-priorities"><h2>Time-sensitive preparation</h2>'+
  (reviews?'<a href="#library">'+reviews+' practice '+(reviews===1?'note':'notes')+' due for review <span>→</span></a>':'')+
  rounds.map(n=>'<a href="#interviews">'+esc(n.company)+' · '+esc(n.date)+'<span>→</span></a>').join('')+
  exams.map(n=>'<a href="#exams/'+encodeURIComponent(n.subject)+'">Exam · '+esc(extras.subjects.find(s=>s.id===n.subject)?.title||'Subject')+' · '+esc(n.date)+'<span>→</span></a>').join('')+'</section>';
}
function searchRecords(query){
 const q=query.toLowerCase().trim();
 if(!q)return [];
 const rows=[];
 const add=(items,category,route,title,detail)=>{for(const item of items){
  const label=title(item),description=detail(item);
  if((label+' '+description).toLowerCase().includes(q))rows.push({id:item.id,label,description,category,route:typeof route==='function'?route(item):route});
 }};
 add(state.queue,'Task','queue',n=>n.title,n=>n.topic);
 add(state.taskSeries||[],'Repeating task','queue',n=>n.title,n=>n.topic);
 add(state.logs,'Activity','activity',n=>n.title,n=>n.topic+' '+(n.notes||''));
 add(practiceRecords(),'Practice note','library',n=>n.title,n=>n.topic+' '+n.notes);
 add(interviewRecords(),'Interview','interviews',n=>n.company,n=>n.round+' '+n.notes);
 add(extras.subjects,'Subject',n=>'exams/'+encodeURIComponent(n.id),n=>n.title,n=>n.units.map(u=>u.title+' '+u.notes).join(' '));
 add(extras.meals,'Food log','diet',n=>n.title,n=>n.date+' '+n.group);
 return rows.slice(0,30);
}
function openGlobalSearch(){
 if(deleting||!document.querySelector('#view h1')||document.querySelector('dialog[open]'))return;
 $('searchDialog').showModal();$('globalQuery').focus();
}
document.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&$('searchDialog').open){event.preventDefault();$('searchDialog').close();return}
 if(event.target.id==='globalQuery'&&event.key==='Enter'){
  const first=$('searchResults').querySelector('a');if(first){event.preventDefault();first.click()}
 }
 if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'){
  event.preventDefault();openGlobalSearch();
 }
});
document.addEventListener('input',event=>{
 if(event.target.id!=='globalQuery')return;
 const rows=searchRecords(event.target.value);
 $('searchResults').innerHTML=rows.map(n=>'<a href="#'+n.route+'" data-search-id="'+esc(n.id)+'" data-search-kind="'+esc(n.category)+'"><span>'+esc(n.label)+'</span><small>'+n.category+' · '+esc(n.description.slice(0,100))+'</small></a>').join('');
 $('searchCount').textContent=event.target.value.trim()?(rows.length?rows.length+' '+(rows.length===1?'result':'results')+' (up to 30)':'No matching records'):'Search tasks, notes, interviews, subjects and food logs.';
});
document.addEventListener('click',event=>{
 if(event.target.closest('[data-open-search]'))openGlobalSearch();
 const result=event.target.closest('#searchResults a');
 if(result){
  event.preventDefault();$('searchDialog').close();
  const id=result.dataset.searchId,kind=result.dataset.searchKind;
  if(kind==='Repeating task'){
   const series=state.taskSeries?.find(row=>row.id===id);
   if(series)openEditor('task',series);
   return;
  }
  let target=result.hash,focus='h1';
  if(kind==='Practice note'||kind==='Activity'){
   librarySearch='';libraryTopic='';libraryDue=false;libraryRecall=false;libraryReading=true;
   librarySelection=(kind==='Activity'?'log:':'note:')+id;target='#library';focus='#readingTitle';
  }else if(kind==='Interview'){
   interviewCompany='';interviewSelection=id;focus='#roundTitle';
  }else if(kind==='Food log'){
   const meal=extras.meals.find(n=>n.id===id);if(meal)dietDay=meal.date;
   focus='[data-id="meal~'+CSS.escape(id)+'"]';
  }else if(kind==='Task'){
   plannerMode='list';focus='[data-task-drag="'+CSS.escape(id)+'"] button';
  }
  navigateWorkspace(target,focus);
 }
 if(event.target.closest('[data-close-search]'))$('searchDialog').close();
});
