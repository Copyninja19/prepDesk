// Focus-first Today projects canonical records; no demonstration records are seeded.
let ffQuickTitle='',ffQuickId='',ffTodayNotice='',ffQuickStaged=null,ffQuickSaving=false,ffQuickRebind=false;
function ffDaily(){const settings=growthView().focusSettings??{dailyTargetMinutes:120,breakMinutes:5};return focusDailyProgress(state.logs,session,dateKey(new Date()),Date.now(),settings.dailyTargetMinutes)}
function ffTimeLabel(minutes){const n=Math.floor(minutes);return n>=60?Math.floor(n/60)+'h'+(n%60?' '+(n%60)+'m':''):n+' min'}
function ffUrgency(task,now=new Date()){
 if(!task.deadline)return '';const today=dateKey(now),day=new Date(task.deadline+'T12:00:00'),label=fmt(day,{day:'numeric',month:'short'});
 return task.deadline<today?'<span class="ff-urgency-overdue">Overdue · '+label+'</span>':task.deadline<=dateKey(shift(now,1))?'<span class="ff-urgency-soon">Due '+(task.deadline===today?'today':'tomorrow')+'</span>':'Due '+esc(label);
}
function ffRelevantTasks(now=new Date()){const today=dateKey(now);return state.queue.filter(t=>!t.plannedDate||t.plannedDate<=today||t.deadline&&t.deadline<=today).sort((a,b)=>(a.deadline||'9999').localeCompare(b.deadline||'9999')||Number(b.priority==='high')-Number(a.priority==='high')).slice(0,4)}
function ffTask(task) {
 const goal = growthView().goals.find(goal => goal.taskRefs.some(ref => ref.id === task.id));
 const metadata = [ffUrgency(task), task.priority === 'high' ? 'High priority' : ''].filter(Boolean).join(' · ');
 return `<div class="ff-task">
   <button class="task-check plain" data-ff-complete="${esc(task.id)}" aria-label="Complete ${esc(task.title)}">${groveIcon('check')}</button>
   <div class="ff-task-copy">
     <div class="ff-task-name">
       <button class="ff-task-title" data-act="editTask" data-id="${esc(task.id)}">${esc(task.title)}</button>
       <button class="plain ff-task-focus" data-act="focus" data-id="${esc(task.id)}" aria-label="Focus on ${esc(task.title)}">${groveIcon('focus')}</button>
     </div>
     <div class="ff-task-meta">${metadata ? `<span>${metadata}</span>` : ''}${goal ? `<a href="#goals/${encodeURIComponent(goal.id)}">${groveIcon('goalLink')}${esc(goal.title)}</a>` : ''}</div>
   </div>
 </div>`;
}
function ffGoal(goal) {
 const progress = growthProgress(goal);
 const percent = Math.round(progress.percent);
 const nextMilestone = goal.milestones?.find(milestone => goal.taskRefs.some(ref => ref.milestoneId === milestone.id && ref.status === 'open'));
 const context = goal.deadline ? 'Due ' + fmt(new Date(goal.deadline+'T12:00:00'), {day:'numeric',month:'short'}) : nextMilestone?.title;
 return `<article class="ff-goal">
   <a href="#goals/${encodeURIComponent(goal.id)}">${esc(goal.title)}</a>
   <div class="ff-goal-reading"><span>${esc(progress.label)}</span><strong>${percent}%</strong></div>
   <div class="ff-meter" role="progressbar" aria-label="${esc(goal.title)} progress" aria-valuenow="${percent}"><i style="width:${percent}%"></i></div>
   ${context ? `<p>${esc(context)}</p>` : ''}
 </article>`;
}
function todayFocusReading(d) {
 return ffTimeLabel(d.committedMinutes) + ' focused' + (d.provisionalMinutes > 0 ? ' · ' + ffTimeLabel(d.provisionalMinutes) + ' unlogged' : '');
}
function todayClock(f) {
 return formatClock(f.active ? f.remaining : f.mode === 'stopwatch' ? 0 : duration * 60);
}
function focusFirstUpdateToday(){
 if($('deskClock')){updateDeskClock();return}
 if(!$('ffTodayTotal'))return;
 const d=ffDaily(),f=focusView(),target=growthView().focusSettings?.dailyTargetMinutes??120;
 $('ffTodayTotal').textContent=todayFocusReading(d);
 const percent=Math.min(100,Math.floor(d.percent));
 $('ffTodayPercent').textContent=percent+'%';
 $('ffTodayBar').parentElement.setAttribute('aria-valuenow',String(percent));
 $('ffTodayBar').style.width=percent+'%';
 for(const node of document.querySelectorAll('[data-ff-clock]')) node.textContent=todayClock(f);
 $('ffTargetLabel').textContent='Goal: '+ffTimeLabel(target);
}
function renderFocusFirstToday(now=new Date()) {
 const focus = focusView();
 const tasks = ffRelevantTasks(now);
 const goals = growthView().goals.filter(goal => goal.status === 'active')
   .sort((a,b) => (a.deadline || '9999').localeCompare(b.deadline || '9999')).slice(0,2);
 const daily = ffDaily();
 const target = growthView().focusSettings?.dailyTargetMinutes ?? 120;
 const percent = Math.min(100, Math.floor(daily.percent));
 const activeInput = document.activeElement;
 if (activeInput?.id === 'ffQuickTitle') {
   const selection = [activeInput.selectionStart, activeInput.selectionEnd];
   queueMicrotask(() => {
     $('ffQuickTitle')?.focus({preventScroll:true});
     $('ffQuickTitle')?.setSelectionRange(...selection);
   });
 }
 const status = {running:'In focus',paused:'Paused',elapsed:'Finished'};
 const primary = focus.active
   ? btn(focus.status === 'elapsed' ? 'Log session' : focus.status === 'paused' ? 'Resume' : 'Pause', focus.status === 'elapsed' ? 'timerLog' : 'timer', '', 'primary')
   : '<button type="button" class="primary pd-btn pd-btn--primary pd-btn--lg" data-ff-start>'+groveIcon('play')+'Start Focus</button>';
 const durations = [...new Set([5,10,15,25,45,60,duration])].sort((a,b)=>a-b);
 return `<div class="ff-home-heading"><div><h1>Today</h1><p>${fmt(now,{weekday:'long',day:'numeric',month:'long'})}</p></div></div>
 <div class="ff-today">
   <section class="transport" data-state="${focus.active ? focus.status : 'ready'}" aria-label="Focus session">
     <div class="transport-work">
       <div class="transport-state">${groveIcon(focus.status==='paused'?'pause':'clock')}<span>${focus.active ? status[focus.status] : 'Focus'}</span></div>
       ${focus.active ? `<h2>${esc(focus.task?.title || focus.goal?.title || 'Focus session')}</h2><div class="digits" data-ff-clock role="timer" aria-label="Session clock">${todayClock(focus)}</div>` : `<div class="ff-mode-settings">
         <select id="ffMode" aria-label="Timer mode"><option value="countdown"${focus.mode==='countdown'?' selected':''}>Countdown</option><option value="stopwatch"${focus.mode==='stopwatch'?' selected':''}>Stopwatch</option></select>
         ${focus.mode==='countdown' ? `<select id="ffDuration" aria-label="Session duration">${durations.map(n=>`<option value="${n}"${n===duration?' selected':''}>${n} min</option>`).join('')}</select>` : ''}
       </div>`}
       <div class="transport-actions">${primary}${focus.active ? (focus.status==='elapsed'?'':btn('Log session','timerLog','','plain'))+'<a href="#focus">Session view</a>' : ''}</div>
     </div>
     <div class="daily-reading">
       <button id="ffTargetLabel" data-ff-target class="plain" aria-label="Edit daily Focus goal">Goal: ${ffTimeLabel(target)}</button>
       <strong id="ffTodayTotal">${todayFocusReading(daily)}</strong>
       <div class="ff-meter" role="progressbar" aria-label="Daily focus progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}"><i id="ffTodayBar" style="width:${percent}%"></i></div><span id="ffTodayPercent">${percent}%</span>
     </div>
   </section>
   <section class="today-tasks" aria-labelledby="todayTasksTitle">
     <div class="ff-section-head"><h2 id="todayTasksTitle">Tasks</h2><a href="#queue">View all</a></div>
     <form class="ff-task-quick" id="ffQuickForm"><input id="ffQuickTitle" name="title" aria-label="Quick task title" placeholder="Add a task…" maxlength="140" required value="${esc(ffQuickTitle)}"><button class="plain" aria-label="Add quick task">${groveIcon('plus')}<span>Add</span></button></form>
     <p id="ffTodayNotice" role="status">${esc(ffTodayNotice)}</p>
     ${ffQuickRebind?'<button type="button" class="plain" data-ff-new-draft>Start a new task with this title</button>':''}
     <div class="today-task-list">${tasks.length ? tasks.map(ffTask).join('') : '<p class="ff-empty">No tasks planned for today.</p>'}</div>
   <details class="ff-home-advanced"><summary>Schedule</summary>${focus.active ? btn('Reset','reset','','plain') : '<a href="#focus">Custom timer setup</a>'}${groveUpcoming(now)}<p class="ff-note"><a href="#activity">Activity history</a></p></details>
   </section>
   <section class="today-goals" aria-labelledby="todayGoalsTitle"><div class="ff-section-head"><h2 id="todayGoalsTitle">Goals</h2><a href="#goals">View all</a></div>${goals.length ? goals.map(ffGoal).join('') : '<p class="ff-empty">No active goals.</p><a href="#goals">Create goal</a>'}</section>
 </div>`;
}
document.addEventListener('change', event => {
 const select = event.target;
 if (select.id !== 'ffMode' && select.id !== 'ffDuration') return;
 if (focusView().active) return;
 if (select.id === 'ffMode') focusMode = select.value;
 else duration = Number(select.value);
 render();
 $(select.id)?.focus({preventScroll:true});
});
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
 if(event.target.closest('[data-undo-today]')){await withFocusLock(undoTodayCompletion);return}
 const complete=event.target.closest('[data-ff-complete]');
 if(complete){if(complete.disabled)return;complete.disabled=true;try{await completeTodayTask(complete.dataset.ffComplete)}finally{if(complete.isConnected)complete.disabled=false}return}
 if(event.target.closest('[data-ff-target]')){focusFirstEditTarget();return}
 if(event.target.closest('[data-ff-start]')){await timerAction('timer',null,focusMode);render()}
});

