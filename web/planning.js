// The dated plan is derived from task metadata. Legacy tasks remain in the backlog.
const grovePaths={goalLink:'M10 13a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-2 2 M14 11a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l2-2',today:'M4 5h16v15H4z M8 3v4 M16 3v4 M4 10h16',planner:'M9 6h11 M9 12h11 M9 18h11 M4 6h1 M4 12h1 M4 18h1',library:'M3 5q5-2 9 1 4-3 9-1v14q-5-2-9 1-4-3-9-1z M12 6v14',calendar:'M4 6h16v14H4z M8 3v6 M16 3v6 M4 11h16',exams:'M4 4h16v16H4z M8 9l2 2 5-5 M8 15h8',interviews:'M4 7h16v13H4z M9 7V4h6v3 M4 12h16',insights:'M4 20h17 M7 16v-5 M12 16V5 M17 16V8',diet:'M5 3v5q0 3 3 3t3-3V3 M8 3v18 M18 3q-3 4-3 11h4 M19 3v18',profile:'M15.5 8a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0 M4 21v-2a8 6 0 0 1 16 0v2',settings:'M3 7h4m4 0h10 M3 17h10m4 0h4 M7 4v6h4V4z M13 14v6h4v-6z',focus:'M8 5l12 7-12 7z',play:'M8 5l12 7-12 7z',pause:'M8 5v14 M16 5v14',reset:'M4 10a8 8 0 1 1 1 8 M4 4v6h6',arrow:'M5 12h14 M14 7l5 5-5 5',back:'M19 12H5 M10 7l-5 5 5 5',clock:'M12 8v5l3 2 M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0',search:'M16 16l5 5 M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0',collapse:'M4 4h16v16H4z M9 4v16 M16 9l-3 3 3 3',theme:'M20 13A8 8 0 0 1 11 4 8 8 0 1 0 20 13',plus:'M5 12h14 M12 5v14',check:'M5 12l4 4L19 6'};
function groveIcon(name){return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+(grovePaths[name]||grovePaths.planner)+'"/></svg>'}
function groveHeader(title,sub='',actions=''){return '<div class="heading"><div><h1>'+title+'</h1>'+(sub?'<p>'+sub+'</p>':'')+'</div>'+actions+'</div>'}
let planDate='',plannerMode='list',planningNotice='',quickTimerExpanded=false;
function selectedPlanDate(){return planDate||dateKey(new Date())}
function planWeek(){const day=new Date(selectedPlanDate()+'T12:00:00');return shift(day,-((day.getDay()+6)%7))}
function planNavigation(){
 const selected=selectedPlanDate(),monday=planWeek(),today=dateKey(new Date());
 return '<div class="plan-week"><div class="week-controls"><button class="plain icon-button" data-plan-action="previous" aria-label="Previous week">'+groveIcon('back')+'</button><span>'+fmt(monday,{day:'numeric',month:'short'})+' – '+fmt(shift(monday,6),{day:'numeric',month:'short'})+'</span><button class="plain icon-button" data-plan-action="next" aria-label="Next week">'+groveIcon('arrow')+'</button></div><div class="plan-days" role="group" aria-label="Planning day">'+
  Array.from({length:7},(_,i)=>{const d=shift(monday,i),key=dateKey(d);return '<button data-plan-day="'+key+'" aria-pressed="'+(selected===key)+'"'+(key===today?' aria-current="date"':'')+'><small>'+fmt(d,{weekday:'short'})+'</small><b>'+d.getDate()+'</b></button>'}).join('')+'</div><button class="plain return-today" data-plan-action="today">Today</button></div>';
}
function plannedTasks(day,includeBacklog=false){
 return state.queue.filter(task=>task.plannedDate===day||includeBacklog&&!task.plannedDate)
  .sort((a,b)=>(a.startTime||'99:99').localeCompare(b.startTime||'99:99')||Number(b.priority==='high')-Number(a.priority==='high'));
}
function groveTaskRows(items,editable=false){
 const focused=focusView().task?.id;
 return items.map((task,i)=>'<div class="task-row" draggable="true" data-task-drag="'+esc(task.id)+'"><button class="task-check plain" data-act="done" data-id="'+esc(task.id)+'" aria-label="Complete '+esc(task.title)+'">'+groveIcon('check')+'</button><div class="task-copy"><strong>'+esc(task.title)+'</strong><small>'+esc(task.type+' · '+task.topic)+(task.plannedDate?' · '+esc(task.plannedDate):'')+(task.startTime?' · '+esc(task.startTime):'')+(task.priority==='high'?' · High priority':task.priority==='low'?' · Low priority':'')+'</small></div><span class="task-minutes">'+task.minutes+' min</span>'+btn(focused===task.id?'View focus':'Focus','focus',task.id,'plain')+
  (editable?'<details class="task-menu" name="task-options"><summary aria-label="Task options">•••</summary><div>'+btn('Edit','editTask',task.id,'plain')+(i?'<button class="plain" data-act="up" data-id="'+esc(task.id)+'" aria-label="Move '+esc(task.title)+' up">Move up</button>':'')+btn('Remove','removeTask',task.id,'plain')+'</div></details>':'')+'</div>').join('');
}
function groveQuickTimer(current){
 return '<details class="quick-timer" id="quickTimer"'+(quickTimerExpanded?' open':'')+'><summary>Quick timer</summary><div class="quick-body"><div class="quick-time" id="clock" role="timer" aria-label="'+(current.mode==='stopwatch'?'Time focused':'Time remaining')+'">'+formatClock(current.remaining)+'</div><div class="seg" role="group" aria-label="Timer duration">'+[5,10,14].map(n=>'<button class="plain" data-act="duration" data-id="'+n+'" aria-pressed="'+(current.duration===n)+'">'+n+' min</button>').join('')+'</div><label for="focusMinutes">Custom minutes</label><div class="inline-form"><input id="focusMinutes" type="number" required min="1" max="1440" value="'+current.duration+'">'+btn('Apply','durationCustom','','plain')+'</div>'+btn('Start','timer','','primary')+'</div></details>';
}
function groveFocusPanel(){
 const current=focusView(),active=current.active,task=active?current.task:plannedTasks(selectedPlanDate(),true)[0]||state.queue[0];
 const title=task?.title||current.goal?.title||(active?'Focus session':state.logs.length?'Your queue is clear':'Plan your first task');
 const timeLabel=active&&current.mode==='stopwatch'?'Stopwatch':(active?current.duration:task?.minutes)+' min';
 const status={idle:'Current focus',running:'In focus',paused:'Paused',elapsed:'Time is up'}[current.status];
 const actions=active?(current.status==='elapsed'?'':btn(current.status==='paused'?'Resume':'Pause','timer','','primary'))+btn('Log session','timerLog','','plain')+btn('Reset','reset','','plain'):task?btn('Start focus','focus',task.id,'primary pd-btn pd-btn--primary pd-btn--lg'):btn('Add task','addTask','','primary pd-btn pd-btn--secondary');
 return '<aside class="grove-focus"><div class="focus-title"><div><span class="eyebrow">'+status+'</span><h2>'+esc(title)+'</h2>'+(task?'<p>'+esc(task.type+' · '+task.topic+' · '+timeLabel)+'</p>':'<p>'+esc(active?timeLabel:'Choose a small action to work on.')+'</p>')+'</div>'+(active?'<div class="focus-time" id="clock" role="timer" aria-label="'+(current.mode==='stopwatch'?'Time focused':'Time remaining')+'">'+formatClock(current.remaining)+'</div>':'')+'</div><div class="focus-controls">'+actions+'</div>'+(active?'<a class="focus-immersive" href="#focus">Open focus mode '+groveIcon('arrow')+'</a>':'')+'<div class="focus-context"><h3>Keep the idea close</h3><p>Use your practice notes before or after the session.</p><a href="#library">Practice Library '+groveIcon('arrow')+'</a></div>'+(active?'':groveQuickTimer(current))+'</aside>';
}
function planTimeline(day){
 const tasks=plannedTasks(day).filter(t=>t.startTime);
 const rows=tasks.map(task=>'<button class="timeline-entry" data-act="editTask" data-id="'+esc(task.id)+'"><time>'+esc(task.startTime)+'</time><span><strong>'+esc(task.title)+'</strong><small>'+task.minutes+' min · '+esc(task.topic)+'</small></span>'+groveIcon('clock')+'</button>').join('');
 return '<section class="plan-timeline"><div class="section-heading"><h2>Day timeline</h2><button class="plain" data-plan-action="schedule">Schedule task</button></div>'+(rows||'<p class="empty-inline">No time blocks planned for this day.</p>')+'<details class="time-slots"><summary>Choose a time or drop a task</summary><div class="slot-grid">'+Array.from({length:12},(_,i)=>{const time=String(i+8).padStart(2,'0')+':00';return '<button class="time-slot" data-plan-slot="'+time+'" data-drop-day="'+day+'" data-drop-time="'+time+'">'+time+'</button>'}).join('')+'</div></details></section>';
}
function groveUpcoming(now=new Date()){
 const today=dateKey(now),time=String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0');
 const future=e=>e.date>today||e.date===today&&(!e.time||e.time>=time);
 const events=[...extras.exams.filter(future).map(e=>({date:e.date,time:e.time||'',title:extras.subjects.find(s=>s.id===e.subject)?.title||'Exam',sub:'Exam'+(e.time?' · '+e.time:''),href:'#exams/'+encodeURIComponent(e.subject),icon:'exams'})),...interviewRecords().filter(r=>r.status==='Scheduled'&&future(r)).map(r=>({date:r.date,time:r.time||'',title:r.company,sub:r.round+(r.time?' · '+r.time:''),href:'#interviews',icon:'interviews'}))].sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)).slice(0,3);
 const due=practiceRecords().filter(n=>n.review&&n.review<=today);
 if(!events.length&&!due.length)return '';
 return '<section class="upcoming-section"><h2>Coming up</h2>'+events.map(e=>'<a class="upcoming-row" href="'+e.href+'">'+groveIcon(e.icon)+'<span class="grow"><strong>'+esc(e.title)+'</strong><small>'+esc(e.sub)+'</small></span><time datetime="'+e.date+'">'+fmt(new Date(e.date+'T12:00:00'),{weekday:'short',day:'numeric',month:'short'})+'</time></a>').join('')+(due.length?'<a class="review-link" href="#library">'+due.length+' '+(due.length===1?'note':'notes')+' due for review '+groveIcon('arrow')+'</a>':'')+'</section>';
}
function renderToday(now){
 const prior=document.getElementById('quickTimer');if(prior)quickTimerExpanded=prior.open;
 const day=selectedPlanDate(),tasks=plannedTasks(day,day===dateKey(now)),logs=state.logs.filter(log=>log.date===day);
 return '<div class="grove-today">'+groveHeader('Today',fmt(new Date(day+'T12:00:00'),{weekday:'long',day:'numeric',month:'long'}),btn('+ New task','addTask','','primary pd-btn pd-btn--secondary'))+planNavigation()+(planningNotice?'<p role="status" class="inline-notice">'+esc(planningNotice)+'</p>':'')+'<div class="grove-today-grid"><div class="day-work"><section class="daily-tasks"><div class="section-heading"><h2>Your plan</h2><small>'+tasks.length+' '+(tasks.length===1?'task':'tasks')+'</small></div>'+(tasks.length?groveTaskRows(tasks):'<p class="empty-inline">Your queue is clear.</p>')+'</section>'+planTimeline(day)+groveUpcoming()+'<section class="day-activity"><div class="section-heading"><h2>Practice log</h2><a href="#activity">All activity '+groveIcon('arrow')+'</a></div>'+(logs.length?logRows(logs.slice(-3)):'<p class="empty-inline">No sessions logged on this day.</p>')+'</section></div>'+groveFocusPanel()+'</div></div>';
}
function renderPlanner(){
 const start=planWeek();
 const modes='<div class="seg" role="group" aria-label="Planner view">'+['list','week'].map(mode=>'<button class="plain" data-plan-mode="'+mode+'" aria-pressed="'+(plannerMode===mode)+'">'+(mode==='list'?'All tasks':'Week')+'</button>').join('')+'</div>';
 const body=plannerMode==='list'?'<section class="planner-list">'+((state.taskSeries||[]).map(s=>'<div class="task-row"><strong>'+esc(s.title)+'</strong>'+btn('Edit series','editTask',s.id)+'</div>').join(''))+(state.queue.length?groveTaskRows(state.queue,true):state.taskSeries?.length?'':'<div class="empty-state"><h2>Your queue is clear</h2><p>Choose one small action to begin with.</p></div>')+'</section>':
  '<div class="planner-board" tabindex="0" role="region" aria-label="Weekly task plan">'+Array.from({length:7},(_,i)=>{const day=shift(start,i),key=dateKey(day);return '<section class="plan-column" data-drop-day="'+key+'"><button class="column-heading" data-plan-day="'+key+'">'+fmt(day,{weekday:'short',day:'numeric'})+'</button>'+[...plannedTasks(key),...repeatingTasksOn(key)].map(task=>'<div class="week-task" '+(task.seriesId?'':'draggable="true" data-task-drag="'+esc(task.id)+'"')+'><strong>'+esc(task.title)+'</strong>'+movedOccurrenceLabel(task)+'<small>'+esc(task.startTime||'Any time')+' · '+task.minutes+' min</small>'+btn('Edit','editTask',task.id,'plain')+'</div>').join('')+'<button class="plain" data-plan-new="'+key+'">+ Add</button></section>'}).join('')+'</div><section class="backlog-section"><h2>Unscheduled</h2>'+groveTaskRows(state.queue.filter(task=>!task.plannedDate),true)+'</section>';
 return groveHeader('Tasks','',btn('＋ Add task','addTask','','primary pd-btn pd-btn--secondary'))+'<div class="planner-toolbar">'+modes+(plannerMode==='week'?planNavigation():'<a href="#dashboard">Open daily plan '+groveIcon('arrow')+'</a>')+'</div>'+body;
}
function openPlannedTask(date,time=''){openEditor('task',{plannedDate:date,startTime:time,minutes:readLocal('prep-desk:focus-default',25)})}
document.addEventListener('click',event=>{
 const b=event.target.closest('[data-plan-action],[data-plan-day],[data-plan-mode],[data-plan-slot],[data-plan-new]');if(!b)return;
 if(b.dataset.planSlot){openPlannedTask(selectedPlanDate(),b.dataset.planSlot);return}
 if(b.dataset.planNew){openPlannedTask(b.dataset.planNew);return}
 if(b.dataset.planMode)plannerMode=b.dataset.planMode;
 if(b.dataset.planDay)planDate=b.dataset.planDay;
 const action=b.dataset.planAction;
 if(action==='previous'||action==='next')planDate=dateKey(shift(new Date(selectedPlanDate()+'T12:00:00'),action==='previous'?-7:7));
 if(action==='today')planDate='';
 if(b.matches('a[href]'))return; // Hash navigation renders the destination.
 if(action==='schedule'){openPlannedTask(selectedPlanDate());return}
 render();const focus=document.querySelector('[data-plan-day="'+selectedPlanDate()+'"]');if(focus&&event.detail===0)focus.focus();
});
document.addEventListener('dragstart',event=>{const task=event.target.closest('[data-task-drag]');if(!task)return;event.dataTransfer.setData('application/x-prepdesk-task',task.dataset.taskDrag);event.dataTransfer.effectAllowed='move'});
document.addEventListener('dragover',event=>{if(event.target.closest('[data-drop-day]')&&Array.from(event.dataTransfer.types).includes('application/x-prepdesk-task'))event.preventDefault()});
document.addEventListener('drop',event=>{
 const target=event.target.closest('[data-drop-day]');if(!target)return;
 const task=state.queue.find(t=>t.id===event.dataTransfer.getData('application/x-prepdesk-task'));if(!task)return;
 event.preventDefault();task.plannedDate=target.dataset.dropDay;if(target.dataset.dropTime)task.startTime=target.dataset.dropTime;
 save();planningNotice='Task rescheduled. Use Edit to change or clear its date.';render();
});

