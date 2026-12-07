const $ = id => document.getElementById(id);
const types = ['DSA','Backend','Projects','Interview'];
const key = 'prep-desk-v1';
const uid = () => crypto.randomUUID();
const state = workspaceModel(key,{stack:'', goal:5, logs:[], queue:[]});
const save = () => {
 if(workspaceEntries['prep-desk-growth-v3']||growth.focusSettings){
  const generated=growthDefaults({...workspaceEntries,[key]:state});for(const category of generated.categories)if(!growth.categories.some(row=>row.name===category.name))growth.categories.push(category);
  return workspaceWrite(key,state,{'prep-desk-growth-v3':structuredClone(growth)});
 }
 if([...state.queue,...state.logs].some(row=>!types.includes(row.type))){Object.assign(growth,growthDefaults({...workspaceEntries,[key]:state}));return workspaceWrite(key,state,{'prep-desk-growth-v3':structuredClone(growth)})}
 return workspaceWrite(key,state);
};
const esc = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dateKey = d => [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const shift = (d,n) => { const x = new Date(d); x.setDate(x.getDate()+n); return x; };
const fmt = (d,opts) => d.toLocaleDateString('en-IN',opts);
const btn = (label,act,id='',style='plain') => '<button class="'+style+'" data-act="'+act+'" data-id="'+esc(id)+'">'+label+'</button>';
const card = (title,body) => '<section class="card"><h2>'+title+'</h2>'+body+'</section>';
let period='today', duration=10, submitForm;
let timerKey, session=null, timerInterval=0;
let focusMode='countdown', focusTaskId='', focusGoalId='', focusImmersive=true, focusPresentation='solid';
const focusLimitMs=1440*60000;
function currentTimerKey(){
 return focusStorageKey(guestMode,scope,guestMode?guestEpoch:remote.generation);
}
function readFocus(){
 timerKey=currentTimerKey();
 const saved=readLocal(timerKey);
 const common=saved&&typeof saved.id==='string'&&Number.isInteger(saved.duration)&&saved.duration>=1&&saved.duration<=1440;
 const valid=common&&(saved.mode==='stopwatch'?
  Number.isFinite(saved.elapsedMs)&&saved.elapsedMs>=0&&saved.elapsedMs<=focusLimitMs&&Number.isFinite(saved.runningSince)&&saved.runningSince>=0:
  (saved.mode===undefined||saved.mode==='countdown')&&Number.isFinite(saved.remainingMs)&&saved.remainingMs>=0&&Number.isFinite(saved.deadline));
 session=valid?saved:null;
 clearInterval(timerInterval);
 timerInterval=session&&(session.mode==='stopwatch'?session.runningSince>0:session.deadline>Date.now())?setInterval(tick,1000):0;
}
function elapsedMs(){
 if(!session)return 0;
 if(session.mode==='stopwatch')return Math.max(0,Math.min(focusLimitMs,session.elapsedMs+(session.runningSince?Math.max(0,Date.now()-session.runningSince):0)));
 return session.duration*60000-remainingMs();
}
function remainingMs(){
 if(!session)return duration*60000;
 const left=session.deadline?session.deadline-Date.now():session.remainingMs;
 return Math.max(0,Math.min(session.duration*60000,left));
}
function focusView(){
 if(timerKey!==currentTimerKey())readFocus();
 const mode=session?(session.mode||'countdown'):focusMode;
 const left=remainingMs(),elapsed=elapsedMs();
 const ended=mode==='stopwatch'?elapsed>=focusLimitMs:left===0;
 const running=mode==='stopwatch'?session?.runningSince:session?.deadline;
 const status=!session?'idle':ended?'elapsed':running?'running':'paused';
 const progress=session?Math.max(0,Math.min(1,elapsed/(mode==='stopwatch'?focusLimitMs:session.duration*60000))):0;
 return {active:Boolean(session),status,mode,task:session?.task??null,goal:session?.goal??null,duration:session?.duration??duration,
  remaining:mode==='stopwatch'?Math.floor(elapsed/1000):Math.ceil(left/1000),elapsed:Math.floor(elapsed/1000),progress};
}
function storeFocus(next){
 const stored=next?writeLocal(timerKey,next):removeLocal(timerKey);
 if(!stored){
  setWorkspaceStatus('The timer could not be saved in this browser. Check available storage and try again.');
  return false;
 }
 readFocus();
 return true;
}
// Serialize timer transitions and log submission between tabs sharing this workspace.
async function withFocusLock(action){
 const keyAtClick=currentTimerKey();
 const run=async()=>{
  readFocus();
  if(timerKey!==keyAtClick||(guestMode&&readLocal(guestEpochKey,0)!==guestEpoch))return;
  return action();
 };
 return navigator.locks?navigator.locks.request(keyAtClick,run):run();
}
function formatClock(seconds){
 return [Math.floor(seconds/60),seconds%60].map(n=>String(n).padStart(2,'0')).join(':');
}
function tick(){
 const view=focusView();
 const ring=document.querySelector('[data-timer-progress]');if(ring)ring.style.strokeDashoffset=String(898.4955*(1-view.progress));
 const progress=document.querySelector('[data-focus-progress]');if(progress)progress.setAttribute('aria-valuenow',String(Math.round(view.progress*100)));
 const daily=focusDailyProgress(state.logs,session,dateKey(new Date()),Date.now(),growth.focusSettings?.dailyTargetMinutes||120);
 for(const [selector,value] of [['[data-daily-total]',Math.floor(daily.totalMinutes)+' / '+(growth.focusSettings?.dailyTargetMinutes||120)+' min'],['[data-daily-percent]',Math.floor(daily.percent)+'%'],['[data-daily-committed]',Math.floor(daily.committedMinutes)+' min logged'],['[data-daily-provisional]',Math.floor(daily.provisionalMinutes)+' min provisional']])for(const node of document.querySelectorAll(selector))node.textContent=value;
 const unallocated=document.querySelector('.focus-unallocated');if(unallocated){unallocated.hidden=!daily.unallocatedMinutes;unallocated.textContent=Math.floor(daily.unallocatedMinutes)+' min from an older timer has no recorded interval. It remains in your session and activity log.'}
 const dailyBar=document.querySelector('[data-daily-bar]');if(dailyBar)dailyBar.style.width=daily.percent+'%';
 const elapsed=document.querySelector('[data-focus-elapsed]');if(elapsed)elapsed.textContent=formatClock(view.elapsed)+' focused';

 for(const live of document.querySelectorAll('[data-live-clock]')){
  const value=formatClock(view.remaining);if(live.textContent!==value)live.textContent=value;
 }
 const clock=$('clock');
 if(clock){
  clock.setAttribute('aria-label',view.mode==='stopwatch'?'Time focused':'Time remaining');
  const time=formatClock(view.remaining);
  if(time!==clock.textContent)clock.textContent=time;
 }
 if(typeof focusFirstUpdateToday==='function')focusFirstUpdateToday();
 if(timerInterval&&view.status==='elapsed'){
  clearInterval(timerInterval);
  timerInterval=0;
  updateFocusUI();
 }
}
function updateFocusUI(){
 if(!$('view').querySelector('h1'))return;
 const page=location.hash.slice(1);
 if(!page||page==='dashboard'||page==='today'||page==='focus'){
  render();
  return;
 }
 updateShell();
 if(page==='queue'){
  const focused=focusView().task?.id;
  for(const button of $('view').querySelectorAll('[data-act=focus]')){
   button.textContent=button.dataset.id===focused?'View focus':'Focus';
  }
 }
}
function refreshStoredFocus(){
 readFocus();
 updateFocusUI();
}
window.addEventListener('storage',event=>{
 if(event.key===timerKey||event.key===null)refreshStoredFocus();
});
window.addEventListener('pageshow',event=>{if(event.persisted)refreshStoredFocus()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshStoredFocus()});
window.addEventListener('focus',refreshStoredFocus);
readFocus();
function taskRows(items, full=false) {
 const focused=focusView().task?.id;
 return items.map((t,i)=>'<div class="row"><button class="plain" data-act="done" data-id="'+esc(t.id)+'" aria-label="Complete '+esc(t.title)+'">âœ“</button><div class="grow"><b>'+esc(t.title)+'</b><small>'+esc(t.type+' Â· '+t.topic+' Â· '+t.minutes+' min')+'</small></div>'+btn(focused===t.id?'View focus':'Focus','focus',t.id)+(full?btn('Edit','editTask',t.id)+(i>0?'<button class="plain" data-act="up" data-id="'+esc(t.id)+'" aria-label="Move '+esc(t.title)+' up">â†‘</button>':'')+btn('Remove','removeTask',t.id):'')+'</div>').join('') || '<p>Your queue is clear.</p>';
}
function logRows(items,full=false) {
 return [...items].sort((a,b)=>b.date.localeCompare(a.date)).map(t=>'<div class="row"><div class="grow"><b>'+esc(t.title)+'</b><small>'+esc([t.type,t.topic,t.date,t.minutes?t.minutes+' min':''].filter(Boolean).join(' Â· '))+'</small>'+(t.notes?'<p>'+esc(t.notes)+'</p>':'')+'</div>'+(full?btn('Edit','editLog',t.id)+btn('Remove','removeLog',t.id):'')+'</div>').join('') || '<p>No activity logged for this period.</p>';
}
function render() {
 updateShell();
 const route=location.hash.slice(1).split('/')[0]||'dashboard';
 if(route!=='focus'&&document.fullscreenElement)document.exitFullscreen().catch(()=>{});
 if(route==='focus'&&$('view').dataset.page!=='focus')focusImmersive=true;
 const previousFocus=document.activeElement?.closest('#view')?{action:document.activeElement.dataset.act,id:document.activeElement.dataset.id}:null;
 document.querySelector('.growth-focus-backdrop')?.remove();
 $('view').dataset.page=route;
 const activeLayer=route==='focus'&&focusView().active&&focusImmersive;setFocusSurfaces(activeLayer);
 if(route==='profile' && location.hash!=='#profile/details'){renderDeskProfile();return}
 if(typeof renderFitness==='function'&&renderFitness(route))return;
 if(typeof renderGrowth==='function'&&renderGrowth()||renderWorkspaces()||renderExtras())return;
 const screens={queue:renderPlanner,focus:renderGroveFocus,activity:()=>renderGroveInsights('activity'),insights:renderGroveInsights,settings:renderGroveSettings};
 $('view').innerHTML=screens[route]?screens[route]():renderToday(new Date());
 const immersive=activeLayer;
 if(immersive&&focusPresentation==='overlay'){const backdrop=document.createElement('div');backdrop.className='growth-focus-backdrop';backdrop.setAttribute('aria-hidden','true');backdrop.inert=true;backdrop.innerHTML=renderToday(new Date()).replace(/ id=/g,' data-background-id=').replace(/ data-act=/g,' data-background-action=');document.body.append(backdrop);}
 tick();
 if(!document.querySelector('dialog[open]')){
  const replacement=previousFocus?.action&&Array.from($('view').querySelectorAll('[data-act]')).find(node=>node.dataset.act===previousFocus.action&&node.dataset.id===previousFocus.id);
  if(replacement)replacement.focus({preventScroll:true});
  else if(immersive)$('view').querySelector('[data-act=timer], [data-act=timerLog]')?.focus({preventScroll:true});
  else if(document.activeElement===document.body||document.activeElement?.inert){const heading=$('view').querySelector('h1');if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true})}}
 }
}
function setFocusSurfaces(active){
 document.body.classList.toggle('focus-session-active',active);
 document.body.classList.toggle('focus-presentation-solid',active&&focusPresentation==='solid');
 for(const surface of document.querySelectorAll('.sidebar,.topbar,.bottom-nav,.skip-link,#recovery,#deskOnboarding'))surface.inert=active;
}

