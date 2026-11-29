const extraKey='prep-desk-college-diet-v1';
const extras=workspaceModel(extraKey,{subjects:[],exams:[],meals:[],name:''});
const foods=[
 ['Small phulka / chapati','1 piece',80,3,16,1],
 ['Cooked rice','1 cup',170,3.5,38,0.4],
 ['Plain dal','½ cup',100,6,15,2],
 ['Dry mixed sabzi','1 cup',150,4,17,7],
 ['Poha','1 cup',270,5,44,8],
 ['Upma','1 cup',270,6,42,8.5],
 ['Idli','2 pieces',150,5,30,1],
 ['Plain dosa','1 piece',125,3,20,3.5],
 ['Sambar','1 cup',110,5,16,3],
 ['Khichdi','1 cup',200,7,35,4],
 ['Paratha','1 piece',150,4,22,5],
 ['Puri','1 piece',80,1.5,10,3.5],
 ['Paneer','100 g',265,18,3,20],
 ['Cooked chana','½ cup',135,7,22,2],
 ['Chicken curry','¾ cup',240,20,6,15],
 ['Boiled egg','1 large',78,6.3,0.6,5.3],
 ['Banana','1 medium',105,1.3,27,0.4],
 ['Milk (45 kcal per 100 ml)','100 ml',45,3.2,4.8,1.4],
 ['Dry oats','40 g scoop',152,5.3,27,2.6],
 ['Peanuts','50 g',285,13,8,25],
 ['Peanut butter','1 tsp (5 g)',30,1.2,1,2.5],
 ['Tea with milk and sugar','1 cup',70,2,10,2],
 ['Ghee or oil','1 tsp',45,0,0,5],
 ['Whey protein shake with water','1 scoop (about 30 g)',120,24,3,1.5],
 ['Plain dahi / curd','100 g',65,3.5,5,3.5],
 ['Plain chaas / buttermilk','1 glass (200 ml)',55,3,5,2.5],
 ['Rajma curry','¾ cup',175,9,25,4],
 ['Chole masala','¾ cup',205,9,29,6],
 ['Moong dal chilla','1 medium',130,7,18,4],
 ['Besan chilla','1 medium',145,6,18,5],
 ['Aloo paratha','1 medium',220,5,35,7],
 ['Soya chunks, cooked','25 g dry weight',85,13,8,0.2],
 ['Roasted chana','30 g',110,6,18,2],
 ['Sprouted moong salad','1 small bowl',95,6,15,1],
 ['Peas pulao','1 cup',230,5,40,6],
 ['Lemon rice','1 cup',235,4,39,7],
 ['Dhokla','2 pieces',125,5,18,4],
 ['Vegetable uttapam','1 medium',175,5,29,4],
 ['Coconut chutney','2 tbsp',75,1,3,7],
 ['Fish curry','¾ cup',180,17,5,10],
 ['Egg bhurji','2 eggs',210,13,4,15],
 ['Aloo gobi','½ cup',100,2,13,5],
 ['Bhindi sabzi','½ cup',90,2,8,5],
 ['Mixed vegetable sabzi','½ cup',95,3,12,4],
 ['Apple','1 medium',95,0.5,25,0.3],
 ['Papaya','1 cup diced',60,1,15,0.3],
 ['Orange / santra','1 medium',65,1,16,0.2]
];
let dietDay='',installPrompt;
let extraCreatedId=null;
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();installPrompt=event;render()});
window.addEventListener('appinstalled',()=>{installPrompt=null;render()});
const saveExtras=()=>workspaceWrite(extraKey,extras);
const extraBtn=(label,action,id='',style='plain')=>btn(label,'extra',action+(id?'~'+id:''),style);
const input=(label,name,value='',attrs='required maxlength="100"')=>'<label>'+label+'<input name="'+name+'" value="'+esc(value)+'" '+attrs+'></label>';
const menu=(label,name,values,value)=>'<label for="field-'+name+'">'+label+'</label><select id="field-'+name+'" name="'+name+'">'+values.map(([k,v])=>'<option value="'+esc(k)+'" '+(String(k)===String(value)?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select>';
const row=(content,actions='')=>'<div class="row"><div class="grow">'+content+'</div>'+actions+'</div>';
const title=(label,description,actions='')=>'<div class="heading"><div><h1>'+label+'</h1><p>'+description+'</p></div>'+actions+'</div>';
const groups=['Breakfast','Lunch','Dinner','Snack'];
const total=(meals)=>[0,0,0,0].map((_,i)=>meals.reduce((sum,m)=>sum+m.nutrients[i]*m.quantity,0));
const amount=n=>Number(n.toFixed(1));
const macros=ns=>ns.map((n,i)=>amount(n)+[' kcal',' g protein',' g carbs',' g fat'][i]).join(' · ');
function renderExtras(){
 const [page,subjectId]=location.hash.slice(1).split('/');
 if(!['exams','diet','profile'].includes(page))return false;
 const now=new Date(), today=dateKey(now);
 $('date').textContent=fmt(now,{weekday:'long',day:'numeric',month:'long',year:'numeric'});
 if(page==='profile'){
  $('view').innerHTML='<div class="grove-profile">'+title('Profile','Your account, your records, and how you use Prep Desk.')+
   '<div class="profile-grid"><section class="profile-account"><div class="profile-avatar" aria-hidden="true">'+esc((extras.name||'P').slice(0,1).toUpperCase())+'</div><span class="eyebrow">'+(guestMode?'Guest workspace':'Connected workspace')+'</span><h2>'+esc(extras.name||'Your profile')+'</h2><p>'+ (guestMode?'Your records live in this browser.':'Signed in with ChatGPT. Your records sync across devices.') +'</p>'+extraBtn('Edit display name','name')+'</section><div class="profile-details">'+
   card('Account','<p>'+(guestMode?'Use an account to keep your preparation across devices.':'Manage the browser records you bring into this account and check your connection.')+'</p><div class="recovery-actions">'+(guestMode?'<a class="button-link" href="/welcome.html">Sign-in options</a>':importChoices()+extraBtn('Retry sync','sync')+'<a class="button-link" href="/signout-with-chatgpt?return_to=%2F" target="_top">Sign out of Site</a>')+'</div>')+
   card('Privacy and data','<p>When you sign in, Prep Desk uses your Sites account ID to keep your synced records separate. Pending edits stay in this browser until sync succeeds. Guest records stay in this browser and can be opened by anyone using the same browser profile.</p><div class="profile-data-row"><div><h3>A copy of your records</h3><p>Export workspace records, available drafts, and this browser’s current focus timer.</p></div>'+extraBtn('Export my data','export')+'</div><div class="profile-data-row"><div><h3>Clear this browser’s guest records</h3><p>On a shared browser, export edits you need before clearing guest records and signing out.</p></div>'+extraBtn('Clear guest data','clearGuest')+'</div>'+(guestMode?'':'<div class="profile-data-row danger-zone"><div><h3>Delete your workspace</h3><p>Remove synced records and this browser’s account drafts. Older drafts on other devices can still be downloaded or discarded there.</p></div>'+extraBtn('Delete my workspace','deleteWorkspace')+'</div>'))+
   card('Install on your phone','<div class="install-options"><div><h3>Android</h3><p>Open this Site in Chrome and tap ⋮ → Add to Home screen or Install app.</p></div><div><h3>iPhone</h3><p>Open this Site in Safari, tap Share → Add to Home Screen, then tap Add.</p></div></div><p>Open the installed app while online. Choose guest mode or sign in with ChatGPT. Guest records stay in local app storage. Signed-in records sync across devices.</p>'+(installPrompt?extraBtn('Install Prep Desk','install','',''):''))+'</div></div></div>';
  return true;
 }
 if(page==='exams'){
  const subject=extras.subjects.find(s=>s.id===subjectId)||extras.subjects[0];
  const exams=[...extras.exams].sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
  const done=subject?.units.filter(u=>u.done).length||0, count=subject?.units.length||0;
  const next=subject?.units.find(u=>!u.done);
  const subjectExams=subject?exams.filter(x=>x.subject===subject.id):[];
  $('view').innerHTML='<div class="grove-exams">'+title('Exams','Know what is covered, and what comes next.',extraBtn('＋ Add exam','exam','',''))+
   '<div class="preparation-grid"><aside class="subject-rail" aria-label="Subjects"><div class="barhead"><h2>Subjects</h2>'+extraBtn('＋ Add subject','subject','','')+'</div><div class="subject-items">'+
   (extras.subjects.map(s=>'<div class="subject-entry '+(s.id===subject?.id?'selected':'')+'"><a class="subject-link" href="#exams/'+esc(s.id)+'" '+(s.id===subject?.id?'aria-current="page"':'')+'><b>'+esc(s.title)+'</b><small>'+s.units.filter(u=>u.done).length+' / '+s.units.length+' syllabus items complete</small></a><div class="subject-controls">'+extraBtn('Edit','subject',s.id)+extraBtn('Remove','removeSubject',s.id)+'</div></div>').join('')||'<p>Add a subject to build its syllabus checklist.</p>')+'</div></aside><div class="syllabus-pane">'+
   (subject?'<div class="exam-overview"><span class="eyebrow">Subject preparation</span><h2>'+esc(subject.title)+'</h2><p>'+(subjectExams.length?subjectExams.map(x=>esc([fmt(new Date(x.date+'T12:00:00'),{weekday:'short',day:'numeric',month:'long'}),x.time,x.location].filter(Boolean).join(' · '))).join('<br>'):'No exam date set for this subject.')+'</p></div><div class="syllabus-progress"><progress aria-label="Syllabus completion" max="'+(count||1)+'" value="'+done+'"></progress><div><span>'+done+' / '+count+' completed</span><small>Coverage, based on your checklist</small></div></div><div class="barhead"><h2>Syllabus and revision</h2>'+extraBtn('＋ Add syllabus item','unit',subject.id,'')+'</div><div class="syllabus-list">'+
    (subject.units.map(u=>'<div class="syllabus-unit '+(u.done?'complete':'')+'"><label class="check"><input type="checkbox" data-unit="'+esc(u.id)+'" data-subject="'+esc(subject.id)+'" '+(u.done?'checked':'')+'><span><b>'+esc(u.title)+'</b>'+(u.notes?'<small>'+esc(u.notes)+'</small>':'')+'</span></label><div class="unit-actions">'+extraBtn('Edit','editUnit',subject.id+'/'+u.id)+extraBtn('Remove','removeUnit',subject.id+'/'+u.id)+'</div></div>').join('')||'<div class="preparation-empty"><h3>Build your revision checklist</h3><p>Add your first unit, topic, or revision task.</p></div>')+'</div>'+
    (next?'<div class="preparation-next"><div><span class="eyebrow">Next unchecked topic</span><b>'+esc(next.title)+'</b><p>'+(next.notes?esc(next.notes):'Review this topic, then check it off when you are ready.')+'</p></div>'+extraBtn('Edit next topic','editUnit',subject.id+'/'+next.id)+'</div>':count?'<p class="preparation-finished">All '+count+' syllabus items are checked. Update your checklist as your preparation develops.</p>':''):
    '<div class="preparation-empty"><span class="eyebrow">Start with one subject</span><h2>A clear path to exam day</h2><p>Add a subject, build its syllabus, and check off the topics you have covered.</p></div>')+'</div></div><section class="exam-timetable"><div class="barhead"><div><span class="eyebrow">Dates and venues</span><h2>Exam timetable</h2></div></div>'+
   (exams.map(x=>'<div class="exam-date-row"><div class="exam-date"><b>'+esc(x.date)+'</b><small>'+esc(x.time||'Time not set')+'</small></div><div class="grow"><b>'+esc(extras.subjects.find(s=>s.id===x.subject)?.title||'Subject')+'</b><small>'+esc(x.location||'Venue not set')+'</small></div><div class="unit-actions">'+extraBtn('Edit','exam',x.id)+extraBtn('Remove','removeExam',x.id)+'</div></div>').join('')||'<p>Add your exam dates, times, and venues.</p>')+'</section></div>';
  return true;
 }
 const date=dietDay||today;
 const daily=extras.meals.filter(m=>m.date===date), totals=total(daily);
 const previous=dateKey(shift(new Date(date+'T12:00:00'),-1)), nextDay=dateKey(shift(new Date(date+'T12:00:00'),1));
 $('view').innerHTML='<div class="grove-diet">'+title('Diet','A simple journal of what fuels your day.',extraBtn('＋ Add food','meal','',''))+
  '<div class="journal-date"><div><span class="eyebrow">Meal journal</span><h2>'+fmt(new Date(date+'T12:00:00'),{weekday:'long',day:'numeric',month:'long'})+'</h2></div><div class="journal-date-controls">'+extraBtn('← Previous day','dietDay',previous)+'<label class="day-picker">Log date<input id="dietDate" type="date" max="'+today+'" value="'+esc(date)+'"></label>'+(date<today?extraBtn('Next day →','dietDay',nextDay)+extraBtn('Today','dietDay',today):'')+'</div></div>'+
  '<div class="nutrition-summary" aria-label="Daily nutrition">'+totals.map((n,i)=>'<div><small>'+['Calories','Protein','Carbs','Fat'][i]+'</small><b>'+amount(n)+'<span>'+[' kcal',' g',' g',' g'][i]+'</span></b></div>').join('')+'</div>'+
  '<div class="meal-journal-grid"><section class="meal-journal" aria-label="Meals">'+groups.map((g,i)=>'<section class="meal-section"><div class="meal-group-heading"><span class="meal-index">0'+(i+1)+'</span><h2>'+g+'</h2><small>'+daily.filter(m=>m.group===g).length+(daily.filter(m=>m.group===g).length===1?' entry':' entries')+'</small></div>'+
   (daily.filter(m=>m.group===g).map(m=>'<div class="meal-entry"><div class="grow"><b>'+esc(m.title)+'</b><small>'+esc(m.quantity+' × '+m.serving)+'</small><p>'+macros(total([m]))+'</p></div><div class="unit-actions">'+extraBtn('Edit','meal',m.id)+extraBtn('Remove','removeMeal',m.id)+'</div></div>').join('')||'<p class="meal-empty">No foods logged.</p>')+'</section>').join('')+'</section><aside class="meal-history">'+
  card('Previous two days',[1,2].map(n=>{const d=shift(new Date(date+'T12:00:00'),-n),k=dateKey(d),logs=extras.meals.filter(m=>m.date===k);return '<div class="history-day"><b>'+fmt(d,{weekday:'short',day:'numeric',month:'short'})+'</b><small>'+(logs.length?macros(total(logs)):'No foods logged')+'</small>'+extraBtn('Open journal','dietDay',k)+'</div>'}).join(''))+
  '<div class="nutrition-note"><h3>A note on estimates</h3><p>Portions and macros are estimates. Recipes, serving sizes, and protein powder labels vary. Use Custom food to enter nutrition from a package or recipe.</p><a class="subject-link" href="https://www.nin.res.in/downloads/DietaryGuidelinesforNINwebsite.pdf" target="_blank" rel="noopener">ICMR–NIN serving reference ↗</a></div></aside></div></div>';
 return true;
}
function extraEditor(label,fields,handler){
 extraCreatedId=null;
 $('fields').oninput=null;
 $('fields').onclick=null;
 $('formTitle').textContent=label;
 $('fields').innerHTML=fields+'<p role="status" id="extraEditorNotice"></p><button type="button" class="plain" id="extraDownload" hidden>Download draft</button>';
 $('extraDownload').onclick=()=>downloadData({...workspaceEntries,[extraKey]:structuredClone(extras)},'prep-desk-draft.json');
 let saving=false;
 submitForm=async()=>{
  if(saving)return;
  const entry=Object.fromEntries(new FormData($('form')));
  for(const key of Object.keys(entry))entry[key]=entry[key].trim();
  saving=true;
  try{
   if(!handler(entry))return;
   const staged=saveExtras(), settled=await workspaceSettled();
   if(!staged||!settled||conflict||blocked){
    $('extraEditorNotice').textContent=conflict?'These edits need review against the saved workspace. Download your draft, then close this dialog to use recovery.':'This edit could not be fully saved. Keep this dialog open, download your draft, or retry Save.';
    $('extraDownload').hidden=false;
    return;
   }
   $('dialog').close();render();
  }catch(error){
   $('extraEditorNotice').textContent=error.message;
  }finally{saving=false}
 };
 $('dialog').showModal();
}
function upsert(items,id,data){
 const recordId=id||extraCreatedId;
 const index=items.findIndex(item=>item.id===recordId);
 if(recordId&&index<0)throw Error('This record was removed while you were editing it. Close this dialog to see the current workspace.');
 if(index<0){extraCreatedId=uid();items.push({...data,id:extraCreatedId})}else items[index]={...items[index],...data};
 return true;
}
async function extraAction(action){
 const [mode,id]=action.split('~');
 const [subjectId,unitId]=(id||'').split('/');
 const subject=extras.subjects.find(s=>s.id===subjectId);
 if(mode==='dietDay'){dietDay=id===dateKey(new Date())?'':id;render();return;}
 if(mode==='browserCopies')return downloadData(browserCopies(),'prep-desk-browser-copies.json');
 if(mode==='import'||mode==='importGuest'||mode==='importLegacy')return importLocal({importGuest:'guest',importLegacy:'legacy'}[mode]);
 if(mode==='sync')return sendWorkspace();
 if(mode==='export')return exportWorkspace();
 if(mode==='deleteWorkspace')return deleteWorkspace();
 if(mode==='clearGuest')return clearGuest();
 if(mode==='install'&&installPrompt){await installPrompt.prompt();installPrompt=null;render();return;}
 if(mode==='name')return extraEditor('Edit display name',input('Display name','title',extras.name),e=>{if(!e.title)return false;extras.name=e.title;return true});
 if(mode==='subject')return extraEditor(id?'Edit subject':'Add subject',input('Subject name','title',subject?.title),e=>e.title&&upsert(extras.subjects,id,{title:e.title,...(id?{}:{units:[]})}));
 if(mode==='exam'){
  if(!extras.subjects.length){
   extraEditor('Add subject for your exam',input('Subject name','title'),entry=>entry.title&&upsert(extras.subjects,null,{title:entry.title,units:[]}));
   const createSubject=submitForm;
   submitForm=async()=>{await createSubject();if(!$('dialog').open)extraAction('exam')};
   return;
  }
  const x=extras.exams.find(x=>x.id===id)||{};
  return extraEditor(id?'Edit exam':'Add exam',menu('Subject','subject',extras.subjects.map(s=>[s.id,s.title]),x.subject)+input('Exam date','date',x.date,'required type="date"')+
   input('Start time','time',x.time,'type="time"')+input('Venue (optional)','location',x.location,'maxlength="100"'),e=>{
    if(!extras.subjects.some(s=>s.id===e.subject))throw Error('This subject was removed while you were editing. Close this dialog and select another subject.');
    return upsert(extras.exams,id,e);
   });
 }
 if(mode==='unit'||mode==='editUnit'){
  if(!subject)return;
  const unit=subject.units.find(u=>u.id===unitId);
  return extraEditor(unit?'Edit syllabus item':'Add syllabus item',input('Unit or topic','title',unit?.title,'required maxlength="100" placeholder="Unit 3 — Normalization"')+
   '<label>Notes (optional)<textarea name="notes" maxlength="2000">'+esc(unit?.notes)+'</textarea></label>',
   e=>{
    const current=extras.subjects.find(s=>s.id===subjectId);
    if(!current)throw Error('This subject was removed while you were editing it.');
    return e.title&&upsert(current.units,unitId,{...e,done:current.units.find(u=>u.id===unitId)?.done||false});
   });
 }
 if(mode==='meal'){
  const meal=extras.meals.find(m=>m.id===id)||{}, date=dietDay||dateKey(new Date());
  const recent=[...new Set([...extras.meals].reverse().filter(m=>/^\d+$/.test(m.food)&&foods[Number(m.food)]).map(m=>String(Number(m.food))))].slice(0,5);
  extraEditor(id?'Edit food':'Add food',menu('Meal','group',groups.map(g=>[g,g]),meal.group)+input('Date','date',meal.date||date,'required type="date" max="'+dateKey(new Date())+'"')+
   input('Find a food','foodSearch','','type="search" placeholder="Search rice, dal, paneer…" autocomplete="off"')+
   (recent.length?'<div class="recent-foods"><span>Recent foods</span>'+recent.map(food=>'<button type="button" class="plain" data-recent-food="'+food+'">'+esc(foods[Number(food)].slice(0,2).join(' · '))+'</button>').join('')+'</div>':'')+
   menu('Food','food',[['','Select food'],...foods.map((f,i)=>[i,f[0]+' · '+f[1]]),...(meal.food&&meal.food!=='custom'&&!foods.some((_,i)=>String(i)===meal.food)?[[meal.food,meal.title+' · '+meal.serving]]:[]),['custom','Custom food']],meal.food)+
   input('Number of servings','quantity',meal.quantity||1,'required type="number" min="0.01" max="10000" step="any"')+
   '<div id="customMacros">'+input('Food name','title',meal.title)+input('Serving size','serving',meal.serving,'required maxlength="100" placeholder="100 g or 1 bowl"')+
   ['Calories (kcal)','Protein (g)','Carbs (g)','Fat (g)'].map((n,i)=>input(n+' per serving','n'+i,meal.nutrients?.[i],'required type="number" min="0" step="any" max="10000"')).join('')+'</div><p id="mealPreview" aria-live="polite"></p>',e=>{
    if(!e.food)return false;
    const snapshot=id&&e.food===meal.food?[meal.title,meal.serving,...meal.nutrients]:null;
    const [name,serving,...nutrients]=e.food==='custom'?[e.title,e.serving,...[0,1,2,3].map(i=>Number(e['n'+i]))]:snapshot||foods[Number(e.food)]||[];
    if(!name||!serving)return false;
    dietDay=e.date===dateKey(new Date())?'':e.date;
    return upsert(extras.meals,id,{date:e.date,group:e.group,food:e.food,title:name,serving,nutrients,quantity:Number(e.quantity)});
   });
  const form=$('form'), fields=$('fields');
  const preview=()=>{
   const food=form.elements.food.value, custom=food==='custom';
   $('customMacros').hidden=!custom;
   $('customMacros').querySelectorAll('input').forEach(i=>i.disabled=!custom);
   const nutrients=custom?[0,1,2,3].map(i=>Number(form.elements['n'+i].value)):id&&food===meal.food?meal.nutrients:foods[food]?.slice(2);
   $('mealPreview').textContent=nutrients?macros(nutrients.map(n=>n*Number(form.elements.quantity.value))):'Choose a food to calculate nutrition.';
  };
  form.elements.food.required=true;
  const options=Array.from(form.elements.food.options).map(option=>({value:option.value,label:option.textContent}));
  const filterFoods=()=>{
   const selected=form.elements.food.value, query=form.elements.foodSearch.value.trim().toLowerCase();
   form.elements.food.innerHTML=options.filter(option=>!option.value||option.value==='custom'||option.value===selected||option.label.toLowerCase().includes(query))
    .map(option=>'<option value="'+esc(option.value)+'" '+(option.value===selected?'selected':'')+'>'+esc(option.label)+'</option>').join('');
  };
  fields.oninput=event=>{if(event.target.name==='foodSearch')filterFoods();preview()};
  fields.onclick=event=>{
   const recent=event.target.closest('[data-recent-food]');if(!recent)return;
   form.elements.foodSearch.value='';filterFoods();form.elements.food.value=recent.dataset.recentFood;preview();
  };
  preview();return;
 }
 if(mode.startsWith('remove')&&confirm(mode==='removeSubject'?'Remove this subject, its syllabus and its exam dates?':'Remove this entry?')){
  if(mode==='removeSubject'){extras.subjects=extras.subjects.filter(s=>s.id!==id);extras.exams=extras.exams.filter(x=>x.subject!==id)}
  if(mode==='removeExam')extras.exams=extras.exams.filter(x=>x.id!==id);
  if(mode==='removeUnit'&&subject)subject.units=subject.units.filter(u=>u.id!==unitId);
  if(mode==='removeMeal')extras.meals=extras.meals.filter(m=>m.id!==id);
  saveExtras();render();
 }
}
document.addEventListener('change',e=>{
 const el=e.target;
 if(el.id==='dietDate'&&el.value&&el.validity.valid){dietDay=el.value===dateKey(new Date())?'':el.value;render()}
 if(el.matches('[data-unit]')){
  const unit=extras.subjects.find(s=>s.id===el.dataset.subject)?.units.find(u=>u.id===el.dataset.unit);
  if(!unit)return;
  unit.done=el.checked;saveExtras();
  render();
  document.querySelector('[data-unit="'+CSS.escape(unit.id)+'"]')?.focus();
 }
});
