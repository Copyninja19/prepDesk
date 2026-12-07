// The ring is an instrument scale. Countdown arcs show minutes remaining on a
// sixty-minute face. Fitness uses the same scale for the scheduled duration.
function deskDial(label, center, control, caption, minutes) {
 return `<div class="desk-instrument"><div class="desk-face">
 <canvas width="840" height="840" data-dial-minutes="${Number(minutes)||0}" aria-hidden="true"></canvas>
 <div class="desk-face-copy">${center}</div>
 <button class="desk-play" aria-label="${esc(label)}" ${control}><span>${groveIcon(label==='Pause focus'?'pause':label==='Finish workout'||label==='Log session'?'check':'play')}</span><b>${esc(label)}</b></button>
 </div><div class="desk-caption">${caption}</div></div>`;
}
function paintDeskDial(canvas, minutes) {
 if(!canvas)return;
 const css=getComputedStyle(canvas),theme=document.documentElement.dataset.theme;
 const stamp=theme+'-'+minutes;
 if(canvas.dataset.paint===stamp)return;
 canvas.dataset.paint=stamp;
 const ctx=canvas.getContext('2d'),size=canvas.width,mid=size/2,r=mid-7;
 const arc=(radius,end,color,width)=>{
  ctx.beginPath();ctx.arc(mid,mid,radius,-Math.PI/2,end);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
 };
 ctx.clearRect(0,0,size,size);
 arc(r,Math.PI*1.5,css.getPropertyValue('--dial-rim'),2);
 ctx.strokeStyle=css.color;ctx.lineWidth=2;ctx.beginPath();
 for(let i=0;i<28;i++){
  const angle=i*Math.PI/14;
  ctx.moveTo(mid+Math.sin(angle)*(r-26),mid-Math.cos(angle)*(r-26));
  ctx.lineTo(mid+Math.sin(angle)*(r-44),mid-Math.cos(angle)*(r-44));
 }
 ctx.stroke();
 if(minutes>0){
  const end=(Math.min(minutes/60,1)*2-.5)*Math.PI,color=css.getPropertyValue('--desk-accent');
  ctx.lineCap='round';arc(r,end,color,9);
  ctx.beginPath();ctx.arc(mid+Math.cos(end)*r,mid+Math.sin(end)*r,10,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
 }
}
function paintDeskFaces(){for(const el of document.querySelectorAll('canvas[data-dial-minutes]'))paintDeskDial(el,Number(el.dataset.dialMinutes))}
new MutationObserver(paintDeskFaces).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
function updateDeskClock(){
 const node=$('deskClock');if(!node)return;
 const f=focusView(),reading=todayClock(f);
 if(node.textContent!==reading)node.textContent=reading;
 const canvas=node.closest('.desk-face').querySelector('canvas');
 canvas.dataset.dialMinutes=String(f.active?f.remaining/60:f.mode==='stopwatch'?0:duration);
 paintDeskDial(canvas,Number(canvas.dataset.dialMinutes));
 const daily=ffDaily(),target=growthView().focusSettings?.dailyTargetMinutes??120;
 $('deskDaily').textContent=ffTimeLabel(daily.totalMinutes)+' of '+ffTimeLabel(target)+' today';
}
function deskPlus(label,attrs){
 return `<button type="button" class="desk-add${label==='Create task'?' pd-btn pd-btn--secondary':''}" ${attrs}><i>${groveIcon('plus')}</i>${esc(label)}</button>`;
}
let deskQuickOpen=false;
function renderDeskToday(now=new Date()){
 const focus=focusView(),tasks=[...ffRelevantTasks(now),...repeatingTasksOn(dateKey(now))],day=dateKey(now);
 const done=state.logs.filter(l=>l.date===day&&l.id.startsWith('done-')).slice(-2);
 const label={idle:'Start focus',running:'Pause focus',paused:'Resume focus',elapsed:'Log session'}[focus.status];
 const action=focus.active?'data-act="'+(focus.status==='elapsed'?'timerLog':'timer')+'"':'data-ff-start';
 const clock=`<span>${esc(focus.task?.title||focus.goal?.title||'Focus session')}</span><strong role="timer" id="deskClock">${todayClock(focus)}</strong><small>${focus.status==='paused'?'Paused':focus.status==='elapsed'?'Finished':focus.mode==='stopwatch'?'stopwatch':'minutes'}</small>`;
 return `<div class="desk-home"><section class="desk-plan"><p class="desk-date">${fmt(now,{weekday:'long',day:'numeric',month:'long'})}</p><h1>Today</h1>
 <div class="desk-plan-heading"><h2>Today’s plan</h2><a class="text-link" href="#queue" data-plan-mode="week" data-plan-action="today">Open week plan</a></div>
 <div class="desk-task-list">${tasks.map(t=>`<div class="desk-task"><button class="desk-check" data-ff-complete="${esc(t.id)}" aria-label="Complete ${esc(t.title)}"><i></i></button><button class="desk-task-name" data-act="editTask" data-id="${esc(t.id)}">${esc(t.title)}${t.original&&t.original!==t.plannedDate?' · '+movedOccurrenceLabel(t):''}</button></div>`).join('')}
 ${done.map(t=>`<div class="desk-task done"><span class="desk-check" aria-label="Completed"><i>${groveIcon('check')}</i></span><span>${esc(t.title)}</span></div>`).join('')}
 ${tasks.length||done.length?'':'<p class="desk-empty">Your plan is clear.</p>'}</div>
 ${deskPlus('Create task','data-desk-create aria-expanded="'+deskQuickOpen+'"')}
 ${deskQuickOpen?`<form id="ffQuickForm" class="desk-inline-form"><label class="sr-only" for="ffQuickTitle">Task title</label><input id="ffQuickTitle" maxlength="140" required placeholder="Task title" value="${esc(ffQuickTitle)}"><button>Add</button></form>`:''}
 <p id="ffTodayNotice" role="status">${todayFeedback()}</p>${ffQuickRebind?'<button data-ff-new-draft>Start a new task with this title</button>':''}
 </section><section class="desk-focus" aria-label="Focus session">${deskDial(label,clock,action,'<button id="deskDaily" data-ff-target title="Edit daily Focus goal"></button>',focus.remaining/60)}
 ${focus.active&&focus.status!=='elapsed'?'<button class="desk-subtle" data-act="timerLog">Log session</button>':''}</section></div>`;
}
renderToday=renderDeskToday;
document.addEventListener('click',event=>{
 if(event.target.closest('[data-desk-create]')){
  deskQuickOpen=!deskQuickOpen;render();
  (deskQuickOpen?$('ffQuickTitle'):document.querySelector('[data-desk-create]'))?.focus();
 }
});