function newSession(task=null,goal=null,minutes=task?.minutes??duration,mode=focusMode){
 focusBreakDeadline=0;clearInterval(focusBreakInterval);focusBreakInterval=0;
 return {id:uid(),timeZone:Intl.DateTimeFormat().resolvedOptions().timeZone,segments:[],segmentStartedAt:Date.now(),duration:minutes,task:task?{id:task.id,title:task.title,topic:task.topic,type:task.type}:null,
  ...(goal?{goalId:goal.id,goal:{id:goal.id,title:goal.title}}:{}),mode,
  ...(mode==='stopwatch'?{elapsedMs:0,runningSince:Date.now(),deadline:0,remainingMs:minutes*60000}:{deadline:Date.now()+minutes*60000,remainingMs:minutes*60000})};
}
async function timerAction(act,task,idleMode='countdown'){
 const expected=session;
 return await withFocusLock(()=>{
  if(expected?.id!==session?.id||expected?.deadline!==session?.deadline||expected?.runningSince!==session?.runningSince)return;
  if(act==='focus'){
   if(!task)return;
   if(!session||session.task?.id!==task.id){
    if(session&&!confirm('Switch tasks and discard the current timer? Log this session first to keep its time.'))return;
    if(!storeFocus(newSession(task,null,task.minutes,'countdown')))return;
   }
   location.hash='focus';
  }else if(act==='reset'){
   if(session&&elapsedMs()>=1000&&!confirm('Discard this session without logging it?'))return;
   if(session)duration=session.duration;
   storeFocus(null);
  }else if(!session){
   focusImmersive=true;
   const setup=location.hash==='#focus';
   storeFocus(newSession(setup?state.queue.find(row=>row.id===focusTaskId):null,setup?growthView().goals.find(goal=>goal.id===focusGoalId):null,duration,setup?focusMode:idleMode));
  }else{
   const running=session.mode==='stopwatch'?session.runningSince:session.deadline;
   if(!running&&Array.isArray(session.segments)&&session.segments.length>=256){
    const message='This session has reached its interval limit. Log this session first, then start another.';
    const notice=$('focusNotice');if(notice)notice.textContent=message;setWorkspaceStatus(message);return false;
   }
   if(session.mode==='stopwatch'){
    if(elapsedMs()<focusLimitMs)storeFocus({...focusTransitionEvidence(),elapsedMs:elapsedMs(),runningSince:session.runningSince?0:Date.now()});
    return;
   }
   const left=remainingMs();
   if(left)storeFocus({...focusTransitionEvidence(),remainingMs:left,deadline:session.deadline?0:Date.now()+left});
  }
 });
}
function focusTransitionEvidence(){
 const running=session.mode==='stopwatch'?session.runningSince:session.deadline;
 const next={...session,timeZone:session.timeZone||Intl.DateTimeFormat().resolvedOptions().timeZone,segments:focusSessionSegments(session)};
 if(running)delete next.segmentStartedAt;else if(next.segments.length<256)next.segmentStartedAt=Date.now();
 return next;
}
function openFocusLog(complete=false){
 if(!session)return;
 const view=focusView(), task=view.task;
 const elapsed=view.elapsed;
 openEditor('log',{type:task?.type??(workspaceEntries['prep-desk-growth-v3']?growth:growthDefaults(workspaceEntries)).categories[0]?.name??'General',topic:task?.topic||view.goal?.title?.slice(0,80)||'',title:task?.title||view.goal?.title||'',minutes:Math.floor(elapsed/60),
  ...(session.goalId?{goalId:session.goalId,goalTitle:session.goal?.title||''}:{})},
  {sessionId:session.id,sessionTransition:focusTransitionSnapshot(session),taskId:task?.id,elapsed,complete,focusEvidence:session.timeZone?{version:1,timeZone:session.timeZone,segments:focusSessionSegments(session)}:null});
}
async function completionId(taskId){
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('prep-desk:completed:'+taskId));
 return 'done-'+Array.from(new Uint8Array(bytes),byte=>byte.toString(16).padStart(2,'0')).join('');
}
function openEditor(mode,item={},options={}){
 $('fields').oninput=null;
 const editorScope=currentTimerKey();
 let expectedRecord=JSON.stringify(item);
 const associationSnapshot=()=>JSON.stringify(growthView().goals.flatMap(goal=>goal.taskRefs.filter(ref=>ref.id===item.id).map(ref=>({goalId:goal.id,ref}))).sort((a,b)=>a.goalId.localeCompare(b.goalId)));
 let expectedAssociations=associationSnapshot();
 const task=mode==='task';
 const editing=Boolean(item.id);
 const entryId=item.id||options.sessionId||(options.complete?completionId(options.taskId):uid());
 const boundTask=state.queue.find(t=>t.id===options.taskId);
 $('formTitle').textContent=task?(editing?'Edit task':'Create task'):options.complete?'Complete task':options.sessionId?'Log focus session':editing?'Edit activity':'Log activity';
 const activityFields='<label>Area<select name="type">'+[...new Set([...((workspaceEntries['prep-desk-growth-v3']?growth:growthDefaults(workspaceEntries)).categories.map(c=>c.name)),...(item.type?[item.type]:[])])].map(t=>'<option '+(t===item.type?'selected':'')+'>'+esc(t)+'</option>').join('')+'</select></label>'+
 '<label>Topic or project<input name="topic" required maxlength="80" placeholder="Reading, a project, interview practice" value="'+esc(item.topic)+'"></label>'+
 '<label>Title<input name="title" required maxlength="140" value="'+esc(item.title)+'"></label>'+
 (task?'<label>Focus duration (minutes)<input name="minutes" type="number" min="1" max="1440" required value="'+esc(item.minutes??readLocal('prep-desk:focus-default',10))+'"></label>'+
 '<div class="form-columns"><label>Plan date (optional)<input name="plannedDate" type="date" value="'+esc(item.plannedDate||'')+'"></label><label>Start time (optional)<input name="startTime" type="time" value="'+esc(item.startTime||'')+'"></label></div>'+
 '<label for="taskPriority">Priority</label><select id="taskPriority" name="priority">'+[['normal','Normal'],['high','High'],['low','Low']].map(([value,label])=>'<option value="'+value+'" '+(value===(item.priority||'normal')?'selected':'')+'>'+label+'</option>').join('')+'</select>':
 '<label>Date<input name="date" type="date" required max="'+dateKey(new Date())+'" value="'+esc(item.date||dateKey(new Date()))+'"></label>'+
 (options.sessionId?'<p>Elapsed when opened · '+formatClock(options.elapsed)+'</p>':'')+
 '<label>Minutes spent (optional)<input name="minutes" type="number" min="0" max="1440" value="'+esc(item.minutes??'')+'"></label><label>Notes (optional)<textarea name="notes" maxlength="1000">'+esc(item.notes)+'</textarea></label>'+
 (options.complete?'<p>Saving this activity completes the task and removes it from your queue.</p>':
  boundTask?'<label class="check"><input type="checkbox" id="finishTask" data-task="'+esc(boundTask.id)+'"> Also complete this task</label>':''));
 const categories=[...new Set(['General',...((workspaceEntries['prep-desk-growth-v3']?growth:growthDefaults(workspaceEntries)).categories.map(c=>c.name)),...(item.type?[item.type]:[])])];
 const taskFields='<label>Title<input name="title" required maxlength="140" autofocus placeholder="Task name" value="'+esc(item.title)+'"></label><details class="focus-task-details"><summary>Goal, dates & details</summary>'+
  (typeof growthTaskGoalOptions==='function'?'<label>Primary goal (optional)<select name="taskGoal">'+growthTaskGoalOptions(item.id)+'</select><small>Changing this replaces open goal associations.</small></label>':'')+
  '<div class="form-columns"><label>Deadline (optional)<input name="deadline" type="date" value="'+esc(item.deadline||'')+'"></label><label>Priority<select name="priority" aria-label="Priority">'+['normal','high','low'].map(value=>'<option value="'+value+'" '+(value===(item.priority||'normal')?'selected':'')+'>'+value[0].toUpperCase()+value.slice(1)+'</option>').join('')+'</select></label></div>'+
  '<label>Area<select name="type">'+categories.map(value=>'<option '+(value===(item.type||'General')?'selected':'')+'>'+esc(value)+'</option>').join('')+'</select></label><label>Topic or project<input name="topic" maxlength="80" value="'+esc(item.topic||'General')+'"></label><label>Focus duration (minutes)<input name="minutes" type="number" min="1" max="1440" required value="'+esc(item.minutes??readLocal('prep-desk:focus-default',10))+'"></label><div class="form-columns"><label>Plan date (optional)<input name="plannedDate" type="date" value="'+esc(item.plannedDate||'')+'"></label><label>Start time (optional)<input name="startTime" type="time" value="'+esc(item.startTime||'')+'"></label></div></details>';
 $('fields').innerHTML=task?taskFields:activityFields;
 if(task){
  const details=$('fields').querySelector('details');
  details.insertAdjacentHTML('beforeend',repeatFields(item)+'<small>Before enabling Repeat, save the task without a primary goal and finish any Focus session linked to it.</small>');
  const repeat=details.querySelector('[name=repeat]');
  repeat.onchange=()=>{$('repeatDays').hidden=repeat.value!=='Weekly'};
  if(item.repeat){
   $('formTitle').textContent='Edit repeating series';
   $('fields').insertAdjacentHTML('afterbegin','<p>Focus sessions cannot be linked to recurring occurrences. Use the checkmark in Today to complete one occurrence.</p>');
  }
  if(options.occurrence){
   const {original,day}=options.occurrence,occurrenceId=item.id+'_'+original;
   $('fields').insertAdjacentHTML('afterbegin','<fieldset><legend>Occurrence on '+esc(day)+'</legend><label>Move to date<input type="date" id="occurrenceDate" value="'+esc(day)+'"></label><button type="button" class="plain" id="moveOccurrence">Move this occurrence</button> <button type="button" class="plain" id="skipOccurrence">Skip this occurrence</button> '+(day<=dateKey(new Date())?'<button type="button" class="plain" id="completeOccurrence">Complete this occurrence</button>':'')+'</fieldset><p>Save applies the task details below to the series.</p>');
   const applyOccurrence=async change=>{
    if(currentTimerKey()!==editorScope||occurrenceById(occurrenceId)?.day!==day||blocked||conflict||deleting){$('editorNotice').textContent='This occurrence changed. Reopen it before editing.';return}
    if(!recordOccurrence(occurrenceId,change)||!await workspaceSettled()){$('editorNotice').textContent='Check workspace recovery before retrying.';return}
    $('dialog').close();render();
   };
   $('moveOccurrence').onclick=()=>{const date=$('occurrenceDate');if(!date.value){date.focus();return}
    const collision=repeatingTasksOn(date.value).some(other=>other.seriesId===item.id&&other.id!==occurrenceId);
    if(collision&&!confirm('Another occurrence of this series is scheduled for '+date.value+'. Keep both occurrences?'))return;
    void applyOccurrence({movedTo:date.value})};
   if($('completeOccurrence'))$('completeOccurrence').onclick=()=>void applyOccurrence({status:'completed'});
   $('skipOccurrence').onclick=()=>void applyOccurrence({status:'skipped'});
  }
 }
 const initialTaskGoal=$('fields').querySelector('[name=taskGoal]')?.value;
 $('fields').insertAdjacentHTML('beforeend','<p role="status" id="editorNotice"></p>');
 let saving=false;
 submitForm=async()=>{
  if(saving)return;
  if(currentTimerKey()!==editorScope||blocked||conflict||deleting){$('editorNotice').textContent='Your workspace changed. Reopen this editor before saving.';return}
  const entry=Object.fromEntries(new FormData($('form')));
  const taskGoal=entry.taskGoal;delete entry.taskGoal;
  if(!task&&item.focus)entry.focus=structuredClone(item.focus);
  if(options.focusEvidence)entry.focus=structuredClone(options.focusEvidence);
  if(!task&&item.goalId){entry.goalId=item.goalId;entry.goalTitle=item.goalTitle||''}
  entry.title=entry.title.trim(); entry.topic=entry.topic.trim()||(task?'General':'');
  if(!entry.title||!entry.topic){$('form').querySelector(!entry.title?'[name=title]':'[name=topic]').focus();return;}
  if(entry.title.length>140||entry.topic.length>80){$('editorNotice').textContent='Keep the title within 140 characters and the topic within 80 characters.';return;}
  entry.minutes=Number(entry.minutes);
  if(task){
   const weekdays=new FormData($('form')).getAll('weekday').map(Number);
   delete entry.weekday;
   if(entry.repeat==='Off')delete entry.repeat;
   if(entry.repeat&&!entry.plannedDate){$('editorNotice').textContent='Choose a plan date to start repeating.';return}
   if(entry.repeat==='Weekly'){
    if(!weekdays.length){$('editorNotice').textContent='Choose at least one weekday.';return}
    entry.weekdays=weekdays;
   }
   if(entry.repeat&&(initialTaskGoal||taskGoal)){$('editorNotice').textContent='Save this task without a primary goal before enabling Repeat.';return}
   if(entry.repeat&&editing&&focusView().task?.id===item.id){$('editorNotice').textContent='Finish the Focus session linked to this task before enabling Repeat.';return}
   if(entry.startTime&&!entry.plannedDate){$('editorNotice').textContent='Choose a plan date for this start time.';return}
   for(const field of ['plannedDate','startTime','deadline'])if(!entry[field])delete entry[field];
   if(entry.priority==='normal')delete entry.priority;
  }
  entry.id=await entryId;
  const complete=options.complete||$('finishTask')?.checked;
  const persist=async()=>{
   if(currentTimerKey()!==editorScope||blocked||conflict||deleting)return;
   if(options.sessionId&&session?.id===options.sessionId&&focusTransitionSnapshot(session)!==options.sessionTransition){$('editorNotice').textContent='This focus session changed in another tab. Close this dialog and reopen Log session to keep the latest time.';return}
   if(options.sessionId&&session?.id!==options.sessionId){
    $('editorNotice').textContent='This focus session ended in another tab. Close this dialog to see the current session.';
    return;
   }
   const list=item.repeat?(state.taskSeries||[]):task?state.queue:state.logs;
   const index=list.findIndex(row=>row.id===entry.id);
   if(editing&&index>=0&&JSON.stringify(list[index])!==expectedRecord){$('editorNotice').textContent='This record changed while you were editing it. Reopen it to review the latest version.';return}
   if(task&&taskGoal!==initialTaskGoal&&associationSnapshot()!==expectedAssociations){$('editorNotice').textContent='This taskâ€™s goal associations changed. Reopen it before choosing a different goal.';return}
   if(task&&taskGoal!==initialTaskGoal&&taskGoal&&!growthView().goals.some(goal=>goal.id===taskGoal)){$('editorNotice').textContent='This goal changed or was removed. Choose another goal before saving.';return}
   if(editing&&index<0){
    $('editorNotice').textContent='This record was removed while you were editing it.';
    return;
   }
   if(options.complete&&!options.sessionId&&!state.queue.some(row=>row.id===options.taskId)){
    $('editorNotice').textContent='This task has already left your queue.';
    return;
   }
   if(task&&(item.repeat||entry.repeat)){
    if(index>=0)list.splice(index,1);
    if(entry.repeat)(state.taskSeries??=[]).push(entry);
    else state.taskExceptions=(state.taskExceptions||[]).filter(row=>row.seriesId!==entry.id);
    if(!save()||!await workspaceSettled()){$('editorNotice').textContent='Review workspace recovery before continuing.';return}
    $('dialog').close();render();return;
   }
   if(index<0)list.push(entry);else list[index]={...list[index],...entry};
   if(task){for(const field of ['plannedDate','startTime','deadline','priority'])if(!entry[field])delete list[index<0?list.length-1:index][field];if(taskGoal!==undefined&&taskGoal!==initialTaskGoal&&typeof growthApplyTaskGoal==='function')growthApplyTaskGoal(entry.id,taskGoal)}
   if(complete){state.queue=state.queue.filter(row=>row.id!==options.taskId);if(typeof growth!=='undefined')for(const goal of growth.goals)for(const ref of goal.taskRefs)if(ref.id===options.taskId){ref.status='completed';ref.title=boundTask?.title||item.title;}}
   if(editing)expectedRecord=JSON.stringify(list[index]);
   expectedAssociations=associationSnapshot();
   if(!save()||!await workspaceSettled()){
    if(draft&&same(draft.entries[key],state)&&!blocked){
     // The submitted values are available in recovery, even when disk storage is full.
     $('dialog').close();
     render();
     $('recovery').focus();
    }else{
     $('editorNotice').textContent='This edit could not be saved. Keep this dialog open to preserve your input.';
    }
    return;
   }
   if(options.sessionId)storeFocus(null);
   $('dialog').close();render();
  };
  saving=true;
  try{
   if(options.sessionId)await withFocusLock(persist);else await persist();
  }finally{saving=false}
 };
 openEntrySheet();
}
$('form').onsubmit=e=>{e.preventDefault();submitForm()};
$('cancel').onclick=()=>$('dialog').close();
$('log').onclick=()=>openEditor('log');
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-act]');if(!b)return;
 const {act,id}=b.dataset;
 const task=state.queue.find(t=>t.id===id);
 const log=state.logs.find(t=>t.id===id);
 switch(act){
 case 'focusMode':
  if(focusView().active||!['countdown','stopwatch'].includes(id))return;
  focusMode=id;break;
 case 'focusPresentation':
  focusPresentation=focusPresentation==='solid'?'overlay':'solid';render();document.querySelector('[data-act=focusPresentation]')?.focus();return;
 case 'focusTarget':return focusFirstEditTarget();
 case 'focusBreak':return focusFirstStartBreak();
 case 'focusBreakEnd':focusBreakDeadline=0;render();return;
 case 'focusImmersion':
  focusImmersive=!focusImmersive;render();document.querySelector('[data-act=focusImmersion]')?.focus({preventScroll:true});return;
 case 'focusFullscreen':
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
  catch{const notice=$('focusNotice');if(notice)notice.textContent='Fullscreen is unavailable here. Immersive focus is still available.'}
  return;
 case 'extra': return extraAction(id);
 case 'period': period=id;break;
 case 'addTask': return openEditor('task',['','dashboard','today'].includes(location.hash.slice(1))?{plannedDate:selectedPlanDate()}:{});
 case 'editTask': {
  const occurrence=occurrenceById(id);
  const series=occurrence?.series||(state.taskSeries||[]).find(row=>row.id===id);
  if(series){openEditor('task',series,{occurrence});return}
 } if(task)openEditor('task',task);return;
 case 'editLog': if(log)openEditor('log',log);return;
 case 'done':
  if(!task)return;
  if(focusView().task?.id===id)return openFocusLog(true);
  return focusFirstCompleteTask(id);
 case 'removeTask':
  if(confirm('Remove this task?')){
   state.queue=state.queue.filter(t=>t.id!==id);
  }
  break;
 case 'removeLog': if(confirm('Remove this activity?'))state.logs=state.logs.filter(t=>t.id!==id);break;
 case 'up': {const i=state.queue.indexOf(task);if(i>0)[state.queue[i-1],state.queue[i]]=[state.queue[i],state.queue[i-1]];break;}
 case 'focus': case 'timer': case 'reset': if(await timerAction(act,task)===false)return;break;
 case 'durationCustom': case 'duration': {
  if(focusView().active)return;
  if(act==='durationCustom'&&!$('focusMinutes').reportValidity())return;
  const minutes=Number(act==='duration'?id:$('focusMinutes').value);
  if(Number.isInteger(minutes)&&minutes>=1&&minutes<=1440)duration=minutes;
  break;
 }
 case 'timerLog': return openFocusLog();
 case 'settings': {
  const stack=$('stack').value.trim(),goal=Number($('goal').value);
  if(!Number.isInteger(goal)||goal<1||goal>7){$('notice').textContent='Enter a goal from 1 to 7.';return;}
  state.stack=stack;state.goal=goal;$('notice').textContent=save()?(guestMode?'Saved.':'Updated. Check sync status above.'):'Changes are not synced.';return;
 }
 default:return;
 }
 if(['removeTask','removeLog','up'].includes(act))save();
 render();
 if(e.detail===0){
  const replacement=Array.from(document.querySelectorAll('#view [data-act]'))
   .find(button=>button.dataset.act===act&&button.dataset.id===id);
  const fallback=document.querySelector('#view h1');
  if(fallback)fallback.tabIndex=-1;
  (replacement??fallback)?.focus();
 }
});
function updateShell(){
 const route=location.hash.slice(1).split('/')[0];
 const page=route==='today'||!route?'dashboard':route;
 $('date').hidden=true;
 const focusReturn=document.querySelector('[data-focus-return]');
 const currentFocus=focusView();
 focusReturn.hidden=page==='focus'||!currentFocus.active;
 focusReturn.textContent=currentFocus.status==='paused'?'Paused session':currentFocus.status==='elapsed'?'Log your session':'In focus';
 document.querySelectorAll('nav a').forEach(a=>{
  const current=a.hash==='#'+page||(page==='insights'&&a.hash==='#activity');
  a.classList.toggle('active',current);
  if(current)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
 });
 $('openMore')?.classList.toggle('active',['activity','insights','focus','diet','profile','settings'].includes(page));
 const name=extras.name||(guestMode?'Guest workspace':'My profile');
 $('displayName').textContent=name;
 $('initials').textContent=extras.name?name.trim().split(/\s+/).slice(0,2).map(w=>Array.from(w)[0]).join('').toUpperCase():'P';
 if(typeof renderGrowthNav==='function')renderGrowthNav();
 if(typeof refreshGroveShell==='function')refreshGroveShell();
}
let renderedDay=dateKey(new Date());
function refreshDay(){
 const now=dateKey(new Date());
 if(now!==renderedDay&&!$('dialog').open){renderedDay=now;render()}
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshDay()});
setInterval(refreshDay,30000);
window.addEventListener('hashchange',render);
applyTheme();

