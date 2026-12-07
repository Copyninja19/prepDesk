let progressPeriod='week',progressOffset=0;
const sortedWeights=()=>[...(extras.weights||[])].sort((a,b)=>b.date.localeCompare(a.date));
const shortDay=day=>fmt(new Date(day+'T12:00:00'),{day:'numeric',month:'short'});
function fitnessGoalsView(){
 const weights=sortedWeights(),latest=weights[0],targets=extras.nutritionTargets||{};
 const metric=(label,name,max,value,unit)=>'<label class="metric-field">'+label+'<span><input required type="number" min="1" max="'+max+'" name="'+name+'" value="'+(value??'')+'">'+unit+'</span></label>';
 return '<h1>Fitness goals</h1><div class="fitness-columns goal-columns"><form id="fitnessGoalForm"><h2><label for="goalKind">My goal</label></h2><select id="goalKind" name="kind"><option value="">Choose a goal</option>'+['Build muscle','Maintain fitness','Improve endurance','Manage weight'].map(k=>'<option '+(k===extras.fitnessGoal?'selected':'')+'>'+k+'</option>').join('')+'</select><h2>Daily targets</h2>'+metric('Calories','kcal',20000,targets.kcal,'kcal')+metric('Protein','protein',1000,targets.protein,'g')+metric('Weekly activity','weekly',10080,extras.weeklyMinutes,'min')+'<button class="fitness-submit">Save targets</button></form><section><h2>Weight log</h2><strong class="progress-num">'+(latest?displayWeight(latest.kg):'—')+'</strong><div class="weight-action">'+(latest?fitnessDate(latest.date):'No entries yet')+'<button class="desk-subtle" data-weight>+ Log weight</button></div>'+weights.map(w=>'<div class="food-line"><time>'+shortDay(w.date)+'</time><span>'+displayWeight(w.kg)+'</span></div>').join('')+'</section></div>';
}
function weightTrend(end){
 const rows=sortedWeights().filter(w=>w.date<=end).slice(0,12).reverse();
 if(!rows.length)return '<a class="desk-subtle" href="#fitness/goals">Log your first weight</a>';
 const vals=rows.map(w=>w.kg),lo=Math.min(...vals),hi=Math.max(...vals),first=rows[0],last=rows.at(-1);
 const points=rows.map(w=>[7+386*(Date.parse(w.date)-Date.parse(first.date))/Math.max(1,Date.parse(last.date)-Date.parse(first.date)),60-45*(w.kg-lo)/Math.max(.1,hi-lo)]);
 return '<div class="chart-labels"><span>'+displayWeight(first.kg)+'</span><span>'+displayWeight(last.kg)+'</span></div><svg class="trend-chart" viewBox="0 0 400 75" role="img" aria-label="Weight history, '+rows.map(w=>shortDay(w.date)+' '+displayWeight(w.kg)).join(', ')+'"><polyline points="'+points.map(p=>p.join(',')).join(' ')+'"/>'+points.map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="5"/>').join('')+'</svg><div class="chart-labels"><span>'+shortDay(first.date)+'</span><span>'+shortDay(last.date)+'</span></div>';
}
function renderExplore(){
 const spaces=location.hash==='#explore/workspaces',tabs='<nav class="fitness-tabs" aria-label="Explore">'+[['#explore','Progress'],['#explore/workspaces','Workspaces']].map(([url,title],i)=>'<a href="'+url+'" '+(Boolean(i)===spaces?'aria-current="page"':'')+'>'+title+'</a>').join('')+'</nav>';
 if(spaces){$('view').innerHTML=tabs+'<section class="fitness-body"><h1>Workspaces</h1><nav class="space-links">'+routes.filter(r=>r[0]!=='dashboard').map(r=>navLink(r)).join('')+'</nav><button class="desk-subtle pd-btn pd-btn--secondary" data-workspace-log>Log activity</button> <button class="desk-subtle" data-progress-theme>Switch theme</button></section>';return}
 const now=new Date(),week=progressPeriod==='week',start=week?shift(now,1-(now.getDay()||7)+7*progressOffset):new Date(now.getFullYear(),now.getMonth()+progressOffset,1);
 const days=week?7:new Date(start.getFullYear(),start.getMonth()+1,0).getDate(),dates=Array.from({length:days},(_,i)=>shift(start,i)),keys=dates.map(dateKey);
 const focus=keys.map(key=>focusDailyProgress(state.logs,session,key,Date.now(),120).totalMinutes);
 const end=shift(start,days),midnight=new Date(dateKey(start)+'T00:00:00'),stop=new Date(dateKey(end)+'T00:00:00');
 const minutes=Math.floor(focusUnion((extras.workoutRuns||[]).filter(r=>r.ended).map(r=>({start:Math.max(+midnight,r.started),end:Math.min(+stop,r.ended)}))).reduce((sum,s)=>sum+s.end-s.start,0)/60000);
 const target=extras.weeklyMinutes?Math.round(extras.weeklyMinutes*days/7):0,peak=Math.max(30,Math.ceil(Math.max(...focus)/30)*30);
 const bars=focus.map((m,i)=>'<div class="plot-day" title="'+shortDay(keys[i])+': '+Math.floor(m)+' min"><i style="height:'+100*m/peak+'%"></i><small>'+(week?fmt(dates[i],{weekday:'narrow'}):i%7===0?i+1:'')+'</small></div>').join('');
 $('view').innerHTML=tabs+'<div class="fitness-body progress-page"><h1>Progress</h1><div class="period-tools">'+['week','month'].map(p=>'<button aria-pressed="'+(progressPeriod===p)+'" data-period="'+p+'">'+(p==='week'?'Week':'Month')+'</button>').join('')+'<span></span><button aria-label="Previous period" data-period-step="-1">‹</button>'+shortDay(keys[0])+' – '+shortDay(keys.at(-1))+'<button aria-label="Next period" data-period-step="1">›</button></div><div class="fitness-columns"><section><h2>Study</h2><strong class="progress-num">'+ffTimeLabel(focus.reduce((a,b)=>a+b,0))+'</strong> focus time<div class="plot" aria-label="Daily focus minutes"><div class="plot-axis">'+[peak,2*peak/3,peak/3,0].map(v=>'<small>'+Math.round(v)+'</small>').join('')+'</div>'+bars+'</div><p class="study-foot">'+focus.filter(m=>m>0).length+' of '+days+' days studied · '+state.logs.filter(l=>keys.includes(l.date)&&l.id.startsWith('done-')).length+' tasks completed</p></section><section><h2>Fitness</h2><strong class="progress-num">'+minutes+'</strong> '+(target?'/ '+target:'')+' min<p>'+(week?'Weekly':'Monthly')+' activity</p>'+(target?'<progress class="food-progress" aria-label="Activity target" value="'+Math.min(target,minutes)+'" max="'+target+'"></progress>':'<a href="#fitness/goals">Set activity target</a>')+'<h3>Weight history</h3>'+weightTrend(keys.at(-1))+'</section></div></div>';
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.hasAttribute('data-period')){progressPeriod=b.dataset.period;progressOffset=0;render()}
 if(b.hasAttribute('data-period-step')){progressOffset+=Number(b.dataset.periodStep);render()}
 if(b.hasAttribute('data-workspace-log'))openEditor('log');
 if(b.hasAttribute('data-progress-theme'))$('themeToggle').click();
 if(b.hasAttribute('data-weight')){
  extraEditor('Log weight',input('Date','date',dateKey(new Date()),'type="date" required max="'+dateKey(new Date())+'"')+input('Weight (kg)','kg','','type="number" required min="0.1" max="1000" step="0.1"'),v=>{
   extras.weights??=[];const existing=extras.weights.find(w=>w.date===v.date);
   return upsert(extras.weights,existing?.id,{date:v.date,kg:Number(v.kg)});
  });
 }
});
document.addEventListener('submit',e=>{
 if(e.target.id!=='fitnessGoalForm')return;e.preventDefault();
 const v=Object.fromEntries(new FormData(e.target));
 fitnessAction(e.submitter,()=>writeFitness(next=>{if(v.kind)next.fitnessGoal=v.kind;else delete next.fitnessGoal;next.nutritionTargets={kcal:Number(v.kcal),protein:Number(v.protein)};next.weeklyMinutes=Number(v.weekly)},'Targets saved.'));
});