function repeatFields(item){
 const days=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
 return '<label>Repeat<select name="repeat" aria-label="Repeat">'+['Off','Daily','Weekly'].map(mode=>'<option '+(mode===(item.repeat||'Off')?'selected':'')+'>'+mode+'</option>').join('')+'</select></label>'+
 '<fieldset id="repeatDays" '+(item.repeat==='Weekly'?'':'hidden')+'><legend>Repeat on</legend>'+days.map((label,i)=>'<label class="check"><input type="checkbox" name="weekday" value="'+i+'" '+(item.weekdays?.includes(i)?'checked':'')+'>'+label+'</label>').join('')+'</fieldset>';
}
function scheduledOn(series,day){
 return day>=series.plannedDate&&(series.repeat==='Daily'||series.weekdays.includes(new Date(day+'T12:00:00').getDay()));
}
function repeatingTasksOn(day){
 const rows=[];
 for(const series of state.taskSeries||[]){
  const exceptions=(state.taskExceptions||[]).filter(row=>row.seriesId===series.id);
  const originals=exceptions.filter(row=>row.movedTo===day&&scheduledOn(series,row.original)).map(row=>row.original);
  if(scheduledOn(series,day)&&!exceptions.some(row=>row.original===day))originals.push(day);
  for(const original of originals)rows.push({...series,id:series.id+'_'+original,seriesId:series.id,original,plannedDate:day});
 }
 return rows;
}
function movedOccurrenceLabel(task){
 if(!task.original||task.original===task.plannedDate)return '';
 return '<small>Moved from '+esc(fmt(new Date(task.original+'T12:00:00'),{weekday:'short',month:'short',day:'numeric'}))+'</small>';
}
function occurrenceById(id){
 const original=id.slice(-10),series=(state.taskSeries||[]).find(row=>row.id+'_'+original===id);
 if(!series||!scheduledOn(series,original))return;
 const exception=state.taskExceptions?.find(row=>row.id===id);
 if(exception&&!exception.movedTo)return;
 return {series,original,day:exception?.movedTo||original};
}
function recordOccurrence(id,change){
 if(blocked||conflict||deleting)return false;
 const occurrence=occurrenceById(id);if(!occurrence)return false;
 const {series,original,day}=occurrence;
 const exceptions=state.taskExceptions??=[];
 const next={id,seriesId:series.id,original,...change};
 const index=exceptions.findIndex(row=>row.id===id);
 if(index<0)exceptions.push(next);else exceptions[index]=next;
 if(change.status==='completed')state.logs.push({id:'done-'+id,title:series.title,type:series.type,topic:series.topic,date:day,minutes:0});
 return save();
}
