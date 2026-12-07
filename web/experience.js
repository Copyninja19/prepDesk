// Grove's focus, evidence and preferences views share the existing workspace and timer.
// This script loads before app.js; app-owned values are only read inside functions.
let groveActivityQuery='';
let groveActivityIndex=0;
let groveExperienceInstalled=false;

function experienceButton(label,action,kind='plain',id=''){
 return '<button type="button" class="'+kind+'" data-act="'+action+'" data-id="'+esc(id)+'">'+label+'</button>';
}

function recentFocusSessions(){
 const sessions=state.logs.filter(isTrackedFocusLog).reverse().sort((a,b)=>b.date.localeCompare(a.date)).slice(0,3);
 const rows=sessions.map(log=>'<li><strong>'+esc(log.title)+'</strong><small>'+log.minutes+' min · <time datetime="'+esc(log.date)+'">'+workDate(log.date)+'</time></small></li>');
 return '<details class="recent-focus"><summary>Recent sessions</summary><div class="recent-focus-content">'+
  (rows.length?'<ul>'+rows.join('')+'</ul>':'<p>No focus sessions yet.</p>')+
  '<a class="text-link" href="#activity" data-focus-activity-link>Your activity</a></div></details>';
}
function renderGroveFocus(){
 const focus=focusView(),immersive=focus.active&&focusImmersive;
 const dailyTarget=growth.focusSettings?.dailyTargetMinutes||120,daily=focusDailyProgress(state.logs,session,dateKey(new Date()),Date.now(),dailyTarget),breakActive=focusBreakDeadline>Date.now();
 const status={idle:'Make room for one thing',running:'In focus',paused:'Take a breath',elapsed:focus.mode==='stopwatch'?'A full day of focus':'Time is up'}[focus.status];
 const title=focus.task?.title||focus.goal?.title||(focus.active?'One thing at a time.':'A little space to focus.');
 const detail=focus.task?[focus.task.type,focus.task.topic].filter(Boolean).join(' · '):focus.active?'Your attention, one moment at a time.':'Choose what matters, then give it your attention.';
 const action=breakActive?'':focus.status==='elapsed'?'':experienceButton(focus.status==='running'?'Pause':focus.status==='paused'?'Resume':'Start focus','timer','grove-focus-primary');
 const controls=breakActive?'<p>Voluntary break <span data-break-clock>'+formatClock(Math.ceil((focusBreakDeadline-Date.now())/1000))+'</span></p>'+experienceButton('End break','focusBreakEnd','grove-focus-primary'):action+(focus.active?experienceButton('Log session','timerLog',action?'grove-focus-secondary':'grove-focus-primary')+experienceButton('Reset','reset','grove-focus-reset'):(state.logs.some(log=>log.focus)&&(growth.focusSettings?.breakMinutes??5)>0?experienceButton('Take a break','focusBreak','grove-focus-secondary'):''));
 const presets=[10,25,50].map(minutes=>'<button type="button" data-act="duration" data-id="'+minutes+'" aria-pressed="'+(minutes===focus.duration)+'">'+minutes+' min</button>').join('');
 const durationControl=focus.mode==='stopwatch'?'<p class="grove-focus-duration">Count up at your own pace. Up to 24 hours per session.</p>':
  '<div class="grove-focus-duration-picker"><div class="grove-duration-presets" role="group" aria-label="Session duration">'+presets+'</div>'+
  '<details class="grove-custom-duration"><summary>Custom duration</summary><div><label for="focusMinutes">Minutes</label><input id="focusMinutes" type="number" min="1" max="1440" required inputmode="numeric" value="'+focus.duration+'">'+experienceButton('Apply','durationCustom')+'</div></details></div>';
 const purposeOpen=document.querySelector?.('.growth-focus-purpose')?.open??(typeof matchMedia!=='function'||!matchMedia('(max-width:650px)').matches);
 const choices=!focus.active&&!breakActive?'<div class="growth-focus-setup"><div class="growth-focus-step"><span class="growth-focus-step-number">01</span><div><h3>Find your rhythm</h3><div class="growth-focus-modes" role="group" aria-label="Timer mode">'+['countdown','stopwatch'].map(mode=>'<button type="button" data-act="focusMode" data-id="'+mode+'" aria-pressed="'+(focus.mode===mode)+'">'+(mode==='countdown'?'Countdown':'Stopwatch')+'</button>').join('')+'</div><p>Set a finish line, or let your time unfold.</p></div></div><details class="growth-focus-purpose"'+(purposeOpen?' open':'')+'><summary><span class="growth-focus-step-number">02</span><span>Give this time a purpose<small>Task or goal · optional</small></span></summary><div class="growth-focus-purpose-fields"><label for="focusTask">Task (optional)</label><select id="focusTask"><option value="">An open focus session</option>'+state.queue.map(task=>'<option value="'+esc(task.id)+'"'+(focusTaskId===task.id?' selected':'')+'>'+esc(task.title)+'</option>').join('')+'</select>'+(state.taskSeries?.length?'<small id="focusRepeatHint">Only one-off tasks can be linked to Focus. Complete recurring occurrences in Today.</small>':'')+'<label for="focusGoal">Goal (optional)</label><select id="focusGoal"><option value="">No linked goal</option>'+growthView().goals.filter(goal=>goal.status==='active').map(goal=>'<option value="'+esc(goal.id)+'"'+(focusGoalId===goal.id?' selected':'')+'>'+esc(goal.title)+'</option>').join('')+'</select><p>Logging time never completes a task or goal automatically.</p></div></details></div>':'';
 if(!breakActive && (!focus.active || immersive && focusPresentation==='solid')){
  const heading=focus.task?.title||focus.goal?.title||state.queue.find(t=>!focus.active && t.id===focusTaskId)?.title||'Focus session';
  const finished=focus.status==='elapsed';
  const label=finished?'Log session':focus.status==='running'?'Pause':focus.status==='paused'?'Resume':'Start focus';
  const settings=focus.active?experienceButton('Leave immersive view','focusImmersion')+experienceButton('Blurred overlay','focusPresentation')+(document.fullscreenEnabled?experienceButton('Fullscreen','focusFullscreen'):'')+experienceButton('Reset session','reset'):choices+durationControl;
  const ticks=Array.from({length:8},(_,i)=>'<line x1="150" y1="12" x2="150" y2="24" transform="rotate('+i*45+' 150 150)"/>').join('');
  return '<div class="grove-focus-page session-stage" '+(immersive?'role="dialog" aria-modal="true" aria-labelledby="groveFocusTitle"':'')+'><header><a href="#dashboard" aria-label="Prep Desk, back to Today">Prep Desk</a><details class="session-options"><summary>Focus</summary><div>'+settings+'</div></details></header><h1 id="groveFocusTitle">'+esc(heading)+'</h1><div class="session-dial"><svg viewBox="0 0 300 300" aria-hidden="true"><circle class="session-track" cx="150" cy="150" r="143"/>'+ticks+'<circle class="session-arc" data-timer-progress cx="150" cy="150" r="143" transform="rotate(-90 150 150)" stroke-dasharray="898.4955"/></svg><div class="session-reading">'+((extras.profileOptions?.motivation??true)?'<em>One problem at a time.</em>':'')+'<strong id="clock" role="timer">'+formatClock(focus.remaining)+'</strong></div><button class="session-control" data-act="'+(finished?'timerLog':'timer')+'"><i>'+groveIcon(focus.status==='running'?'pause':finished?'check':'play')+'</i><span>'+label+'</span></button></div><footer>'+(focus.active&&!finished?experienceButton('Finish session','timerLog'):!focus.active?'<button class="plain" data-session-settings>Session setup</button>'+recentFocusSessions():'')+'</footer><p id="focusNotice" role="status"></p></div>';
 }
 return '<div class="grove-experience grove-focus-page '+(focus.active?'growth-focus-active':'growth-focus-idle')+'" data-presentation="'+focusPresentation+'" data-state="'+(focus.status==='elapsed'?'finished':focus.status)+'"'+(immersive?' role="dialog" aria-modal="true" aria-labelledby="groveFocusTitle"':'')+'><header class="grove-focus-header"><a href="#dashboard">← Back to Today</a><h1>Focus</h1><div class="growth-focus-view-controls">'+(focus.active?experienceButton(immersive?'Leave immersive view':'Enter immersive view','focusImmersion','plain')+experienceButton(focusPresentation==='solid'?'Blurred overlay':'Solid view','focusPresentation','plain')+(document.fullscreenEnabled?experienceButton(document.fullscreenElement?'Exit fullscreen':'Fullscreen','focusFullscreen','plain'):''):'')+'</div></header>'+
  '<div class="growth-focus-composition">'+choices+'<section class="grove-focus-room" aria-labelledby="groveFocusTitle"><p class="grove-focus-status" role="status"><i aria-hidden="true"></i>'+status+'</p>'+
  (extras.profileOptions?.motivation?'<p>One session at a time.</p>':'')+'<h2 id="groveFocusTitle">'+esc(title)+'</h2><p class="grove-focus-topic">'+esc(focus.task?'Task · '+detail:focus.goal?'Goal · '+focus.goal.title:'Open session · no task required')+'</p>'+(focus.task&&focus.goal?'<p class="growth-focus-goal">'+esc(focus.goal.title)+'</p>':'')+
  '<div class="growth-timer-ring"><svg viewBox="0 0 300 300" aria-hidden="true"><circle cx="150" cy="150" r="143"/><circle data-timer-progress cx="150" cy="150" r="143" stroke-dasharray="898.4955"/></svg><div><div class="grove-focus-clock" id="clock" role="timer" aria-live="off" aria-label="'+(focus.mode==='stopwatch'?'Time focused':'Time remaining')+'">'+formatClock(focus.remaining)+'</div><span class="growth-focus-clock-label">'+(focus.mode==='stopwatch'?'Time focused':'Time remaining')+'</span></div></div>'+(focus.active?'<div class="growth-focus-progress" data-focus-progress role="progressbar" aria-label="'+(focus.mode==='stopwatch'?'Session capacity used':'Session progress')+'" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+Math.round(focus.progress*100)+'"><span data-focus-elapsed>'+formatClock(focus.elapsed)+' focused</span><span>'+(focus.mode==='stopwatch'?'Stopwatch · 24h limit':focus.duration+' min countdown')+'</span></div>':durationControl)+
  '<div class="grove-focus-controls">'+controls+'</div>'+
  '<section class="focus-daily" aria-label="Daily Focus progress"><div><span data-daily-total>'+Math.floor(daily.totalMinutes)+' / '+dailyTarget+' min</span><span data-daily-percent>'+Math.floor(daily.percent)+'%</span></div><div class="focus-daily-track"><i data-daily-bar style="width:'+daily.percent+'%"></i></div><p><span data-daily-committed>'+Math.floor(daily.committedMinutes)+' min logged</span> · <span data-daily-provisional>'+Math.floor(daily.provisionalMinutes)+' min provisional</span></p>'+experienceButton('Daily target · '+dailyTarget+' min · Edit','focusTarget','plain')+'<p class="focus-unallocated"'+(daily.unallocatedMinutes?'':' hidden')+'>'+Math.floor(daily.unallocatedMinutes)+' min from an older timer has no recorded interval. It remains in your session and activity log.</p></section>'+
  '<p class="grove-focus-caption">'+(focus.status==='elapsed'?'Log this session to save your time.':focus.status==='paused'?'Paused time is excluded.':focus.active?'Your timer continues when you leave.':'')+'</p><p id="focusNotice" role="status"></p></section></div>'+
  '<footer class="grove-focus-footer"><span>'+(focus.active?'Log any amount of time. Complete tasks only when you choose.':'No task or goal required. Just a little time for yourself.')+'</span><span>Your timer stays with you as you move around.</span></footer></div>';
}

function groveEvidence(now=new Date()){
 const today=dateKey(now);
 const days=Array.from({length:7},(_,index)=>{
  const day=shift(now,index-6),key=dateKey(day);
  const logs=state.logs.filter(log=>log.date===key);
  return {key,date:day,minutes:logs.reduce((sum,log)=>sum+(Number(log.minutes)||0),0),sessions:logs.length};
 });
 const recent=state.logs.filter(log=>log.date>=days[0].key&&log.date<=today);
 const activeDates=new Set(state.logs.map(log=>log.date));
 let streak=0,day=activeDates.has(today)?now:shift(now,-1);
 while(activeDates.has(dateKey(day))){streak++;day=shift(day,-1)}
 const topicCounts=new Map();
 for(const log of recent){
  const topic=log.topic||'Uncategorized',key=log.type+'\n'+topic;
  const count=topicCounts.get(key)||{topic,type:log.type,today:0,week:0};
  count.week++;if(log.date===today)count.today++;topicCounts.set(key,count);
 }
 const weak=new Map();
 for(const note of extras.practice||[]){
  const rating=note.reviews?.at(-1)?.rating;
  if(rating!=='hard'&&rating!=='again')continue;
  const key=note.topic.trim().toLowerCase();
  const current=weak.get(key)||{topic:note.topic,count:0};current.count++;weak.set(key,current);
 }
 return {days,streak,topics:[...topicCounts.values()].sort((a,b)=>b.week-a.week||a.topic.localeCompare(b.topic)),minutes:days.reduce((sum,day)=>sum+day.minutes,0),sessions:recent.length,activeDays:days.filter(day=>day.sessions>0).length,
  areas:[...new Set(state.logs.map(log=>log.type))].sort().map(type=>({type,sessions:recent.filter(log=>log.type===type).length,minutes:recent.filter(log=>log.type===type).reduce((sum,log)=>sum+(Number(log.minutes)||0),0)})),
  weak:[...weak.values()].sort((a,b)=>b.count-a.count),
  syllabus:(extras.subjects||[]).map(subject=>({title:subject.title,done:subject.units.filter(unit=>unit.done).length,total:subject.units.length}))};
}

function groveActivityPage(query=groveActivityQuery,index=groveActivityIndex){
 const needle=query.toLowerCase().trim();
 const records=state.logs.filter(log=>!needle||[log.title,log.topic,log.type,log.date,log.notes].join(' ').toLowerCase().includes(needle))
  .slice().sort((a,b)=>b.date.localeCompare(a.date));
 const pageCount=Math.max(1,Math.ceil(records.length/20));
 const page=Math.min(Math.max(0,index),pageCount-1);
 return {items:records.slice(page*20,page*20+20),page,pageCount,total:records.length};
}

function groveActivityResults(){
 const result=groveActivityPage();
 groveActivityIndex=result.page;
 const first=result.total?result.page*20+1:0,last=Math.min(result.total,(result.page+1)*20);
 return '<div class="grove-activity-count" role="status">'+(groveActivityQuery.trim()?'Found '+result.total+' matching '+(result.total===1?'session':'sessions'):result.total+' logged '+(result.total===1?'session':'sessions'))+'</div>'+
  '<div class="grove-activity-rows">'+(result.items.length?logRows(result.items,true):'<div class="grove-evidence-empty"><h3>'+ (groveActivityQuery.trim()?'No matching sessions':'Your story starts with a session')+'</h3><p>'+(groveActivityQuery.trim()?'Try a title, topic, area or date.':'Log a little work, and it will be here to look back on.')+'</p></div>')+'</div>'+
  (result.pageCount>1?'<div class="grove-pagination"><button type="button" class="plain" data-experience-page="'+(result.page-1)+'"'+(result.page===0?' disabled':'')+'>← Previous</button><span>'+first+'–'+last+' of '+result.total+'</span><button type="button" class="plain" data-experience-page="'+(result.page+1)+'"'+(result.page===result.pageCount-1?' disabled':'')+'>Next →</button></div>':'');
}

function renderGroveInsights(page='insights',now=new Date()){
 const data=groveEvidence(now),max=Math.max(1,...data.days.map(day=>day.minutes));
 const bars=data.days.map(day=>'<div class="grove-study-day"><span class="grove-study-value">'+day.minutes+'</span><div class="grove-study-track"><span style="height:'+Math.max(day.minutes?3:0,day.minutes/max*100)+'%"></span></div><span>'+fmt(day.date,{weekday:'short'})+'</span></div>').join('');
 const table=data.days.map(day=>'<tr><th scope="row">'+fmt(day.date,{weekday:'long',day:'numeric',month:'short'})+'</th><td>'+day.minutes+'</td><td>'+day.sessions+'</td></tr>').join('');
 const topics='<details class="grove-chart-data"><summary>Sessions by topic</summary><div class="grove-table-scroll"><table><caption>Topic sessions · today and the last 7 days</caption><thead><tr><th scope="col">Topic</th><th scope="col">Today</th><th scope="col">7 days</th></tr></thead><tbody>'+data.topics.map(n=>'<tr><th scope="row">'+esc(n.type)+' · '+esc(n.topic)+'</th><td>'+n.today+'</td><td>'+n.week+'</td></tr>').join('')+'</tbody></table>'+(data.topics.length?'':'<p>No topic sessions logged in the last 7 days.</p>')+'</div></details>';
 const areas=data.areas.map(area=>'<div class="grove-area-row"><div><span>'+area.type+'</span><small>'+area.sessions+' '+(area.sessions===1?'session':'sessions')+' · '+area.minutes+' min</small></div><div class="grove-evidence-track"><span style="width:'+(data.sessions?area.sessions/data.sessions*100:0)+'%"></span></div></div>').join('');
 const weak=data.weak.length?'<ul class="grove-revisit-list">'+data.weak.map(topic=>'<li><span>'+esc(topic.topic)+'</span><small>'+topic.count+' '+(topic.count===1?'note':'notes')+' rated Hard or Again</small></li>').join('')+'</ul>':'<p class="grove-evidence-empty">Rate a practice review to find topics that need another look.</p>';
 const syllabus=data.syllabus.length?data.syllabus.map(subject=>'<div class="grove-syllabus-row"><div><span>'+esc(subject.title)+'</span><small>'+subject.done+' of '+subject.total+' units checked</small></div><progress value="'+subject.done+'" max="'+Math.max(1,subject.total)+'" aria-label="'+esc(subject.title)+': '+subject.done+' of '+subject.total+' units checked"></progress></div>').join(''):'<p class="grove-evidence-empty">Add subjects and units in Exams to track your syllabus.</p>';
 return '<div class="grove-experience grove-insights-page"><div class="heading"><div><h1>'+(page==='activity'?'Activity log':'Insights')+'</h1><p>Small efforts, seen over time.</p></div><a class="plain grove-heading-link" href="#focus">Make time to focus →</a></div>'+
  '<section class="grove-evidence-summary" aria-label="Last seven days"><div><span>Time invested</span><strong>'+data.minutes+'</strong><small>minutes in the last 7 days</small></div><div><span>Sessions logged</span><strong>'+data.sessions+'</strong><small>in the last 7 days</small></div><div><span>Active days</span><strong>'+data.activeDays+'<em> / 7</em></strong><small>weekly goal: '+esc(state.goal)+' days</small></div></section>'+
  '<div class="grove-insights-grid"><section class="grove-evidence-card grove-study-card"><div class="grove-evidence-heading"><div><h2>A little, often</h2><p>Minutes logged · last 7 days</p></div></div><figure class="grove-study-figure"><figcaption class="grove-visually-hidden">Study minutes for each of the last seven days. Daily totals are available below.</figcaption><div class="grove-study-chart" aria-hidden="true">'+bars+'</div></figure><details class="grove-chart-data"><summary>View daily totals</summary><div class="grove-table-scroll"><table><caption>Daily study totals</caption><thead><tr><th scope="col">Day</th><th scope="col">Minutes</th><th scope="col">Sessions</th></tr></thead><tbody>'+table+'</tbody></table></div></details></section>'+
  '<section class="grove-evidence-card"><h2>Where your attention went</h2><p>Sessions by preparation area · last 7 days</p><div class="grove-area-list">'+areas+'</div>'+topics+'<p class="grove-streak">Current streak · '+data.streak+' '+(data.streak===1?'day':'days')+'</p></section>'+
  '<section class="grove-evidence-card"><div class="grove-evidence-heading"><h2>Worth another look</h2><a href="#library">Practice notes →</a></div><p>Based on your latest review responses.</p>'+weak+'</section>'+
  '<section class="grove-evidence-card"><div class="grove-evidence-heading"><h2>Syllabus coverage</h2><a href="#exams">Your subjects →</a></div><p>Units you have checked off, across your subjects.</p><div class="grove-syllabus-list">'+syllabus+'</div></section></div>'+
  '<section class="grove-activity-panel" aria-labelledby="groveActivityTitle"><div class="grove-evidence-heading"><div><h2 id="groveActivityTitle">Your activity</h2><p>The work you showed up for. Every session stays accessible.</p></div></div><label class="grove-activity-search" for="groveActivitySearch">Search activity<input type="search" id="groveActivitySearch" placeholder="Search title, topic, area or date" value="'+esc(groveActivityQuery)+'"></label><div id="groveActivityResults">'+groveActivityResults()+'</div></section></div>';
}

function groveDefaultDuration(){
 const minutes=readLocal('prep-desk:focus-default',10);
 return Number.isInteger(minutes)&&minutes>=1&&minutes<=1440?minutes:10;
}

function groveDensity(){
 return readLocal('prep-desk:density','comfortable')==='compact'?'compact':'comfortable';
}

function renderGroveSettings(){
 const selected=(value,current)=>value===current?' selected':'';
 const theme=readLocal('prep-desk-theme','system');
 const density=groveDensity();
 return '<div class="grove-experience grove-settings-page"><div class="heading"><div><h1>Settings</h1><p>A desk that feels like yours.</p></div></div>'+
  '<section class="grove-settings-section" aria-labelledby="groveGoalsTitle"><div class="grove-settings-intro"><h2 id="groveGoalsTitle">Your preparation</h2><p>Keep your goals small enough to return to.</p></div><div class="grove-settings-fields"><label for="stack">Active backend stack <span class="grove-field-optional">(optional)</span><input id="stack" maxlength="100" placeholder="For example, Node.js and PostgreSQL" value="'+esc(state.stack)+'"></label><label for="goal">Weekly active-day goal<input id="goal" type="number" min="1" max="7" required value="'+esc(state.goal)+'"><small>A day counts when you log at least one session.</small></label><div class="grove-settings-save">'+experienceButton('Save settings','settings','grove-settings-primary')+'<span role="status" id="notice"></span></div></div></section>'+
  '<section class="grove-settings-section" aria-labelledby="groveAppearanceTitle"><div class="grove-settings-intro"><h2 id="groveAppearanceTitle">Make yourself comfortable</h2><p>These preferences stay in this browser.</p></div><div class="grove-settings-fields"><label for="themePreference">Appearance<select id="themePreference"><option value="system"'+selected('system',theme)+'>Follow device</option><option value="light"'+selected('light',theme)+'>Light</option><option value="dark"'+selected('dark',theme)+'>Dark</option></select></label><label for="densityPreference">Layout density<select id="densityPreference"><option value="comfortable"'+selected('comfortable',density)+'>Comfortable · a little breathing room</option><option value="compact"'+selected('compact',density)+'>Compact · more on your desk</option></select></label><label for="focusDefaultPreference">Default focus duration<input id="focusDefaultPreference" type="number" min="1" max="1440" required inputmode="numeric" value="'+groveDefaultDuration()+'"><small>Minutes for a new quick timer. Task timers use the task’s own duration.</small></label><p class="grove-local-notice" id="experienceNotice" role="status">Preferences save as you change them.</p></div></section></div>';
}

function installExperience(){
 document.body.dataset.density=groveDensity();
 if(!focusView().active)duration=groveDefaultDuration();
 if(groveExperienceInstalled)return;
 groveExperienceInstalled=true;
 document.addEventListener('change',event=>{
  const input=event.target;
  let stored;
  if(input.id==='densityPreference'){
   if(!['comfortable','compact'].includes(input.value))return;
   stored=writeLocal('prep-desk:density',input.value);
   if(stored)document.body.dataset.density=input.value;
  }else if(input.id==='focusDefaultPreference'){
   if(!input.reportValidity())return;
   const minutes=Number(input.value);
   if(!Number.isInteger(minutes)||minutes<1||minutes>1440)return;
   stored=writeLocal('prep-desk:focus-default',minutes);
   if(stored&&!focusView().active)duration=minutes;
  }else return;
  const notice=document.getElementById('experienceNotice');
  if(notice)notice.textContent=stored?'Saved in this browser.':'This preference could not be saved. Check browser storage and try again.';
 });
 document.addEventListener('input',event=>{
  if(event.target.id!=='groveActivitySearch')return;
  groveActivityQuery=event.target.value;groveActivityIndex=0;
  const results=document.getElementById('groveActivityResults');
  if(results)results.innerHTML=groveActivityResults();
 });
 document.addEventListener('click',event=>{
  const button=event.target.closest('[data-experience-page]');
  if(!button||button.disabled)return;
  groveActivityIndex=Number(button.dataset.experiencePage);
  const results=document.getElementById('groveActivityResults');
  if(!results)return;
  results.innerHTML=groveActivityResults();
  const heading=document.getElementById('groveActivityTitle');
  if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true})}
 });
 window.addEventListener('storage',event=>{
  if(event.key==='prep-desk:density'||event.key===null)document.body.dataset.density=groveDensity();
  if((event.key==='prep-desk:focus-default'||event.key===null)&&!focusView().active)duration=groveDefaultDuration();
 });
}

document.addEventListener('click',e=>{if(e.target.closest('[data-session-settings]')){const menu=document.querySelector('.session-options');menu.open=true;menu.querySelector('summary').focus()}});

document.addEventListener('click',event=>{
 if(event.target.closest('[data-focus-activity-link]')&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&!event.altKey){
  event.preventDefault();navigateWorkspace('#activity','#groveActivityTitle');
 }
});