document.addEventListener('change',event=>{
 if(focusView().active)return;
 if(event.target.id==='focusTask'){
  focusTaskId=event.target.value;const task=state.queue.find(row=>row.id===focusTaskId);if(task)duration=task.minutes;render();$('focusTask')?.focus();
 }else if(event.target.id==='focusGoal')focusGoalId=event.target.value;
});
document.addEventListener('keydown',event=>{
 if(location.hash!=='#focus'||document.querySelector('dialog[open]'))return;
 if(event.key==='Escape'){event.preventDefault();if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});location.hash='dashboard';return}
 if(event.key==='Tab'&&document.body.classList.contains('focus-session-active')){
  const room=document.querySelector('.grove-focus-page');
  const nodes=Array.from(room.querySelectorAll('button:not([disabled]),a[href],input,select,summary,[tabindex="0"]')).filter(node=>node.getClientRects().length);
  const first=nodes[0],last=nodes.at(-1);
  if(event.shiftKey&&(document.activeElement===first||!room.contains(document.activeElement))){event.preventDefault();last?.focus()}
  else if(!event.shiftKey&&(document.activeElement===last||!room.contains(document.activeElement))){event.preventDefault();first?.focus()}
 }
});
document.addEventListener('fullscreenchange',()=>{const control=document.querySelector('[data-act=focusFullscreen]');if(control)control.textContent=document.fullscreenElement?'Exit fullscreen':'Fullscreen'});

