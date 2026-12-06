// Setup only organizes the canonical growth dataset after an explicit choice.
// Merely opening Today never migrates or writes a workspace.
function onboardingScope(){return draftOwner+':'+remote.generation}
function onboardingKey(){return 'prep-desk:onboarding:v1:'+onboardingScope()}
function onboardingHasRecords(){
 return Object.keys(workspaceEntries).length>0;
}
function onboardingChoices(){
 const labels={student:['Studying','Exams and learning'],work:['Work','Projects and career'],activities:['Activities','Personal interests and routines'],nutrition:['Nutrition','Your meal journal']};
 return growthView().workspaces.filter(w=>labels[w.kind]).map(w=>'<label class="onboarding-choice"><input type="checkbox" name="area" value="'+esc(w.id)+'" aria-labelledby="onboarding-'+esc(w.id)+'-label" aria-describedby="onboarding-'+esc(w.id)+'-help"'+(w.enabled?' checked':'')+'><span><strong id="onboarding-'+esc(w.id)+'-label">'+labels[w.kind][0]+'</strong><small id="onboarding-'+esc(w.id)+'-help">'+labels[w.kind][1]+'</small></span></label>').join('');
}
function dismissOnboarding(){writeLocal(onboardingKey(),true);$('deskOnboarding')?.remove()}
function openOnboardingChoices(section){
 section.dataset.step='choices';
 section.innerHTML='<div class="onboarding-heading"><div><span class="eyebrow">A desk for your everyday</span><h2 id="onboardingTitle">Make this desk yours</h2><p>Choose any areas that fit. Today, Focus and Planner are always available.</p></div></div><form id="onboardingForm"><fieldset><legend>What would you like to make room for? <span>Choose more than one, or keep it simple.</span></legend><div class="onboarding-choices">'+onboardingChoices()+'</div></fieldset><p class="onboarding-note">You can rename, hide or add areas later. No example tasks or goals are added.</p><p id="onboardingNotice" role="status"></p><div class="onboarding-actions"><button type="submit" class="primary">Save areas</button><button type="button" class="plain" data-onboarding-skip>Skip setup</button></div></form>';
 const openedScope=onboardingScope();
 section.querySelector('[data-onboarding-skip]').onclick=dismissOnboarding;
 $('onboardingForm').onsubmit=async event=>{
  event.preventDefault();const button=event.submitter||section.querySelector('[type=submit]');if(button.disabled)return;
  const notice=$('onboardingNotice');button.disabled=true;
  try{
   if(openedScope!==onboardingScope()||blocked||conflict||deleting)throw Error('Your workspace changed. Reload to reconnect before choosing areas.');
   const selected=new Set(new FormData(event.currentTarget).getAll('area')),next=structuredClone(growthView());
   for(const area of next.workspaces)if(area.kind!=='custom')area.enabled=selected.has(area.id);
   if(!validGrowth(next))throw Error('Please check your workspace choices.');
   const staged=workspaceWrite(growthKey,next);
   if(staged||same(workspaceEntries[growthKey],next))Object.assign(growth,structuredClone(next));
   const settled=await workspaceSettled();
   if(!staged||!settled||conflict||blocked||openedScope!==onboardingScope())throw Error('Your choices could not be fully saved. Keep this page open and retry Save areas.');
   writeLocal(onboardingKey(),true);
   section.dataset.step='saved';
   section.innerHTML='<div class="onboarding-saved"><p id="onboardingTitle" role="status">Your areas are ready. Choose one small next step.</p><div class="onboarding-actions"><a class="button-link" href="#goals">Create a goal</a><a class="button-link" href="#queue">Plan a task</a><button type="button" class="plain" data-onboarding-done>Done</button></div></div>';
   section.querySelector('[data-onboarding-done]').onclick=()=>section.remove();
   render();
  }catch(error){notice.textContent=error.message}
  finally{button.disabled=false}
 };
}
function renderOnboarding(){
 const current=$('deskOnboarding'),route=location.hash.slice(1).split('/')[0]||'dashboard';
 if(!['dashboard','today'].includes(route)||!remote||deleting){current?.remove();return}
 const owner=onboardingScope();
 if(current?.dataset.owner===owner)return;
 current?.remove();
 if(readLocal(onboardingKey(),false)===true)return;
 const section=document.createElement('section');section.id='deskOnboarding';section.className='desk-onboarding';section.dataset.owner=owner;section.setAttribute('aria-labelledby','onboardingTitle');
 $('view').before(section);
 if(onboardingHasRecords()){
  section.dataset.step='invitation';section.innerHTML='<div class="onboarding-invitation"><div><h2 id="onboardingTitle">A desk that fits your life</h2><p>Organize your areas around what matters to you. Your records stay in place.</p></div><div class="onboarding-actions"><button type="button" class="plain pd-btn pd-btn--secondary pd-btn--sm" data-onboarding-open>Choose areas</button><button type="button" class="plain pd-btn pd-btn--quiet pd-btn--sm" data-onboarding-skip aria-label="Dismiss workspace invitation">Dismiss</button></div></div>';
  section.querySelector('[data-onboarding-open]').onclick=()=>openOnboardingChoices(section);
  section.querySelector('[data-onboarding-skip]').onclick=dismissOnboarding;
 }else {
  section.dataset.step='welcome';
  section.innerHTML='<div class="onboarding-invitation"><div><h2 id="onboardingTitle">Make this desk yours</h2><p>Choose areas for studying, work or everyday life. You can also start with a task below.</p></div><div class="onboarding-actions"><button type="button" class="plain pd-btn pd-btn--secondary pd-btn--sm" data-onboarding-open>Choose areas</button><button type="button" class="plain" data-onboarding-skip>Skip setup</button></div></div>';
  section.querySelector('[data-onboarding-open]').onclick=()=>openOnboardingChoices(section);
  section.querySelector('[data-onboarding-skip]').onclick=dismissOnboarding;
 }
}
window.addEventListener('workspacechange',renderOnboarding);
window.addEventListener('hashchange',renderOnboarding);
renderOnboarding();