let todayUndo=null;
function todayFeedback(){
 if(todayUndo?.owner===currentTimerKey()&&ffTodayNotice==='Task completed'){
  return 'Task completed · <button type="button" class="desk-subtle" data-undo-today>Undo</button>';
 }
 return esc(ffTodayNotice);
}
async function completeTodayTask(id){
 const owner=currentTimerKey(),occurrence=occurrenceById(id);
 let undo;
 if(occurrence){
  const previous=state.taskExceptions?.find(row=>row.id===id);
  if(!recordOccurrence(id,{status:'completed'}))return;
  undo={id,previous,seriesId:occurrence.series.id,original:occurrence.original,logId:'done-'+id};
  if(!await workspaceSettled())return;
 }else{
  const completed=await focusFirstCompleteTask(id,(task,logId)=>{
   undo={id,task:structuredClone(task),index:state.queue.indexOf(task),logId,hadLog:state.logs.some(log=>log.id===logId),
    refs:growth.goals.flatMap(goal=>goal.taskRefs.filter(ref=>ref.id===id).map(ref=>({goalId:goal.id,before:structuredClone(ref)})))};
  });
  if(!completed)return;
 }
 const log=state.logs.find(row=>row.id===undo.logId);
 if(!log||owner!==currentTimerKey()||blocked||conflict||deleting)return;
 todayUndo={...undo,owner,log:structuredClone(log)};
 ffTodayNotice='Task completed';render();
}
async function undoTodayCompletion(){
 const undo=todayUndo;
 if(!undo||undo.owner!==currentTimerKey()||blocked||conflict||deleting)return;
 todayUndo=null;
 const stale=()=>{ffTodayNotice='This task changed. Undo is no longer available.';render()};
 if(!same(state.logs.find(row=>row.id===undo.logId),undo.log))return stale();
 if(undo.task){
  if(state.queue.some(row=>row.id===undo.id))return stale();
  const refs=undo.refs.map(({goalId})=>growth.goals.find(g=>g.id===goalId)?.taskRefs.find(r=>r.id===undo.id));
  if(refs.some((ref,i)=>!same(ref,{...undo.refs[i].before,status:'completed',title:undo.task.title})))return stale();
  refs.forEach((ref,i)=>Object.assign(ref,undo.refs[i].before));
  state.queue.splice(undo.index,0,undo.task);
 }else{
  const index=state.taskExceptions?.findIndex(row=>row.id===undo.id)??-1;
  const series=state.taskSeries?.find(s=>s.id===undo.seriesId);
  if(!series||!scheduledOn(series,undo.original)||index<0||state.taskExceptions[index].status!=='completed')return stale();
  if(undo.previous)state.taskExceptions[index]=undo.previous;
  else state.taskExceptions.splice(index,1);
 }
 if(!undo.hadLog)state.logs=state.logs.filter(row=>row.id!==undo.logId);
 const saved=save()&&await workspaceSettled();
 ffTodayNotice=saved&&!conflict?'Completion undone.':'Check workspace recovery before continuing.';render();
}
