const growthKey='prep-desk-growth-v3';
const growth=workspaceModel(growthKey,growthDefaults(workspaceEntries));
const growthView=()=>workspaceEntries[growthKey]?growth:growthDefaults(workspaceEntries);
const growthAction=(label,action,id='',primary=false)=>'<button type="button" class="'+(primary?'primary':'plain')+'" data-growth="'+action+'" data-growth-id="'+esc(id)+'">'+label+'</button>';
function growthOptions(items,selected,empty){return '<option value="">'+esc(empty)+'</option>'+items.map(item=>'<option value="'+esc(item.id)+'"'+(selected===item.id?' selected':'')+'>'+esc(item.name)+'</option>').join('')}
function growthField(label,name,value,attributes=''){return '<label>'+esc(label)+'<input name="'+name+'" value="'+esc(value)+'" enterkeyhint="next" '+attributes+'></label>'}
function growthProgress(goal){
 if(goal.mode==='tasks'){
  const {completed,total,missing,percent}=growthLeafProgress(goal);
  return {percent,label:completed+' / '+total+' linked tasks completed',note:missing?missing+' linked '+(missing===1?'task is':'tasks are')+' unavailable. Removed tasks do not count as completed.':'Only explicit leaf task completion counts toward this goal.'};
 }
 const percent=goal.mode==='target'?Math.min(100,goal.target>0?goal.progress/goal.target*100:0):goal.progress;
 return {percent,label:goal.mode==='target'?goal.progress+' / '+goal.target+' '+goal.unit:goal.progress+'% · Updated by you',note:goal.mode==='target'?'Progress entered by you in '+goal.unit+'.':'Progress entered by you.'};
}
function renderGrowth(){
 const route=location.hash.slice(1).split('/')[0];
 if(!['goals','spaces'].includes(route))return false;
 const data=growthView();
 if(route==='goals'&&location.hash.slice(1).split('/')[1]){growthRenderDetail(location.hash.slice(1).split('/')[1]);return true}
 if(route==='spaces'){
  $('view').innerHTML='<div class="heading"><div><span class="eyebrow">Workspace preferences</span><h1>Your workspaces</h1><p>Choose the areas you use. Hiding an area keeps every record.</p></div>'+growthAction('Add workspace','addWorkspace','',true)+'</div><div class="growth-settings"><section class="growth-areas" aria-labelledby="growthAreasTitle"><div class="growth-preferences-heading"><div><h2 id="growthAreasTitle">Arrange your desk</h2><p>'+data.workspaces.filter(w=>w.enabled).length+' visible · Use Move up to change the order.</p></div></div><div class="growth-workspaces">'+[...data.workspaces].sort((a,b)=>a.order-b.order).map((w,i)=>'<div class="growth-workspace-row"><div class="growth-workspace-mark" aria-hidden="true">'+groveIcon(w.kind==='nutrition'?'diet':w.kind==='student'?'exams':w.kind==='work'?'interviews':'planner')+'</div><div class="grow"><h3>'+esc(w.name)+'</h3><small>'+esc(w.kind==='custom'?'Goals and shared planning':w.kind==='student'?'Subjects, exams and revision':w.kind==='nutrition'?'Meals and your food journal':w.kind==='work'?'Projects and career preparation':'Personal interests and shared planning')+'</small></div><span class="growth-badge">'+(w.enabled?'Visible':'Hidden')+'</span><div class="growth-row-actions">'+growthAction(w.enabled?'Hide':'Enable','toggleWorkspace',w.id)+growthAction('Rename','renameWorkspace',w.id)+(i?growthAction('Move up','upWorkspace',w.id):'')+'</div></div>').join('')+'</div></section><aside class="growth-help"><span class="eyebrow">Always at hand</span><h2>One shared desk.</h2><p>Today, Focus, Goals, Planner, Practice Library and Insights work across all your areas.</p><p>Find Exams, Interviews and Diet in More, even when their area is hidden.</p><a class="button-link" href="#settings">Account &amp; app settings '+groveIcon('arrow')+'</a></aside><section class="growth-categories" aria-labelledby="growthCategoriesTitle"><div class="section-heading"><h2 id="growthCategoriesTitle">Your categories</h2>'+growthAction('Add category','addCategory')+'</div><p>Labels shared by your tasks and goals.</p><div class="growth-category-list">'+data.categories.map(c=>'<div class="row"><span class="grow">'+esc(c.name)+'</span>'+growthAction('Rename','renameCategory',c.id)+'</div>').join('')+'</div></section></div>';
 }else{
  const active=data.goals.filter(goal=>goal.status==='active');
  const completed=data.goals.filter(goal=>goal.status==='completed');
  const goalRow=goal=>{
   const progress=growthProgress(goal),workspace=data.workspaces.find(w=>w.id===goal.workspaceId),category=data.categories.find(c=>c.id===goal.categoryId);
   return '<article class="growth-goal'+(goal.status==='completed'?' growth-goal-completed':'')+'"><div class="growth-goal-body"><div class="growth-goal-meta"><span>'+esc(workspace?.name||'Personal goal')+'</span><span class="growth-badge">'+(goal.status==='completed'?'Completed':'Active')+'</span></div><h2><a href="#goals/'+esc(goal.id)+'">'+esc(goal.title)+'</a></h2>'+(goal.description?'<p class="growth-goal-description">'+esc(goal.description)+'</p>':'')+'<div class="growth-goal-details">'+(category?'<span>'+esc(category.name)+'</span>':'')+(goal.deadline?'<span>Due '+esc(workDate(goal.deadline))+'</span>':'<span>No deadline</span>')+'</div></div><div class="growth-goal-progress"><div class="section-heading"><strong>'+esc(progress.label)+'</strong><span>'+Math.round(progress.percent)+'%</span></div><progress max="100" value="'+progress.percent+'" aria-label="'+esc(goal.title)+' progress"></progress><p>'+esc(progress.note)+'</p></div><div class="growth-row-actions">'+growthAction('Edit','editGoal',goal.id)+growthAction(goal.status==='completed'?'Reopen':'Mark complete','completeGoal',goal.id)+growthAction('Delete','deleteGoal',goal.id)+'</div></article>';
  };
  $('view').innerHTML='<div class="heading"><div><span class="eyebrow">A little direction</span><h1>Goals</h1><p>Choose an outcome worth making time for. Track it in a way that fits.</p></div>'+growthAction('Add goal','addGoal','',true)+'</div><div class="growth-goal-summary"><div><strong>'+active.length+'</strong> active '+(active.length===1?'goal':'goals')+'<span>'+completed.length+' completed</span></div><a href="#spaces">Manage workspaces '+groveIcon('arrow')+'</a></div>'+(data.goals.length?'<div class="growth-goal-grid">'+active.map(goalRow).join('')+(completed.length?'<section class="growth-completed-goals" aria-label="Completed goals"><h2 class="growth-list-heading">Completed · '+completed.length+'</h2>'+completed.map(goalRow).join('')+'</section>':'')+'</div>':'<section class="growth-empty"><div class="growth-empty-symbol" aria-hidden="true">'+groveIcon('check')+'</div><div><span class="eyebrow">Start with one intention</span><h2>What would you like to make room for?</h2><p>Finish a book, practise a skill or move a personal project forward. Start with a goal; add tasks when you need them.</p>'+growthAction('Create your first goal','addGoal','',true)+'<small>No workspace or category required.</small></div></section><div class="growth-goal-methods"><h2>Three ways to see progress</h2><span><strong>By you</strong> Update a percentage.</span><span><strong>A target</strong> Count pages, km or sessions.</span><span><strong>Linked tasks</strong> Complete tasks in Planner.</span></div>');
 }
 return true;
}
function growthEditor(title,fields,mutate){
 const openedGeneration=remote.generation,returnFocus=document.activeElement,baseGrowth=structuredClone(growthView()),baseCore=structuredClone(state);
 let expectedGrowth=JSON.stringify(growthView()),expectedCore=JSON.stringify(state);
 $('fields').oninput=null;$('fields').onclick=null;
 $('formTitle').textContent=title;
 $('fields').innerHTML=fields+'<p id="growthNotice" role="status"></p><button type="button" class="plain" id="growthDownload" hidden>Download draft</button>';
 $('growthDownload').onclick=()=>downloadData(workspaceEntries,'prep-desk-draft.json');
 let saving=false;
 submitForm=async()=>{
  if(saving)return;saving=true;
  try{
   if(remote.generation!==openedGeneration||blocked||conflict||deleting)throw Error('Your workspace changed. Close this dialog and reconnect before saving.');
   if(JSON.stringify(growthView())!==expectedGrowth||JSON.stringify(state)!==expectedCore)throw Error('Your workspace changed while this editor was open. Close and reopen it to use the latest values.');
   const values=new FormData($('form')),next=structuredClone(baseGrowth),nextCore=structuredClone(baseCore);
   mutate(next,values,nextCore);
   if(!validGrowth(next))throw Error('Please check your entries. Names, progress and targets must be valid.');
   const coreChanged=JSON.stringify(nextCore)!==JSON.stringify(state);
   const staged=coreChanged?workspaceWrite(key,nextCore,{[growthKey]:next}):workspaceWrite(growthKey,next);
   if(coreChanged&&(staged||same(workspaceEntries[key],nextCore)))Object.assign(state,structuredClone(nextCore));
   if(staged||same(workspaceEntries[growthKey],next))Object.assign(growth,structuredClone(next));
   expectedGrowth=JSON.stringify(growthView());expectedCore=JSON.stringify(state);
   const settled=await workspaceSettled();
   if(!staged||!settled||conflict||blocked||deleting||remote.generation!==openedGeneration){$('growthNotice').textContent='This edit could not be fully saved. Keep this dialog open, download your draft, or retry Save.';$('growthDownload').hidden=false;return}
   $('dialog').close();render();
   const focusTarget=returnFocus?.dataset?.growthId;
   const restored=focusTarget?Array.from($('view').querySelectorAll('[data-growth-id]')).find(el=>el.dataset.growthId===focusTarget):null;
   if(restored)for(let ancestor=restored.parentElement;ancestor;ancestor=ancestor.parentElement)if(ancestor.tagName==='DETAILS')ancestor.open=true;
   (restored||$('view').querySelector('h1'))?.focus();
   if($('goalDetailNotice'))$('goalDetailNotice').textContent='Saved.';
  }catch(error){$('growthNotice').textContent=error.message}
  finally{saving=false}
 };
 $('dialog').showModal();
}
function growthGoalEditor(id){
 const data=growthView(),goal=data.goals.find(g=>g.id===id)||{id:uid(),title:'',description:'',workspaceId:null,categoryId:null,mode:'manual',target:100,unit:'',progress:0,deadline:'',status:'active',taskRefs:[]};
 const fields=growthField('Goal title','title',goal.title,'required maxlength="140"')+'<label>Description<textarea name="description" maxlength="4000">'+esc(goal.description)+'</textarea></label><div class="form-columns"><label>Workspace (optional)<select name="workspaceId">'+growthOptions(data.workspaces,goal.workspaceId,'No workspace')+'</select></label><label>Category (optional)<select name="categoryId">'+growthOptions(data.categories,goal.categoryId,'No category')+'</select></label></div><label>Track progress<select name="mode" id="growthMode">'+[['manual','Manual percentage'],['target','A measurable target'],['tasks','Linked tasks']].map(([value,label])=>'<option value="'+value+'"'+(goal.mode===value?' selected':'')+'>'+label+'</option>').join('')+'</select></label><div data-growth-mode="manual target" class="form-columns">'+growthField('Current progress','progress',goal.progress,'type="number" min="0" max="1000000000" step="any" required')+'<div data-growth-mode="target">'+growthField('Target','target',goal.target||100,'type="number" min="0.000001" max="1000000000" step="any" required')+'</div></div><div data-growth-mode="target">'+growthField('Unit','unit',goal.unit,'maxlength="40" placeholder="e.g. pages, km, sessions"')+'</div><fieldset data-growth-mode="tasks" class="growth-task-picker"><legend>Link existing planner tasks</legend><p>Removed tasks are unavailable, never automatically completed.</p>'+state.queue.map(task=>'<label class="check"><input type="checkbox" name="taskRef" value="'+esc(task.id)+'"'+(goal.taskRefs.some(ref=>ref.id===task.id)?' checked':'')+'>'+esc(task.title)+'</label>').join('')+(!state.queue.length?'<p>Add a task in Planner to link it here.</p>':'')+'</fieldset>'+growthField('Deadline (optional)','deadline',goal.deadline,'type="date"')+'<label>Status<select name="status"><option value="active"'+(goal.status==='active'?' selected':'')+'>Active</option><option value="completed"'+(goal.status==='completed'?' selected':'')+'>Completed</option></select></label>';
 growthEditor(id?'Edit goal':'Add goal',fields,(next,values)=>{
  if(id&&!next.goals.some(g=>g.id===id))throw Error('This goal was removed while you were editing it. Close this dialog to refresh.');
  const mode=values.get('mode'),previous=next.goals.find(g=>g.id===id)||goal;
  const taskRefs=mode==='tasks'?[...values.getAll('taskRef').map(taskId=>previous.taskRefs.find(ref=>ref.id===taskId)||{collection:'queue',id:taskId,status:'open',title:state.queue.find(task=>task.id===taskId)?.title||''}),...previous.taskRefs.filter(ref=>(!state.queue.some(task=>task.id===ref.id)||ref.status==='completed')&&!values.getAll('taskRef').includes(ref.id))]:previous.taskRefs;
  for(const ref of taskRefs)if(ref.parentId&&!taskRefs.some(p=>p.id===ref.parentId))delete ref.parentId;
  const record={...previous,title:values.get('title').trim(),description:values.get('description').trim(),workspaceId:values.get('workspaceId')||null,categoryId:values.get('categoryId')||null,mode,target:Number(values.get('target')??previous.target),unit:(values.get('unit')??previous.unit).trim(),progress:Number(values.get('progress')??previous.progress),deadline:values.get('deadline'),status:values.get('status'),taskRefs};
  const index=next.goals.findIndex(g=>g.id===record.id);if(index>=0)next.goals[index]=record;else next.goals.push(record);
 });
 const updateMode=()=>{const mode=$('growthMode').value;for(const field of $('fields').querySelectorAll('[data-growth-mode]'))field.hidden=!field.dataset.growthMode.split(' ').includes(mode);for(const input of $('fields').querySelectorAll('[data-growth-mode] input'))input.disabled=Boolean(input.closest('[hidden]'));$('fields').querySelector('[name=progress]').max=mode==='manual'?'100':'1000000000'};
 $('growthMode').onchange=updateMode;updateMode();
}
document.addEventListener('click',event=>{
 const button=event.target.closest('[data-growth]');if(!button||deleting)return;
 const {growth:action,growthId:id}=button.dataset;
 if(action==='addGoal'||action==='editGoal'){growthGoalEditor(id);return}
 const data=growthView();
 if(['addWorkspace','renameWorkspace','addCategory','renameCategory'].includes(action)){
  const category=action.includes('Category'),items=category?data.categories:data.workspaces,record=items.find(r=>r.id===id),createdId=uid();
  growthEditor((record?'Rename ':'Add ')+(category?'category':'workspace'),growthField('Name','name',record?.name||'','required maxlength="80"'),(next,values)=>{
   const list=category?next.categories:next.workspaces,name=values.get('name').trim();
   if(!name)throw Error('Enter a name.');
   if(list.some(item=>item.id!==(id||createdId)&&item.name.toLowerCase()===name.toLowerCase()))throw Error('Choose a name that is not already in use.');
   if(category&&record&&name!==record.name&&[...state.queue,...state.logs].some(item=>item.type===record.name))throw Error('This category is used by existing tasks or activity. Keep its current name to preserve those records. You can add a new category instead.');
   if(id){const current=list.find(r=>r.id===id);if(!current)throw Error('This item was removed. Close this dialog to refresh.');current.name=name}
   else {const existing=list.find(item=>item.id===createdId);if(existing)existing.name=name;else list.push(category?{id:createdId,name,parentId:null}:{id:createdId,name,kind:'custom',enabled:true,order:list.length})}
  });return;
 }
 const record=(action.includes('Workspace')?data.workspaces:data.goals).find(r=>r.id===id);if(!record)return;
 if(action==='deleteGoal'){
  growthEditor('Delete goal','<p>Delete <strong>'+esc(record.title)+'</strong>? Your planner tasks and activity history stay in place.</p>',next=>{next.goals=next.goals.filter(g=>g.id!==id)});return;
 }
 const title=action==='toggleWorkspace'?(record.enabled?'Hide workspace':'Enable workspace'):action==='upWorkspace'?'Move workspace up':record.status==='completed'?'Reopen goal':'Complete goal';
 growthEditor(title,'<p>'+esc(record.name||record.title)+'</p>'+(action==='toggleWorkspace'?'<p>Existing records remain accessible through your universal tools and More.</p>':''),next=>{
  const target=(action.includes('Workspace')?next.workspaces:next.goals).find(r=>r.id===id);if(!target)throw Error('This item was removed. Close this dialog to refresh.');
  if(action==='toggleWorkspace')target.enabled=!target.enabled;
  else if(action==='upWorkspace'){const sorted=[...next.workspaces].sort((a,b)=>a.order-b.order),index=sorted.findIndex(w=>w.id===id);if(index>0)[sorted[index-1],sorted[index]]=[sorted[index],sorted[index-1]];sorted.forEach((w,i)=>w.order=i)}
  else if(action==='completeGoal')target.status=target.status==='completed'?'active':'completed';
 });
});
// The task form chooses a primary goal explicitly; legacy multiple associations remain visible until changed.
function growthTaskGoalOptions(taskId){
 const goals=growthView().goals,selected=goals.filter(g=>g.taskRefs.some(r=>r.id===taskId));
 return '<option value="">No goal</option>'+goals.map(g=>'<option value="'+esc(g.id)+'"'+(selected[0]?.id===g.id?' selected':'')+'>'+esc(g.title)+(selected.some(s=>s.id===g.id)?' · linked':'')+'</option>').join('');
}
function growthApplyTaskGoal(taskId,goalId){
 if(goalId===undefined)return;
 const data=growthView(),target=data.goals.find(g=>g.id===goalId),task=state.queue.find(t=>t.id===taskId);
 if(goalId&&!target)throw Error('This goal is unavailable. Reopen the task to choose another goal.');
 if(!task)throw Error('This task is unavailable.');
 for(const goal of data.goals){
  if(goal.id===goalId)continue;
  goal.taskRefs=goal.taskRefs.filter(r=>r.id!==taskId||r.status==='completed');
  for(const ref of goal.taskRefs)if(ref.parentId&&!goal.taskRefs.some(p=>p.id===ref.parentId))delete ref.parentId;
 }
 if(target&&!target.taskRefs.some(r=>r.id===taskId))target.taskRefs.push({collection:'queue',id:taskId,title:task.title,status:'open'});
 Object.assign(growth,data);
}
function growthRenderDetail(id){
 const goal=growthView().goals.find(g=>g.id===id);
 if(!goal){$('view').innerHTML='<a href="#goals">All goals</a><h1 tabindex="-1">Goal unavailable</h1><p>This goal may have been removed. Your tasks and activity remain available.</p>';return}
 const progress=growthProgress(goal),milestones=goal.milestones||[],leaf=growthLeafProgress(goal),progressLabel=goal.mode==='tasks'?leaf.completed+' / '+leaf.total+' leaf tasks completed':progress.label;
 const taskRow=ref=>{
  const task=state.queue.find(t=>t.id===ref.id),children=goal.taskRefs.filter(r=>r.parentId===ref.id),done=ref.status==='completed';
  const label=task?.title||ref.title||'Unavailable task';
  const complete=task&&!children.length?'<button type="button" class="plain goal-complete-task" data-growth="detailCompleteTask" data-growth-id="'+esc(ref.id)+'" aria-label="Complete task" title="Complete '+esc(label)+'">✓</button>':'';
  const options='<details class="goal-actions-menu goal-task-options" name="goal-detail-options"><summary aria-label="Task options for '+esc(label)+'" title="Task options">⋯</summary><div>'+(task?growthAction('Edit task','detailEditTask',ref.id)+(!ref.parentId?growthAction('Add subtask','detailAddSubtask',ref.id):'')+growthAction('Delete task','detailDeleteTask',ref.id):'')+growthAction('Unlink','detailUnlinkTask',ref.id)+'</div></details>';
  return '<li class="goal-task'+(ref.parentId?' goal-subtask':'')+'"><div class="goal-task-body"><strong>'+esc(label)+'</strong><small>'+(done?'Completed':task?'Queue task · '+task.minutes+' min'+(task.deadline?' · Due '+esc(workDate(task.deadline)):''):'Unavailable · removed from queue')+'</small></div><div class="growth-row-actions">'+complete+options+'</div>'+(children.length?'<ul class="goal-tasks">'+children.map(taskRow).join('')+'</ul>':'')+'</li>';
 };
 const group=(title,milestone,index)=>{
  const top=goal.taskRefs.filter(r=>!r.parentId&&(r.milestoneId||'')===(milestone?.id||''));
  if(!milestone&&milestones.length&&!top.length)return '';
  const grouped=goal.taskRefs.filter(r=>top.some(t=>t.id===r.id||t.id===r.parentId)),summary=growthLeafProgress({taskRefs:grouped});
  return '<section class="goal-milestone"><div class="section-heading"><div class="goal-milestone-title">'+(milestone?'<span class="goal-milestone-number" aria-hidden="true">'+String(index+1).padStart(2,'0')+'</span>':'')+'<div><h2>'+esc(title)+'</h2><small>'+summary.completed+' / '+summary.total+' leaf tasks complete</small></div></div><div class="growth-row-actions">'+growthAction('Add task','detailAddTask',milestone?.id||'')+(milestone?'<details class="goal-actions-menu" name="goal-detail-options"><summary aria-label="Options for '+esc(title)+'">Milestone options</summary><div>'+growthAction('Rename milestone','detailRenameMilestone',milestone.id)+growthAction('Move up','detailUpMilestone',milestone.id)+growthAction('Move down','detailDownMilestone',milestone.id)+growthAction('Delete milestone','detailDeleteMilestone',milestone.id)+'</div></details>':'')+'</div></div><ul class="goal-tasks">'+top.map(taskRow).join('')+'</ul></section>';
 };
 $('view').innerHTML='<a href="#goals">← All goals</a><div class="heading"><div><span class="eyebrow">Goal detail</span><h1 tabindex="-1">'+esc(goal.title)+'</h1><p>'+esc(goal.description)+'</p></div>'+growthAction('Edit goal','editGoal',goal.id)+'</div><section class="goal-progress-summary" aria-label="Goal progress"><div><strong>'+esc(progressLabel)+'</strong>'+(goal.deadline?'<small>Due '+esc(workDate(goal.deadline))+'</small>':'')+'<progress max="100" value="'+progress.percent+'" aria-label="Goal progress"></progress></div><span class="goal-progress-number">'+Math.round(progress.percent)+'<small>%</small></span></section><div class="section-heading"><h2>Milestones &amp; tasks</h2>'+growthAction('Add milestone','detailAddMilestone','',true)+'</div><div class="goal-detail-sections">'+milestones.map((m,i)=>group(m.title,m,i)).join('')+group('Other tasks',null,0)+'</div><p class="goal-progress-explanation">'+esc(progress.note)+' Milestones group the work without adding weight. Unlinking recalculates task progress; deleting a queue task keeps its unavailable reference.</p><p id="goalDetailNotice" role="status"></p>';
}
function growthDetailAction(action,id){
 const goalId=location.hash.slice(1).split('/')[1],goal=growthView().goals.find(g=>g.id===goalId);if(!goal)return;
 if(action==='detailCompleteTask'&&typeof focusView==='function'&&focusView().task?.id===id){openFocusLog(true);return}
 const ref=goal.taskRefs.find(r=>r.id===id),task=state.queue.find(t=>t.id===id),milestone=(goal.milestones||[]).find(m=>m.id===id),createdId=uid();
 const taskEdit=['detailAddTask','detailAddSubtask','detailEditTask'].includes(action);
 let fields='';
 if(taskEdit){
  fields=growthField('Task title','title',task&&action==='detailEditTask'?task.title:'','required maxlength="140"')+growthField('Minutes','minutes',task?.minutes||25,'type="number" min="1" max="1440" required')+growthField('Deadline (optional)','deadline',action==='detailEditTask'?task?.deadline||'':'','type="date"')+'<label>Milestone<select name="milestoneId">'+growthOptions((goal.milestones||[]).map(m=>({...m,name:m.title})),action==='detailAddTask'?id:ref?.milestoneId,'No milestone')+'</select></label>';
 }else if(['detailAddMilestone','detailRenameMilestone'].includes(action))fields=growthField('Milestone title','title',milestone?.title||'','required maxlength="140"');
 else fields='<p>'+esc(action==='detailDeleteTask'?'Delete this canonical task from the queue? All goals retain its history as unavailable; existing completed snapshots remain completed. Subtasks stay in the queue.':action==='detailUnlinkTask'?'Unlink this reference from this goal? Its subtasks become top-level tasks. This recalculates task progress.':action==='detailDeleteMilestone'?'Delete this milestone? Its tasks stay linked under Other tasks.':action==='detailCompleteTask'?'Explicitly complete this task? It leaves the queue and retains a completed title snapshot in every linked goal.':'Change milestone order?')+'</p>';
 const titles={detailAddMilestone:'Add milestone',detailRenameMilestone:'Rename milestone',detailDeleteMilestone:'Delete milestone',detailUpMilestone:'Move milestone up',detailDownMilestone:'Move milestone down',detailAddTask:'Add task',detailAddSubtask:'Add subtask',detailEditTask:'Edit task',detailCompleteTask:'Complete task',detailDeleteTask:'Delete task',detailUnlinkTask:'Unlink task'};
 growthEditor(titles[action]||'Update goal',fields,(next,values,core)=>{
  const current=next.goals.find(g=>g.id===goalId);if(!current)throw Error('This goal was removed.');
  const refs=current.taskRefs,position=(current.milestones||[]).findIndex(m=>m.id===id),currentRef=refs.find(r=>r.id===id);
  if(taskEdit){
   if(action==='detailEditTask'&&!core.queue.some(t=>t.id===id))throw Error('This task was removed.');
   if(action==='detailAddSubtask'&&(!currentRef||currentRef.parentId))throw Error('This parent is unavailable.');
   const taskId=action==='detailEditTask'?id:createdId,existing=core.queue.find(t=>t.id===taskId),record={...(existing||{id:taskId,type:next.categories[0]?.name||'General',topic:'General'}),title:values.get('title').trim(),minutes:Number(values.get('minutes'))};
   if(!record.title||record.title.length>140||!Number.isInteger(record.minutes)||record.minutes<1||record.minutes>1440)throw Error('Enter a title and 1–1440 whole minutes.');
   const deadline=values.get('deadline');if(deadline&&(!/^\d{4}-\d{2}-\d{2}$/.test(deadline)||!Number.isFinite(Date.parse(deadline))||new Date(Date.parse(deadline)).toISOString().slice(0,10)!==deadline))throw Error('Choose a valid calendar deadline.');if(deadline)record.deadline=deadline;else delete record.deadline;
   if(existing)Object.assign(existing,record);else core.queue.push(record);
   if(!deadline&&existing)delete existing.deadline;
   let linked=refs.find(r=>r.id===taskId);if(!linked){linked={collection:'queue',id:taskId,status:'open'};refs.push(linked)}
   linked.title=record.title;const selected=values.get('milestoneId');if(selected)linked.milestoneId=selected;else delete linked.milestoneId;
   if(action==='detailAddSubtask')linked.parentId=id;
   const parent=refs.find(r=>r.id===linked.parentId);if(parent){if(parent.milestoneId)linked.milestoneId=parent.milestoneId;else delete linked.milestoneId}
   for(const child of refs.filter(r=>r.parentId===linked.id)){if(linked.milestoneId)child.milestoneId=linked.milestoneId;else delete child.milestoneId}
  }else if(action==='detailAddMilestone'){(current.milestones??=[]).push({id:createdId,title:values.get('title').trim()})}
  else if(action==='detailRenameMilestone'){if(position<0)throw Error('This milestone was removed.');current.milestones[position].title=values.get('title').trim()}
  else if(action==='detailDeleteMilestone'){current.milestones=(current.milestones||[]).filter(m=>m.id!==id);for(const r of refs)if(r.milestoneId===id)delete r.milestoneId}
  else if(action==='detailUpMilestone'||action==='detailDownMilestone'){const to=position+(action==='detailUpMilestone'?-1:1);if(position>=0&&to>=0&&to<current.milestones.length)[current.milestones[position],current.milestones[to]]=[current.milestones[to],current.milestones[position]]}
  else if(action==='detailUnlinkTask'){current.taskRefs=refs.filter(r=>r.id!==id);for(const r of current.taskRefs)if(r.parentId===id)delete r.parentId}
  else if(action==='detailDeleteTask'||action==='detailCompleteTask'){
   const canonical=core.queue.find(t=>t.id===id);if(!canonical)throw Error('This task already left the queue.');
   if(action==='detailCompleteTask'&&typeof focusView==='function'&&focusView().task?.id===id)throw Error('This task is now in Focus. Close this dialog and log the session to complete it.');
   if(action==='detailCompleteTask'&&refs.some(r=>r.parentId===id))throw Error('Complete the leaf subtasks individually.');
   for(const g of next.goals)for(const r of g.taskRefs)if(r.id===id){r.title=canonical.title;if(action==='detailCompleteTask')r.status='completed'}
   core.queue=core.queue.filter(t=>t.id!==id);
  }
 });
}
document.addEventListener('click',event=>{const button=event.target.closest('[data-growth]');if(button?.dataset.growth.startsWith('detail')&&!deleting)growthDetailAction(button.dataset.growth,button.dataset.growthId)});
document.addEventListener('keydown',event=>{if(event.key!=='Escape'||document.querySelector('dialog[open]'))return;const menu=event.target.closest('.goal-actions-menu[open]');if(menu){menu.open=false;menu.querySelector('summary')?.focus();event.preventDefault()}});
