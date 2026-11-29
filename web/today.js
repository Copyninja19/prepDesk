// Today projects the existing queue, timed sessions and exam records into one daily agenda.
function displayTime(seconds) {
 const minutes = Math.floor(seconds / 60);
 return String(minutes).padStart(2,'0') + ':' + String(seconds % 60).padStart(2,'0');
}

function todayFocusPanel(session) {
 const task = session.active ? session.task : state.queue[0];
 const label = {running:'In focus', paused:'Paused', elapsed:'Time is up', idle:'Up next'}[session.status];
 const title = task?.title || session.goal?.title || (session.active ? 'Focus session' : state.logs.length ? 'Your queue is clear' : 'Plan your first task');
 const timeLabel = session.active&&session.mode==='stopwatch' ? 'Stopwatch' : (session.active?session.duration:task?.minutes)+' min';
 const description = task ? [task.type,task.topic,timeLabel].map(esc).join(' <span aria-hidden="true">/</span> ')
  : session.active ? esc(timeLabel) : 'Choose a topic and set aside time to work on it.';
 let controls;
 if (!session.active) {
  controls = task ? btn('Start focus','focus',task.id,'focus-primary') : btn('Add task','addTask','','focus-primary');
 } else {
  const toggle = session.status==='elapsed' ? '' : btn(session.status==='paused'?'Resume':'Pause','timer','','focus-primary');
  controls = toggle + btn('Log session','timerLog','',toggle?'focus-secondary':'focus-primary') + btn('Reset','reset','','focus-secondary');
 }
 return '<section class="focus-sheet" aria-labelledby="focusTitle"><div class="focus-kicker"><i aria-hidden="true"></i>'+label+'</div>'+
  '<h2 id="focusTitle">'+esc(title)+'</h2><div class="focus-meta">'+description+'</div>'+
  (session.active?'<div class="focus-digits" id="clock" role="timer" aria-label="'+(session.mode==='stopwatch'?'Time focused':'Time remaining')+'">'+displayTime(session.remaining)+'</div>':'')+
  '<div class="focus-actions">'+controls+'</div></section>';
}

function quickTimer(session, expanded) {
 if (session.active) return '';
 const presets = [5,10,14].map(minutes=>'<button class="plain" data-act="duration" data-id="'+minutes+'" aria-pressed="'+
  (session.duration===minutes)+'">'+minutes+' min</button>').join('');
 return '<details class="quick-timer" id="quickTimer"'+(expanded?' open':'')+'><summary>Quick timer</summary>'+
  '<div class="quick-body"><div class="quick-time" id="clock" role="timer" aria-label="Time remaining">'+displayTime(session.remaining)+'</div>'+
  '<div class="quick-presets" role="group" aria-label="Timer duration">'+presets+'</div>'+
  '<div class="quick-custom"><label for="focusMinutes">Custom minutes</label><input type="number" id="focusMinutes" min="1" max="1440" inputmode="numeric" required value="'+session.duration+'">'+
  btn('Apply','durationCustom','','plain')+'</div>'+btn('Start','timer','','')+'</div></details>';
}

function weekSummary(now, monday, week) {
 const today = dateKey(now);
 const totals = new Map();
 for (const log of week) totals.set(log.date,(totals.get(log.date)||0) + log.minutes);
 const goal = state.goal;
 const activeDates = new Set(state.logs.map(log=>log.date));
 let streak = 0;
 let day = activeDates.has(today) ? now : shift(now,-1);
 while(activeDates.has(dateKey(day))){streak++;day=shift(day,-1)}
 const days = Array.from({length:7},(_,index)=>{
  const day = shift(monday,index), key = dateKey(day);
  const active = totals.has(key);
  const label = fmt(day,{weekday:'long',day:'numeric',month:'short'}) + (active ? ', '+totals.get(key)+' min logged' : ', no activity logged');
  return '<li class="'+(active?'practised ':'')+(key===today?'current-day':'')+'" aria-label="'+esc(label)+'"'+
   (key===today?' aria-current="date"':'')+' title="'+esc(label)+'"><span>'+fmt(day,{weekday:'short'}).slice(0,1)+'</span>'+
   '<b>'+day.getDate()+'</b></li>';
 }).join('');
 return '<section class="week-sheet" aria-labelledby="weekTitle"><h2 id="weekTitle">This week</h2>'+
  '<p class="week-total"><strong>'+totals.size+'</strong><span> / '+esc(goal)+' active days</span></p>'+
  '<ul class="week-strip" aria-label="Practice days">'+days+'</ul>'+
  '<p class="week-minutes">'+week.reduce((sum,log)=>sum+log.minutes,0)+' min logged'+(streak?' · '+streak+'-day streak':'')+'</p></section>';
}

