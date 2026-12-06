// Optional fitness records live alongside the existing meal journal. Reads never
// initialize a collection or write defaults into a guest or account workspace.
let fitnessWeekOffset=0,workoutClockInterval;
const mealDay=()=>dietDay||dateKey(new Date());
const fitnessDate=d=>fmt(new Date(d+'T12:00:00'),{weekday:'long',day:'numeric',month:'long'});
const energy=n=>Math.round(n).toLocaleString('en-IN');
const clockLabel=t=>new Date('2000-01-01T'+t).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'});
function workoutOn(day){
 const weekday=d=>new Date(d+'T12:00:00').getDay();
 return (extras.workouts||[]).filter(w=>w.date===day||w.repeat==='weekly'&&w.date<=day&&weekday(day)===weekday(w.date)).sort((a,b)=>a.time.localeCompare(b.time));
}
function fitnessTabs(current){
 return '<nav class="fitness-tabs" aria-label="Fitness workspace">'+[['today','Today'],['diet','Diet'],['training','Training'],['goals','Goals']].map(([id,label])=>'<a href="#fitness'+(id==='today'?'':'/'+id)+'" '+(current===id?'aria-current="page"':'')+'>'+label+'</a>').join('')+'</nav>';
}
function foodRows(day,expand=false){
 return groups.map(group=>{
  const entries=extras.meals.filter(m=>m.date===day&&m.group===group);
  if(!entries.length)return '';
  const line='<span>'+group+'</span><span>'+energy(total(entries)[0])+' kcal</span>';
  return expand?'<details class="food-group"><summary>'+line+'</summary>'+entries.map(m=>'<div class="food-item"><div><b>'+esc(m.title)+'</b><small>'+esc(m.quantity+' × '+m.serving)+'</small></div>'+extraBtn('Edit','meal',m.id)+extraBtn('Remove','removeMeal',m.id)+'</div>').join('')+deskPlus('Save this meal','data-save-group="'+group+'"')+'</details>':'<div class="food-line">'+line+'</div>';
 }).join('')||'<p class="desk-empty">No meals logged for this day.</p>';
}
function fitnessOverview(day){
 const [kcal,protein]=total(extras.meals.filter(m=>m.date===day)),targets=extras.nutritionTargets;
 const runs=extras.workoutRuns||[],running=runs.find(r=>!r.ended);
 const runDay=running?.date||day,workouts=workoutOn(day);
 const next=running?(extras.workouts||[]).find(w=>w.id===running.workoutId):workouts.find(w=>!runs.some(r=>r.date===day&&r.workoutId===w.id));
 const label=running?'Finish workout':next?'Start workout':'Schedule activity';
 const title=next?.title||(workouts.length?'Training complete':'No workout planned');
 const center=running?'<span>'+esc(title)+'</span><strong class="workout-title" role="timer" id="workoutClock" data-start="'+running.started+'"></strong><small>elapsed</small>':'<strong class="workout-title">'+esc(title)+'</strong><small>'+esc(next?clockLabel(next.time)+' · '+next.minutes+' min':workouts.length?'All sessions finished':'Choose a time to train')+'</small>';
 const action=next?'data-workout-toggle="'+esc(next.id)+'" data-run-day="'+runDay+'"':'data-open-training';
 return '<p class="desk-date">'+fitnessDate(day)+'</p><h1>Fitness</h1><div class="fitness-columns"><section><h2>Food today</h2><button class="kcal-reading" data-food-targets aria-label="Edit daily calorie and protein targets"><strong>'+energy(kcal)+'</strong><span>'+(targets?' / '+energy(targets.kcal)+' kcal':' kcal')+'</span></button>'+
 (targets?'<progress class="food-progress" aria-label="Calorie target" max="'+targets.kcal+'" value="'+Math.min(kcal,targets.kcal)+'"></progress>':'<button class="desk-subtle" data-food-targets>Set daily targets</button>')+
 '<p class="protein-line">Protein <span>'+amount(protein)+(targets?' / '+targets.protein:'')+' g</span></p>'+foodRows(day)+deskPlus('Log meal','data-log-food')+'</section><section><h2>'+(!next||running?'Training today':Number(next.time.slice(0,2))>=17?'This evening':Number(next.time.slice(0,2))<12?'This morning':'This afternoon')+'</h2>'+deskDial(label,center,action,'',next?.minutes||0)+'</section></div>';
}
function dietScreen(day){
 const saved=extras.savedMeals||[];
 return '<h1>Diet</h1><div class="desk-date date-select"><label>'+fitnessDate(day)+'<input type="date" aria-label="Food diary date" id="dietDate" value="'+day+'" max="'+dateKey(new Date())+'"></label></div>'+
 '<div class="fitness-columns"><section><h2>Food diary</h2>'+foodRows(day,true)+'<h2 class="subhead">Saved meals</h2>'+
 (saved.map(m=>deskPlus(m.title,'data-reuse-meal="'+esc(m.id)+'"')).join('')||'<p class="desk-empty">Open a logged meal to save it here.</p>')+
 '<a class="desk-subtle" href="#diet/history">Full food journal</a></section><section><h2>Add food</h2><form id="fitnessFoodForm" class="fitness-form"><label><span class="sr-only">Food</span><select name="food">'+foods.map((f,i)=>'<option value="'+i+'" '+(f[0]==='Dry oats'?'selected':'')+'>'+esc(f[0])+'</option>').join('')+'</select></label><div class="portion-controls"><div class="food-portion"><input name="quantity" type="number" min="0.01" max="10000" step="any" value="40" required aria-label="Food quantity"><span id="foodUnit"></span></div><label class="meal-destination">Meal<select name="group">'+groups.map(g=>'<option>'+g+'</option>').join('')+'</select></label></div><p id="servingHint"></p><output id="portionReading"></output><button class="fitness-submit">Add to breakfast</button></form><button class="desk-subtle" data-custom-food>Custom food &amp; full editor</button></section></div>';
}
function portionSpec(food){
 const grams=/^(\d+(?:\.\d+)?) g(?:$| scoop$| dry weight$)/.exec(food[1]);
 return grams?{size:Number(grams[1]),unit:'g'}:{size:1,unit:'servings'};
}
function updateFoodPreview(form,reset=false){
 const f=foods[Number(form.elements.food.value)],spec=portionSpec(f);
 if(reset)form.elements.quantity.value=spec.size;
 form.elements.quantity.min=String(spec.size*.01);
 form.elements.quantity.max=String(spec.size*10000);
 const qty=form.elements.quantity.valueAsNumber/spec.size;
 $('foodUnit').textContent=spec.unit;
 $('servingHint').textContent='Per '+f[1]+': '+f[2]+' kcal · '+f[3]+' g protein';
 $('portionReading').textContent=Number.isFinite(qty)&&qty>0?energy(f[2]*qty)+' kcal · '+amount(f[3]*qty)+' g protein':'Enter a serving quantity';
 form.querySelector('.fitness-submit').textContent='Add to '+form.elements.group.value.toLowerCase();
}
function trainingScreen(now){
 const monday=shift(now,1-(now.getDay()||7)+7*fitnessWeekOffset),sunday=shift(monday,6);
 let agenda='';
 for(let i=0;i<7;i++){
  const day=shift(monday,i),key=dateKey(day);
  for(const w of workoutOn(key)){
   const run=(extras.workoutRuns||[]).find(r=>r.workoutId===w.id&&r.date===key);
   agenda+='<div class="agenda-item"><time>'+fmt(day,{weekday:'short',day:'2-digit'})+'</time><div><b>'+esc(w.title)+'</b><small>'+clockLabel(w.time)+' · '+w.minutes+' min'+(run?run.ended?' · Completed':' · In progress':'')+'</small></div></div>';
  }
 }
 return '<h1>Training</h1><div class="week-picker"><span>'+fmt(monday,{month:'short',day:'numeric'})+' – '+fmt(sunday,{month:'long',day:'numeric'})+'</span><button class="desk-subtle" aria-label="Previous week" data-week="-1">‹</button><button class="desk-subtle" aria-label="Next week" data-week="1">›</button></div>'+
 '<div class="fitness-columns"><section><h2>Week agenda</h2>'+ (agenda||'<p class="desk-empty">No activities scheduled this week.</p>')+deskPlus('Schedule activity','data-focus-activity')+'</section><section><h2>Schedule activity</h2><form id="trainingForm" class="fitness-form training-form"><label>Activity<input name="title" maxlength="100" required placeholder="Activity name" list="activityOptions"></label><datalist id="activityOptions"><option>Push workout</option><option>Evening walk</option><option>Cricket</option></datalist><label>Day<input name="date" type="date" required value="'+dateKey(fitnessWeekOffset?monday:now)+'"></label><label for="workoutTime">Time<span class="time-and-length"><input id="workoutTime" name="time" type="time" required value="18:00"><input name="minutes" type="number" aria-label="Duration in minutes" required min="1" max="1440" value="45"><span>min</span></span></label><label>Repeat<select name="repeat"><option value="once">Once</option><option value="weekly">Every week</option></select></label><button class="fitness-submit">Save activity</button></form></section></div>';
}
function renderFitness(route){
 clearInterval(workoutClockInterval);
 if(route==='explore'){renderExplore();return true}
 if(!['fitness','diet'].includes(route))return false;
 const sub=location.hash.split('/')[1];
 if(route==='diet'&&sub==='history')return false;
 const tab=route==='diet'||sub==='diet'?'diet':sub==='goals'?'goals':sub==='training'?'training':'today',now=new Date();
 $('view').innerHTML=fitnessTabs(tab)+'<div class="fitness-body">'+(tab==='today'?fitnessOverview(dateKey(now)):tab==='diet'?dietScreen(mealDay()):tab==='goals'?fitnessGoalsView():trainingScreen(now))+'<p id="fitnessNotice" role="status"></p></div>';
 if(tab==='diet')updateFoodPreview($('fitnessFoodForm'));
 const clock=$('workoutClock');
 if(clock){const tickWorkout=()=>{clock.textContent=formatClock(Math.max(0,Math.floor((Date.now()-Number(clock.dataset.start))/1000)))};tickWorkout();workoutClockInterval=setInterval(tickWorkout,500)}
 paintDeskFaces();return true;
}
async function writeFitness(change,message){
 if(deleting||blocked||conflict)throw Error('Review workspace recovery before saving.');
 const owner=currentTimerKey(),next=structuredClone(extras);
 change(next);
 const staged=workspaceWrite(extraKey,next);
 if(staged||same(workspaceEntries[extraKey],next))Object.assign(extras,next);
 if(!staged||!await workspaceSettled()||owner!==currentTimerKey()||blocked||conflict)throw Error('Changes need attention. Check workspace sync before retrying.');
 render();if($('fitnessNotice'))$('fitnessNotice').textContent=message;
}
async function fitnessAction(control,run){
 if(control.disabled)return;
 control.disabled=true;
 try{await run()}catch(e){if($('fitnessNotice'))$('fitnessNotice').textContent=e.message;else setWorkspaceStatus(e.message,'unavailable')}
 finally{control.disabled=false}
}
document.addEventListener('input',e=>{if(e.target.form?.id==='fitnessFoodForm')updateFoodPreview(e.target.form,e.target.name==='food')});
document.addEventListener('submit',e=>{
 const form=e.target;if(!['trainingForm','fitnessFoodForm'].includes(form.id))return;
 e.preventDefault();const fields=Object.fromEntries(new FormData(form));
 fitnessAction(e.submitter||form.querySelector('button'),()=>writeFitness(next=>{
  if(form.id==='trainingForm'){
   if(!fields.title.trim())throw Error('Enter an activity name.');
   (next.workouts??=[]).push({id:uid(),title:fields.title.trim(),date:fields.date,time:fields.time,minutes:Number(fields.minutes),repeat:fields.repeat});
   const a=new Date(fields.date+'T12:00:00'),b=new Date();fitnessWeekOffset=Math.round((shift(a,1-(a.getDay()||7))-shift(b,1-(b.getDay()||7)))/604800000);
  }else{
   const [title,serving,...nutrients]=foods[Number(fields.food)];
   next.meals.push({id:uid(),date:mealDay(),title,serving,nutrients,group:fields.group,quantity:Number(fields.quantity)/portionSpec(foods[Number(fields.food)]).size,food:fields.food});
  }
 },form.id==='trainingForm'?'Activity scheduled.':'Food added.'));
});
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.matches('[data-week]')){fitnessWeekOffset+=Number(b.dataset.week);render();document.querySelector('[data-week="'+b.dataset.week+'"]')?.focus();return}
 if(b.matches('[data-open-training]')){navigateWorkspace('#fitness/training','#trainingForm input');return}
 if(b.matches('[data-focus-activity]')){$('trainingForm').elements.title.focus();return}
 if(b.matches('[data-log-food]')){dietDay='';extraAction('meal');return}
 if(b.matches('[data-custom-food]')){extraAction('meal');return}
 if(b.matches('[data-food-targets]')){
  extraEditor('Daily food targets',input('Calories (kcal)','kcal',extras.nutritionTargets?.kcal??'','required type="number" min="1" max="20000"')+input('Protein (g)','protein',extras.nutritionTargets?.protein??'','required type="number" min="1" max="1000"'),v=>{extras.nutritionTargets={kcal:Number(v.kcal),protein:Number(v.protein)};return true});return;
 }
 if(b.matches('[data-save-group]')){
  const group=b.dataset.saveGroup,rows=extras.meals.filter(m=>m.date===mealDay()&&m.group===group);
  extraEditor('Save meal',input('Meal name','title',group),v=>{extras.savedMeals??=[];return upsert(extras.savedMeals,null,{title:v.title,group,items:rows.map(({food,title,serving,quantity,nutrients})=>({food,title,serving,quantity,nutrients}))})});return;
 }
 if(b.matches('[data-reuse-meal]')){
  fitnessAction(b,()=>writeFitness(next=>{const saved=next.savedMeals.find(m=>m.id===b.dataset.reuseMeal);for(const item of saved.items)next.meals.push({...item,id:uid(),date:mealDay(),group:saved.group})},'Saved meal added.'));return;
 }
 if(b.matches('[data-workout-toggle]')){
  fitnessAction(b,()=>writeFitness(next=>{
   const runs=next.workoutRuns??=[],day=b.dataset.runDay,id=b.dataset.workoutToggle;
   const run=runs.find(r=>r.date===day&&r.workoutId===id);
   if(run&&!run.ended)run.ended=Math.max(run.started,Date.now());
   else if(!run&&next.workouts.some(w=>w.id===id)&&!runs.some(r=>!r.ended))runs.push({id:id+'_'+day,date:day,workoutId:id,started:Date.now(),ended:null});
   else throw Error('This session changed. Reopen Fitness to see its status.');
  },'Workout updated.'));
 }
});