async function focusFirstCompleteTask(taskId,beforeComplete){
 if(blocked||conflict||deleting){setWorkspaceStatus('Your workspace changed. Reconnect before completing this task.');return false}
 if(focusView().task?.id===taskId){openFocusLog(true);return false}
 return withFocusLock(async()=>{
  if(blocked||conflict||deleting)return false;
  if(focusView().task?.id===taskId){openFocusLog(true);return false}
  const task=state.queue.find(row=>row.id===taskId);if(!task)return false;
  const expectedTask=JSON.stringify(task),completionScope=currentTimerKey(),id=await completionId(taskId);
  if(currentTimerKey()!==completionScope||blocked||conflict||deleting||JSON.stringify(state.queue.find(row=>row.id===taskId))!==expectedTask){setWorkspaceStatus('This task or workspace changed. Review it before completing.');return false}
  if(focusView().task?.id===taskId){openFocusLog(true);return false}
  beforeComplete?.(task,id);
  if(!state.logs.some(row=>row.id===id))state.logs.push({id,type:task.type,topic:task.topic,title:task.title,date:dateKey(new Date()),minutes:0});
  state.queue=state.queue.filter(row=>row.id!==taskId);
  for(const goal of growth.goals)for(const ref of goal.taskRefs)if(ref.id===taskId){ref.status='completed';ref.title=task.title}
  const staged=save(),settled=staged&&await workspaceSettled();render();
  if(!settled||blocked||conflict||deleting||currentTimerKey()!==completionScope){setWorkspaceStatus('Task completion is pending. Check workspace sync and recovery.');return false}return true;
 });
}