function examPreview(now) {
 const today = dateKey(now);
 const currentTime = String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0');
 const next = extras.exams.filter(exam=>exam.date>today || (exam.date===today && (!exam.time || exam.time>=currentTime)))
  .sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time))[0];
 if (!next || next.date<=calendarOffset(today,3)) return '';
 const subject = extras.subjects.find(item=>item.id===next.subject);
 if (!subject) return '';
 const date = new Date(next.date+'T12:00:00');
 return '<section class="exam-preview"><h2>Next exam</h2><a href="#exams/'+encodeURIComponent(subject.id)+'">'+
  '<time datetime="'+esc(next.date)+'"><span>'+fmt(date,{month:'short'})+'</span><b>'+date.getDate()+'</b></time>'+
  '<span><strong>'+esc(subject.title)+'</strong><small>'+[fmt(date,{weekday:'long'}),next.time,next.location].filter(Boolean).map(esc).join(' · ')+'</small></span>'+
  '<span class="exam-arrow" aria-hidden="true">↗</span></a></section>';
}

function queuePreview(session) {
 const highlighted = session.active ? session.task?.id : state.queue[0]?.id;
 const following = state.queue.filter(task=>task.id!==highlighted);
 if (!following.length) return '';
 const rows = following.slice(0,3).map(task=>'<li><div><strong>'+esc(task.title)+'</strong><small>'+
  esc(task.type)+' · '+esc(task.topic)+'</small></div><span>'+esc(task.minutes)+' min</span></li>').join('');
 return '<section class="agenda-list"><div class="agenda-heading"><h2>Next in queue</h2><a href="#queue">View queue <span aria-hidden="true">→</span></a></div>'+
  '<ol>'+rows+'</ol></section>';
}

function practiceSummary(now, week) {
 const weekly = period==='week';
 const entries = (weekly ? week : week.filter(log=>log.date===dateKey(now))).slice().reverse().sort((a,b)=>b.date.localeCompare(a.date));
 const options = [['today','Today'],['week','Week']].map(([value,label])=>'<button data-act="period" data-id="'+value+'" aria-pressed="'+
  (period===value)+'">'+label+'</button>').join('');
 const items = entries.slice(0,3).map(log=>'<li><div><strong>'+esc(log.title)+'</strong><small>'+esc(log.type)+' · '+esc(log.topic)+
  '</small></div><span>'+log.minutes+' min</span></li>').join('');
 const header = '<div class="agenda-heading"><h2>Practice log</h2><div class="agenda-switch" role="group" aria-label="Activity period">'+options+'</div></div>';
 if (!entries.length) return '<section class="agenda-list">'+header+'<p class="quiet-line">No sessions logged '+(weekly?'this week.':'today.')+'</p></section>';
 const counts = new Map();
 for (const entry of entries) {
  const topic = entry.type+' · '+entry.topic;
  counts.set(topic,(counts.get(topic)||0)+1);
 }
 const breakdown = Array.from(counts).sort((a,b)=>b[1]-a[1]).map(([topic,n])=>'<li><span>'+esc(topic)+'</span><span>'+n+(n===1?' session':' sessions')+'</span></li>').join('');
 const areas=types.map(type=>[type,entries.filter(log=>log.type===type).length]).filter(([,n])=>n)
  .map(([type,n])=>esc(type)+' · '+n).join(' / ');
 return '<section class="agenda-list">'+header+'<ol>'+items+'</ol><div class="log-foot"><details><summary>Practice details</summary>'+
  '<p>Sessions by area</p><p>'+areas+'</p>'+(state.stack?'<p>Backend stack · '+esc(state.stack)+'</p>':'')+
  '<ul aria-label="Sessions by topic">'+breakdown+'</ul></details><a href="#activity">All activity <span aria-hidden="true">→</span></a></div></section>';
}

let quickTimerExpanded=false;
function preparationPreview(now){
 const today=dateKey(now);
 const round=interviewRecords().filter(n=>n.status==='Scheduled'&&n.date>=today).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time))[0];
 return round&&round.date>calendarOffset(today,3)?'<section class="exam-preview"><h2>Next interview</h2><a href="#interviews"><span><strong>'+esc(round.company)+'</strong><small>'+esc(round.round)+' · '+esc(round.date)+'</small></span><span aria-hidden="true">→</span></a></section>':'';
}
function renderToday(now) {
 const monday = shift(now,-((now.getDay()+6)%7));
 const today = dateKey(now), first = dateKey(monday);
 const week = state.logs.filter(log=>log.date>=first && log.date<=today);
 const session = focusView();
 const previousTimer = document.getElementById('quickTimer');
 if(previousTimer) quickTimerExpanded=previousTimer.open;
 return '<div class="today"><div class="today-heading"><h1>Today</h1><span>'+fmt(now,{weekday:'long',day:'numeric',month:'long'})+'</span></div>'+
  '<div class="today-layout"><div class="agenda-main">'+todayFocusPanel(session)+dailyPriorities()+queuePreview(session)+practiceSummary(now,week)+'</div>'+
  '<div class="agenda-rail">'+weekSummary(now,monday,week)+preparationPreview(now)+examPreview(now)+quickTimer(session,quickTimerExpanded)+'</div></div></div>';
}
