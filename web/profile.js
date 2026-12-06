const profileGoals=['Build muscle','Maintain fitness','Improve endurance','Manage weight'];
const activityLevels=['Sedentary','Lightly active','Moderately active','Very active'];
const profileUnits=()=>extras.profileOptions||{};
function displayWeight(kg){const unit=profileUnits().weightUnit||'kg';return Number((unit==='lb'?kg*2.20462262:kg).toFixed(1))+' '+unit}
function profileSelect(label,name,values,current){
 return '<label>'+label+'<select name="'+name+'">'+values.map(v=>{const [key,title]=Array.isArray(v)?v:[v,v];return '<option value="'+esc(key)+'" '+(String(key)===String(current)?'selected':'')+'>'+esc(title)+'</option>'}).join('')+'</select></label>';
}
function profileAge(value){
 if(!value)return '';const now=new Date(),dob=new Date(value+'T00:00:00');
 return (now.getFullYear()-dob.getFullYear()-Number(now.getMonth()<dob.getMonth()||now.getMonth()===dob.getMonth()&&now.getDate()<dob.getDate()))+' years';
}
function profilePersonal(){
 const info=extras.personal||{},unit=profileUnits().heightUnit||'cm',weight=sortedWeights()[0],factor=unit==='in'?2.54:1;
 return '<section><h2>Personal details</h2>'+input('Name','name',extras.name,'maxlength="100" autocomplete="name"')+'<label>Date of birth<span class="profile-pair"><input name="birth" type="date" max="'+dateKey(new Date())+'" value="'+esc(info.birth)+'"><small id="profileAge">'+profileAge(info.birth)+'</small></span></label>'+input('Height ('+unit+')','height',info.cm?Number((info.cm/factor).toFixed(2)):'','type="number" min="0.1" max="'+Math.floor(300/factor*100)/100+'" step="any"')+'</section><section><h2>Fitness profile</h2>'+profileSelect('Activity level','level',[['','Choose level'],...activityLevels],info.level)+'<label>Latest weight<output>'+(weight?displayWeight(weight.kg):'No entries yet')+'</output></label>'+profileSelect('Goal','goal',[['','Choose goal'],...profileGoals],extras.fitnessGoal)+'<a href="#fitness/goals">Manage in Fitness →</a></section>';
}
function profilePreferences(){
 const pref=profileUnits(),daily=growthView().focusSettings?.dailyTargetMinutes||120;
 const times=(ns,val,format)=>[...new Set([...ns,val])].sort((a,b)=>a-b).map(n=>[n,format(n)]);
 return '<section><h2>Appearance &amp; units</h2>'+profileSelect('Theme','theme',[['system','System'],['light','Light'],['dark','Dark']],readLocal(themeKey,'system'))+profileSelect('Weight unit','weightUnit',['kg','lb'],pref.weightUnit)+profileSelect('Height unit','heightUnit',['cm','in'],pref.heightUnit)+'</section><section><h2>Focus defaults</h2>'+profileSelect('Session duration','minutes',times([5,10,15,25,45,60],groveDefaultDuration(),n=>n+' minutes'),groveDefaultDuration())+profileSelect('Daily focus goal','daily',times([30,60,120,240,360,480],daily,ffTimeLabel),daily)+'<label class="motivation-toggle">Motivation text<input type="checkbox" name="motivation" role="switch" '+((pref.motivation??true)?'checked':'')+'></label></section>';
}
function renderDeskProfile(){
 const sub=location.hash.split('/')[1]||'personal',account=sub==='account',prefs=sub==='preferences';
 const tabs=['Personal','Preferences','Account'].map(n=>'<a href="#profile/'+n.toLowerCase()+'" '+(n.toLowerCase()===sub?'aria-current="page"':'')+'>'+n+'</a>').join('');
 const accountView='<section><h2>Sign-in</h2><label>Account<output>'+(guestMode?'Guest workspace':'Signed in with ChatGPT')+'</output></label><a href="'+(guestMode?'/welcome.html':'/signout-with-chatgpt?return_to=%2F')+'">'+(guestMode?'Sign-in options':'Sign out')+' →</a></section><section><h2>Your data</h2>'+extraBtn('Export data →','export')+(guestMode?extraBtn('Clear guest data →','clearGuest'):extraBtn('Delete workspace →','deleteWorkspace'))+'<a href="#profile/details">Privacy, recovery &amp; installation →</a></section>';
 $('view').innerHTML='<div class="desk-profile"><h1>Profile</h1><nav class="fitness-tabs" aria-label="Profile sections">'+tabs+'</nav><form id="deskProfileForm"><div class="profile-spread">'+(account?accountView:prefs?profilePreferences():profilePersonal())+'</div>'+(!account?'<button class="fitness-submit">Save '+(prefs?'preferences':'changes')+'</button>':'')+'<p role="status" id="profileNotice"></p></form></div>';
 const form=$('deskProfileForm'),owner=currentTimerKey(),baseline=JSON.stringify([extras.personal,extras.profileOptions,extras.fitnessGoal,extras.name,growthView().focusSettings]);
 if(form.elements.birth)form.elements.birth.oninput=e=>{$('profileAge').textContent=profileAge(e.target.value)};
 form.onsubmit=async e=>{
  e.preventDefault();if(account||e.submitter.disabled)return;const button=e.submitter;button.disabled=true;
  try{
   if(owner!==currentTimerKey()||blocked||conflict||deleting||baseline!==JSON.stringify([extras.personal,extras.profileOptions,extras.fitnessGoal,extras.name,growthView().focusSettings]))throw Error('Workspace changed. Reopen this tab before saving.');
   const v=Object.fromEntries(new FormData(form)),next=structuredClone(extras),g=structuredClone(growthView());
   if(prefs){next.profileOptions={weightUnit:v.weightUnit,heightUnit:v.heightUnit,motivation:!!v.motivation};g.focusSettings={dailyTargetMinutes:Number(v.daily),breakMinutes:g.focusSettings?.breakMinutes??5}}
   else{next.name=v.name.trim();const cm=v.height?(Number(v.height)*(profileUnits().heightUnit==='in'?2.54:1)):null;
    next.personal={birth:v.birth,level:v.level,cm:form.elements.height.value===form.elements.height.defaultValue?(extras.personal?.cm??null):cm};
    if(v.goal)next.fitnessGoal=v.goal;else delete next.fitnessGoal}
   const ok=workspaceWrite(extraKey,next,prefs?{[growthKey]:g}:{});
   if(!ok||!await workspaceSettled()||blocked||conflict||owner!==currentTimerKey())throw Error('Review workspace sync before retrying.');
   Object.assign(extras,next);if(!next.fitnessGoal)delete extras.fitnessGoal;
   if(prefs){Object.assign(growth,g);if(!writeLocal(themeKey,v.theme)||!writeLocal('prep-desk:focus-default',Number(v.minutes)))throw Error('Browser preferences could not be saved.');applyTheme();if(!focusView().active)duration=Number(v.minutes)}
   render();if($('profileNotice'))$('profileNotice').textContent='Saved.';
  }catch(error){if($('profileNotice'))$('profileNotice').textContent=error.message}finally{button.disabled=false}
 };
}