function focusFirstEditTarget(){
 if(document.querySelector('dialog[open]'))return;
 const owner=currentTimerKey();let expected=JSON.stringify(growth.focusSettings);let savingTarget=false;
 $('formTitle').textContent='Your daily focus target';
 $('fields').innerHTML='<label>Minutes per day<input name="dailyTargetMinutes" type="number" min="1" max="1440" required value="'+(growth.focusSettings?.dailyTargetMinutes||120)+'"></label><label>Voluntary break (minutes)<input name="breakMinutes" type="number" min="0" max="60" required value="'+(growth.focusSettings?.breakMinutes??5)+'"></label><p>Break time never counts as Focus. Zero turns off the break suggestion.</p><p id="editorNotice" role="status"></p>';
 submitForm=async()=>{
  if(savingTarget)return;
  if(owner!==currentTimerKey()||blocked||conflict||deleting||JSON.stringify(growth.focusSettings)!==expected){$('editorNotice').textContent='Your workspace or focus settings changed. Reopen this editor before saving.';return}
  const values=Object.fromEntries(new FormData($('form'))),dailyTargetMinutes=Number(values.dailyTargetMinutes),breakMinutes=Number(values.breakMinutes);
  if(!Number.isInteger(dailyTargetMinutes)||dailyTargetMinutes<1||dailyTargetMinutes>1440||!Number.isInteger(breakMinutes)||breakMinutes<0||breakMinutes>60)return;
  savingTarget=true;try{growth.focusSettings={dailyTargetMinutes,breakMinutes};expected=JSON.stringify(growth.focusSettings);if(!save()||!await workspaceSettled()||owner!==currentTimerKey()||blocked||conflict||deleting){$('editorNotice').textContent='Changes are pending. Check workspace sync and recovery.';return}$('dialog').close();render()}finally{savingTarget=false}
 };
 openEntrySheet();
}

let focusBreakDeadline=0,focusBreakInterval=0;
function focusFirstStartBreak(){
 const minutes=growth.focusSettings?.breakMinutes??5;if(session||minutes===0)return;
 focusBreakDeadline=Date.now()+minutes*60000;clearInterval(focusBreakInterval);focusBreakInterval=setInterval(()=>{const node=document.querySelector('[data-break-clock]');if(node)node.textContent=formatClock(Math.max(0,Math.ceil((focusBreakDeadline-Date.now())/1000)));if(!focusBreakDeadline||Date.now()>=focusBreakDeadline){focusBreakDeadline=0;clearInterval(focusBreakInterval);render()}},1000);render();
}


function openEntrySheet(){
 const title=$('formTitle').textContent;
 $('form').querySelector('.actions button:last-child').textContent=['Create task','Log activity','Log food'].includes(title)?title:'Save';
 $('dialog').showModal();
}