// Focus-first Today projects canonical records; no demonstration records are seeded.
let ffQuickTitle='',ffQuickId='',ffTodayNotice='',ffQuickStaged=null,ffQuickSaving=false,ffQuickRebind=false;
function ffDaily(){const settings=growthView().focusSettings??{dailyTargetMinutes:120,breakMinutes:5};return focusDailyProgress(state.logs,session,dateKey(new Date()),Date.now(),settings.dailyTargetMinutes)}
function ffTimeLabel(minutes){const n=Math.floor(minutes);return n>=60?Math.floor(n/60)+'h '+(n%60)+'m':n+' min'}
function ffUrgency(task,now=new Date()){
 if(!task.deadline)return '';const today=dateKey(now),day=new Date(task.deadline+'T12:00:00'),label=fmt(day,{day:'numeric',month:'short'});
 return task.deadline<today?'<span class="ff-urgency-overdue">! Overdue · '+label+'</span>':task.deadline<=dateKey(shift(now,1))?'<span class="ff-urgency-soon">◷ Due '+(task.deadline===today?'today':'tomorrow')+'</span>':'Due '+esc(label);
}
function ffRelevantTasks(now=new Date()){const today=dateKey(now);return state.queue.filter(t=>!t.plannedDate||t.plannedDate<=today||t.deadline&&t.deadline<=today).sort((a,b)=>(a.deadline||'9999').localeCompare(b.deadline||'9999')||Number(b.priority==='high')-Number(a.priority==='high')).slice(0,4)}
function ffTask(task){const goals=growthView().goals.filter(g=>g.taskRefs.some(r=>r.id===task.id));return '<div class="ff-task"><button class="task-check plain" data-ff-complete="'+esc(task.id)+'" aria-label="Complete '+esc(task.title)+'">'+groveIcon('check')+'</button><div class="ff-task-copy"><button class="ff-task-title" data-act="editTask" data-id="'+esc(task.id)+'">'+esc(task.title)+'</button><small>'+[ffUrgency(task),task.priority==='high'?'↑ High priority':'',goals[0]?'↗ '+esc(goals[0].title):''].filter(Boolean).join(' · ')+'</small></div><button class="plain ff-task-focus" data-act="focus" data-id="'+esc(task.id)+'" aria-label="Focus on '+esc(task.title)+'">'+groveIcon('focus')+'</button></div>'}
function ffGoal(goal){const progress=growthProgress(goal);return '<article class="ff-goal"><a href="#goals/'+encodeURIComponent(goal.id)+'">'+esc(goal.title)+' ↗</a><p>'+esc(progress.label)+'</p><div class="ff-meter"><i style="width:'+progress.percent+'%"></i></div><div class="ff-meter-label"><small>'+(goal.mode==='tasks'?'Completed leaf tasks':goal.mode==='manual'?'Updated by you':'Measurable target')+'</small><strong>'+Math.round(progress.percent)+'%</strong></div></article>'}
function focusFirstUpdateToday(){
 if(!$('ffTodayTotal'))return;
 const d=ffDaily(),f=focusView(),target=growthView().focusSettings?.dailyTargetMinutes??120;
 $('ffTodayTotal').textContent=ffTimeLabel(d.committedMinutes)+' saved'+(d.provisionalMinutes>0?' + '+ffTimeLabel(d.provisionalMinutes)+' current':'');
 $('ffTodayPercent').textContent=Math.floor(d.percent)+'%';$('ffTodayBar').parentElement.setAttribute('aria-valuenow',String(Math.floor(d.percent)));$('ffTodayBar').style.width=Math.min(100,d.percent)+'%';
 for(const node of document.querySelectorAll('[data-ff-clock]'))node.textContent=formatClock(f.active?f.remaining:duration*60);
 $('ffTargetLabel').textContent='Daily target · '+ffTimeLabel(target)+' · Edit';
}
function renderFocusFirstToday(now=new Date()){
 const f=focusView(),tasks=ffRelevantTasks(now),goals=growthView().goals.filter(g=>g.status==='active').sort((a,b)=>(a.deadline||'9999').localeCompare(b.deadline||'9999')).slice(0,2),d=ffDaily(),target=growthView().focusSettings?.dailyTargetMinutes??120;
 const activeInput=document.activeElement?.id==='ffQuickTitle',selection=activeInput?[document.activeElement.selectionStart,document.activeElement.selectionEnd]:null;
 if(activeInput)queueMicrotask(()=>{const input=$('ffQuickTitle');if(input){input.focus({preventScroll:true});input.setSelectionRange(...selection)}});
 const title=f.task?.title||f.goal?.title||(f.active?'Your focus session':'Start with one thing.');
 const action=f.active?(f.status==='elapsed'?btn('Log session','timerLog','','primary'):btn(f.status==='paused'?'Resume':'Pause','timer','','primary')):'<button class="primary" data-ff-start>Start Focus →</button>';
 return '<div class="ff-home-heading"><div><h1>Today</h1><p>'+fmt(now,{weekday:'long',day:'numeric',month:'long'})+'</p></div>'+btn('Add task','addTask','','plain')+'</div><div class="ff-today"><section class="ff-focus-hero" aria-labelledby="ffFocusTitle"><div><span class="eyebrow">'+(f.active?f.status==='running'?'In focus':f.status==='paused'?'Paused':'Timer finished':'Your attention, well spent')+'</span><h2 id="ffFocusTitle">'+esc(title)+'</h2><p>'+(f.active?'Your current session is provisional until you log it.':'Pick one thing. The rest can wait.')+'</p><div class="ff-mobile-clock" data-ff-clock role="timer" aria-live="off" aria-label="Session clock">'+formatClock(f.remaining)+'</div><div class="ff-hero-actions">'+action+(f.active?(f.status==='elapsed'?'':btn('Log session','timerLog','','plain'))+'<a href="#focus">Open focus ↗</a>':'<small>'+duration+' min · no setup required</small>')+'</div></div><div><div class="ff-home-clock" '+(f.active?'id="clock" role="timer" aria-label="'+(f.mode==='stopwatch'?'Time focused':'Time remaining')+'"':'')+' data-ff-clock>'+formatClock(f.remaining)+'</div><div class="ff-meter-label"><strong id="ffTodayTotal">'+ffTimeLabel(d.committedMinutes)+' saved'+(d.provisionalMinutes?' + '+ffTimeLabel(d.provisionalMinutes)+' current':'')+'</strong><span id="ffTodayPercent">'+Math.floor(d.percent)+'%</span></div><div class="ff-meter" role="progressbar" aria-label="Daily focus progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+Math.floor(d.percent)+'"><i id="ffTodayBar" style="width:'+d.percent+'%"></i></div><button id="ffTargetLabel" class="plain ff-target-button" data-ff-target>Daily target · '+ffTimeLabel(target)+' · Edit</button></div></section><section><div class="ff-section-head"><h2>Your next steps</h2><a href="#queue">All tasks ↗</a></div>'+(tasks.length?tasks.map(ffTask).join(''):'<p class="ff-empty">Nothing to untangle yet. Add one small next step.</p>')+'<form class="ff-task-quick" id="ffQuickForm"><input id="ffQuickTitle" name="title" aria-label="Quick task title" placeholder="What needs your attention?" maxlength="140" required value="'+esc(ffQuickTitle)+'"><button class="plain" aria-label="Add quick task">＋</button></form><p class="ff-note">Urgency follows the deadline. Priority is chosen by you.</p></section><section><div class="ff-section-head"><h2>A little direction</h2><a href="#goals">Goals ↗</a></div>'+(goals.length?goals.map(ffGoal).join(''):'<p class="ff-empty">Give your next steps a direction. A goal does not need a workspace.</p><a href="#goals">Create your first goal ↗</a>')+'</section><p id="ffTodayNotice" role="status">'+esc(ffTodayNotice)+'</p>'+(ffQuickRebind?'<button type="button" class="plain" data-ff-new-draft>Start a new task with this title</button>':'')+'<details class="ff-home-advanced"><summary>More for your day</summary>'+(f.active?btn('Reset','reset','','plain'):groveQuickTimer(f))+groveUpcoming(now)+'<p class="ff-note"><a href="#activity">Recorded activity and earlier study history ↗</a></p></details></div>';
}
renderToday=renderFocusFirstToday;
document.addEventListener('input',event=>{if(event.target.id==='ffQuickTitle'){ffQuickTitle=event.target.value;ffQuickId||=uid()}});
document.addEventListener('submit',async event=>{
 if(event.target.id!=='ffQuickForm')return;event.preventDefault();
 const owner=currentTimerKey();
 const button=event.submitter||event.target.querySelector('button');if(button.disabled||ffQuickSaving)return;button.disabled=true;ffQuickSaving=true;
 try{
  const submittedText=ffQuickTitle,title=submittedText.trim();if(!title)return;
  if(deleting||blocked||conflict)throw Error('Your workspace needs attention. Resolve it before adding a task.');
  const category={name:'General'};
  ffQuickId||=uid();
  const staged=state.queue.find(t=>t.id===ffQuickId);
  if(staged){if(!ffQuickStaged||!same(staged,ffQuickStaged)){ffQuickRebind=true;throw Error('This task changed in another tab. Your typed title is kept here; review the saved task before retrying.')}staged.title=title}
  else if(ffQuickStaged){ffQuickRebind=true;throw Error('This task was removed elsewhere. Your typed title is kept; review your workspace before retrying.');}
  else state.queue.push({id:ffQuickId,title,type:category.name,topic:'General',minutes:readLocal('prep-desk:focus-default',25),plannedDate:dateKey(new Date())});
  ffQuickStaged=structuredClone(state.queue.find(t=>t.id===ffQuickId));
  if(!save()||!await workspaceSettled())throw Error('This task is pending recovery. Keep your draft until storage is available.');
  if(currentTimerKey()!==owner||deleting||blocked||conflict)throw Error('Your workspace changed while saving. Your typed title is kept; review recovery before retrying.');
  if(ffQuickTitle===submittedText)ffQuickTitle='';
  ffQuickId='';ffQuickStaged=null;ffQuickRebind=false;ffTodayNotice=ffQuickTitle?'Task added. Your next draft is kept.':'Task added.';render();$('ffQuickTitle')?.focus();
 }catch(error){ffTodayNotice=error.message;const node=$('ffTodayNotice');if(node)node.textContent=error.message;if(ffQuickRebind)render()}
 finally{button.disabled=false;ffQuickSaving=false}
});
document.addEventListener('click',async event=>{
 if(event.target.closest('[data-ff-new-draft]')){if(deleting||blocked||conflict)return;ffQuickId=uid();ffQuickStaged=null;ffQuickRebind=false;ffTodayNotice='New task draft. Review the title and choose Add.';render();$('ffQuickTitle')?.focus();return}
 const complete=event.target.closest('[data-ff-complete]');
 if(complete){if(complete.disabled)return;complete.disabled=true;try{await focusFirstCompleteTask(complete.dataset.ffComplete)}finally{if(complete.isConnected)complete.disabled=false}return}
 if(event.target.closest('[data-ff-target]')){focusFirstEditTarget();return}
 if(event.target.closest('[data-ff-start]')){focusMode='countdown';await timerAction('timer');render()}
});
