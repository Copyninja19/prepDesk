let librarySearch='',libraryDue=false,libraryTopic='',librarySelection='',libraryReading=false,libraryRecall=false,libraryRevealed=false;
let interviewCompany='',interviewSelection='';
const practiceRecords=()=>extras.practice||[];
const interviewRecords=()=>extras.interviews||[];
const workspaceButton=(label,action,id='',style='plain')=>'<button type="button" class="'+style+'" data-work="'+action+'" data-record="'+esc(id)+'">'+label+'</button>';
const workDate=(value,options={day:'numeric',month:'short',year:'numeric'})=>fmt(new Date(value+'T12:00:00'),options);
function recordRecall(note,rating,baseline=note,reviewId=uid(),today=dateKey(new Date())){
 Object.assign(note,scheduleReview(baseline,rating,today));
 note.reviews=[...(baseline.reviews||[]),{id:reviewId,date:today,rating}];
}
function practiceReader(record,isLog){
 const last=record.reviews?.at(-1);
 const toolbar=isLog?btn('Edit','editLog',record.id)+btn('Remove','removeLog',record.id):
  workspaceButton('Edit','practice',record.id)+workspaceButton('Review','review',record.id)+workspaceButton('Plan session','plan',record.id)+workspaceButton('Remove','removePractice',record.id);
 const body=libraryRecall&&!isLog&&!libraryRevealed?'<div class="grove-recall-prompt"><h3>Try explaining this from memory.</h3><p>Take a moment to recall the idea, then reveal your saved explanation.</p></div>':
  '<div class="grove-note-prose"><p class="note-body">'+esc(record.notes||'No explanation added yet.')+'</p></div>';
 return '<article class="grove-reader" aria-labelledby="readingTitle">'+workspaceButton('<span aria-hidden="true">←</span> <span>All notes</span>','backLibrary','','plain grove-backnotes')+
  '<div class="grove-reading-meta"><span>'+esc(record.topic)+'</span><span>'+(isLog?esc(record.date)+' · '+record.minutes+' min':record.review?'Next recall · '+esc(record.review):'No review scheduled')+'</span></div>'+
  '<h2 id="readingTitle" tabindex="-1">'+esc(record.title)+'</h2>'+body+
  (!isLog?'<div class="grove-recall"><div class="grow"><strong>Recall before you reveal.</strong><small>How well can you explain this idea?</small></div>'+
   (libraryRecall?workspaceButton(libraryRevealed?'Hide explanation':'Reveal explanation','revealPractice',record.id)+['Again','Hard','Good'].map(r=>workspaceButton(r,'ratePractice',record.id,r==='Good'?'grove-primary':'plain').replace('data-record=', 'data-rating="'+r.toLowerCase()+'" data-record=')).join(''):workspaceButton('Test recall','testPractice',record.id,'grove-primary'))+'</div>':'')+
  '<div class="entry-actions">'+toolbar+'</div>'+
  (!isLog?'<section class="grove-review-history"><h3>Review history</h3>'+(record.review?'<p class="review-date">Review '+esc(record.review)+'</p>':'')+
   (last?'<p class="review-history">Last recall · '+esc(last.rating)+' · '+esc(last.date)+'</p><details><summary>'+record.reviews.length+' recorded '+(record.reviews.length===1?'review':'reviews')+'</summary><ol>'+record.reviews.slice().reverse().map(r=>'<li><time>'+esc(r.date)+'</time><span>'+esc(r.rating)+'</span></li>').join('')+'</ol></details>':'<p class="grove-muted">Your recall history will appear here.</p>')+'</section>':'')+'</article>';
}
function libraryWorkspace(){
 const today=dateKey(new Date()),query=librarySearch.trim().toLowerCase();
 const matches=n=>(!libraryTopic||n.topic===libraryTopic)&&[n.title,n.topic,n.notes].join(' ').toLowerCase().includes(query);
 const notes=practiceRecords().filter(n=>(!libraryDue||n.review&&n.review<=today)&&matches(n));
 const logs=libraryDue?[]:state.logs.filter(matches).sort((a,b)=>b.date.localeCompare(a.date));
 const records=[...notes.map(n=>({record:n,key:'note:'+n.id,isLog:false})),...logs.map(n=>({record:n,key:'log:'+n.id,isLog:true}))];
 const selected=records.find(n=>n.key===librarySelection)||records[0];
 librarySelection=selected?.key||'';
 const topics=[...new Set([...practiceRecords(),...state.logs].map(n=>n.topic).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
 const noteRows=notes.slice(0,50).map(n=>'<button type="button" class="grove-noterow '+(librarySelection==='note:'+n.id?'on':'')+'" data-work="selectPractice" data-record="'+esc(n.id)+'" aria-pressed="'+(librarySelection==='note:'+n.id)+'"><strong>'+esc(n.title)+'</strong><small>'+esc(n.topic)+' · '+(n.review&&n.review<=today?'Review due':n.review?'Review '+esc(n.review):'No review scheduled')+'</small></button>').join('');
 const logRows=logs.slice(0,50).map(n=>'<button type="button" class="grove-noterow '+(librarySelection==='log:'+n.id?'on':'')+'" data-work="selectLog" data-record="'+esc(n.id)+'" aria-pressed="'+(librarySelection==='log:'+n.id)+'"><strong>'+esc(n.title)+'</strong><small>'+esc(n.topic)+' · '+esc(n.date)+'</small></button>').join('');
 return '<div class="heading"><div><h1>Practice Library</h1><p>Return to an idea. Make it your own.</p></div>'+workspaceButton('Add practice note','practice','','grove-primary')+'</div>'+
  '<div class="grove-library '+(libraryReading&&selected?'reading':'')+'"><aside class="grove-noteindex" aria-label="Practice index"><label class="grove-field">Search practice<input id="practiceSearch" type="search" value="'+esc(librarySearch)+'" placeholder="Search your notes and sessions…"></label>'+
  '<label class="grove-field">Filter practice topic<select id="practiceTopic"><option value="">All topics</option>'+topics.map(t=>'<option '+(t===libraryTopic?'selected ':'')+'value="'+esc(t)+'">'+esc(t)+'</option>').join('')+'</select></label>'+
  '<div class="grove-note-filters">'+workspaceButton('All notes','allPractice','','plain'+(!libraryDue?' on':''))+'<button type="button" class="plain '+(libraryDue?'on':'')+'" id="dueFilter" aria-pressed="'+libraryDue+'">Due for review</button></div>'+
  '<section><div class="grove-listhead"><h2>Saved notes</h2><small>'+notes.length+'</small></div>'+noteRows+(notes.length>50?'<p class="grove-muted">Showing 50 matches. Refine your search to find another note.</p>':'')+
  (!notes.length?'<p class="empty-copy">'+(query||libraryDue||libraryTopic?'No notes match these filters.':'Save a useful explanation or a question to revisit.')+'</p>':'')+'</section>'+
  '<section class="grove-history-index"><div class="grove-listhead"><h2>Practice history</h2><small>'+logs.length+'</small></div>'+logRows+(logs.length>50?'<p class="grove-muted">Showing 50 matches. Refine your search to find older sessions.</p>':'')+
  (!logs.length?'<p class="empty-copy">'+(libraryDue?'Clear the review filter to browse past sessions.':query?'No sessions match your search.':'Your logged sessions will appear here.')+'</p>':'')+'</section></aside>'+
  (selected?practiceReader(selected.record,selected.isLog):'<section class="grove-reader grove-empty-reader"><h2>'+((query||libraryTopic||libraryDue)?'A fresh way to find an idea.':'Keep the ideas worth returning to.')+'</h2><p>'+(query||libraryTopic||libraryDue?'Try another search, topic or review filter.':'Save an explanation, revisit a practice session, or make space for your next recall.')+'</p></section>')+'</div>';
}
function interviewWorkspace(){
 const all=interviewRecords().slice().sort((a,b)=>(a.date+(a.time||'')).localeCompare(b.date+(b.time||'')));
 const companies=[...new Set(all.map(n=>n.company))].sort((a,b)=>a.localeCompare(b));
 const rounds=all.filter(n=>!interviewCompany||n.company===interviewCompany);
 const selected=rounds.find(n=>n.id===interviewSelection)||rounds.find(n=>n.status==='Scheduled'&&n.date>=dateKey(new Date()))||rounds[0];
 interviewSelection=selected?.id||'';
 const filters='<label class="grove-field grove-company-filter">Filter by company<select id="interviewCompany"><option value="">All companies</option>'+companies.map(c=>'<option '+(c===interviewCompany?'selected ':'')+'value="'+esc(c)+'">'+esc(c)+'</option>').join('')+'</select></label>';
 const list=rounds.map(n=>'<button type="button" class="grove-round '+(selected===n?'on':'')+'" data-work="selectInterview" data-record="'+esc(n.id)+'" aria-pressed="'+(selected===n)+'"><time datetime="'+esc(n.date)+'">'+esc(workDate(n.date,{day:'numeric'}))+'<small>'+esc(workDate(n.date,{month:'short'}))+'</small></time><span class="grow"><strong>'+esc(n.company)+'</strong><small>'+esc(n.round)+'</small><small>'+esc(workDate(n.date,{weekday:'long'}))+(n.time?' · '+esc(n.time):'')+' · '+esc(n.date.slice(0,4))+'</small></span><span class="grove-round-status" aria-label="'+esc(n.status)+'" data-status="'+esc(n.status)+'"></span></button>').join('');
 const detail=selected?'<article class="grove-rounddetail" aria-labelledby="roundTitle"><div class="grove-eyebrow" id="roundStatus">'+esc(selected.status)+'</div><h2 id="roundTitle" tabindex="-1">'+esc(selected.company)+'</h2><p class="grove-round-description">'+esc(selected.round)+'<br>'+esc(workDate(selected.date,{weekday:'long',day:'numeric',month:'long',year:'numeric'}))+(selected.time?' · '+esc(selected.time):'')+'</p>'+
  '<h3>Before the conversation</h3><p>Set aside a preparation session for this round.</p>'+workspaceButton('Plan preparation','prepare',selected.id,'grove-primary')+
  '<h3>Preparation and follow-up</h3><p class="note-body">'+esc(selected.notes||'Add the questions, examples and follow-up you want to remember.')+'</p>'+
  '<label class="grove-field">Round outcome<select id="roundOutcome" data-record="'+esc(selected.id)+'">'+['Scheduled','Completed','Cancelled'].map(s=>'<option '+(selected.status===s?'selected':'')+'>'+s+'</option>').join('')+'</select></label><p class="grove-muted" id="roundOutcomeNotice" role="status"></p>'+
  '<div class="entry-actions">'+workspaceButton('Edit','interview',selected.id)+workspaceButton('Remove','removeInterview',selected.id)+'</div></article>':'';
 return '<div class="heading"><div><h1>Interview Calendar</h1><p>Prepare for the conversation, not just the date.</p></div>'+workspaceButton('Add interview','interview','','grove-primary')+'</div>'+
  (all.length?'<div class="grove-career"><section aria-label="Dated interview rounds">'+filters+'<div class="grove-listhead"><h2>Your rounds</h2><small>'+rounds.length+' '+(rounds.length===1?'round':'rounds')+'</small></div>'+list+(!rounds.length?'<p class="empty-copy">No interviews match this company.</p>':'')+'</section>'+detail+'</div>':
  '<section class="grove-empty-rounds"><h2>Your next opportunity starts here</h2><p>Add a scheduled round, its preparation notes and the next step.</p></section>');
}
function renderWorkspaces(){
 const page=location.hash.slice(1);
 if(!['library','interviews'].includes(page))return false;
 $('view').innerHTML=page==='library'?libraryWorkspace():interviewWorkspace();
 return true;
}
function focusWorkControl(selector){const control=$('view').querySelector(selector);if(control)control.focus({preventScroll:true})}
document.addEventListener('input',event=>{
 if(event.target.id!=='practiceSearch')return;
 const position=event.target.selectionStart;
 librarySearch=event.target.value;libraryReading=false;libraryRecall=false;renderWorkspaces();
 const field=$('practiceSearch');field.focus();if(field.selectionStart!==null)field.setSelectionRange(position,position);
});
document.addEventListener('change',event=>{
 if(event.target.id==='practiceTopic'){libraryTopic=event.target.value;libraryReading=false;libraryRecall=false;renderWorkspaces();focusWorkControl('#practiceTopic')}
 if(event.target.id==='interviewCompany'){interviewCompany=event.target.value;renderWorkspaces();focusWorkControl('#interviewCompany')}
 if(event.target.id==='roundOutcome'){
  const record=interviewRecords().find(n=>n.id===event.target.dataset.record);
  if(!record||!['Scheduled','Completed','Cancelled'].includes(event.target.value))return;
  record.status=event.target.value;saveExtras();renderWorkspaces();focusWorkControl('#roundOutcome');
  $('roundOutcomeNotice').textContent='Round updated.';
 }
});
document.addEventListener('click',event=>{
 if(event.target.id==='dueFilter'){libraryDue=!libraryDue;libraryRecall=false;renderWorkspaces();$('dueFilter').focus();return}
 const button=event.target.closest('[data-work]');if(!button)return;
 const action=button.dataset.work,id=button.dataset.record;
 if(action==='openDueNotes'){
  libraryDue=true;libraryTopic='';librarySearch='';libraryReading=false;libraryRecall=false;
  return; // The link opens the Library through its normal hash navigation.
 }
 const practice=practiceRecords().find(n=>n.id===id),interview=interviewRecords().find(n=>n.id===id);
 if(action==='selectPractice'||action==='selectLog'){
  librarySelection=(action==='selectPractice'?'note:':'log:')+id;libraryReading=true;libraryRecall=false;renderWorkspaces();
  focusWorkControl('#readingTitle');
  if(matchMedia('(max-width: 700px)').matches)$('view').scrollIntoView({block:'start'});
  return;
 }
 if(action==='backLibrary'){libraryReading=false;libraryRecall=false;renderWorkspaces();focusWorkControl('[data-work="'+(librarySelection.startsWith('log:')?'selectLog':'selectPractice')+'"][aria-pressed="true"]');return}
 if(action==='allPractice'){libraryDue=false;renderWorkspaces();focusWorkControl('[data-work="allPractice"]');return}
 if(action==='selectInterview'){interviewSelection=id;renderWorkspaces();if(matchMedia('(max-width: 700px)').matches){focusWorkControl('#roundTitle');$('roundTitle').scrollIntoView({block:'start'})}else focusWorkControl('[data-work="selectInterview"][aria-pressed="true"]');return}
 if(action==='testPractice'){libraryRecall=true;libraryRevealed=false;renderWorkspaces();focusWorkControl('[data-work="revealPractice"]');return}
 if(action==='revealPractice'){libraryRevealed=!libraryRevealed;renderWorkspaces();focusWorkControl('[data-work="revealPractice"]');return}
 if(action==='ratePractice'&&practice){
  const rating=button.dataset.rating;if(!['again','hard','good'].includes(rating))return;
  recordRecall(practice,rating);saveExtras();libraryRecall=false;renderWorkspaces();focusWorkControl('[data-work="testPractice"]');return;
 }
 if(action==='review'&&practice){
  const baseline=structuredClone(practice),reviewId=uid(),today=dateKey(new Date());
  let staged=null;
  extraEditor('Review practice note','<p>Try to explain this from memory before revealing your note.</p><h3>'+esc(practice.title)+'</h3><details><summary>Reveal explanation</summary><p class="note-body">'+esc(practice.notes)+'</p></details>'+
   menu('Recall','rating',[['again','Again · tomorrow'],['hard','Hard · shorter interval'],['good','Good · longer interval']],'again'),entry=>{
    const current=practiceRecords().find(n=>n.id===id);
    if(!current)throw Error('This note was removed while you were reviewing it.');
    const expected=staged||baseline;
    if(current.review!==expected.review||current.stage!==expected.stage||!same(current.reviews||[],expected.reviews||[]))throw Error('This note’s review changed while the dialog was open. Close it and review the latest version.');
    recordRecall(current,entry.rating,baseline,reviewId,today);staged=structuredClone(current);return true;
   });return;
 }
 if(action==='plan'||action==='prepare'){
  const n=practice||interview;if(!n)return;
  openEditor('task',{title:(practice?n.title:'Prepare for '+n.round).slice(0,140),topic:(practice?n.topic:n.company).slice(0,80),type:practice?'DSA':'Interview',minutes:25});return;
 }
 if(action==='removePractice'||action==='removeInterview'){
  if(!practice&&!interview)return;
  if(!confirm('Remove this '+(practice?'practice note':'interview')+'?'))return;
  const field=practice?'practice':'interviews';extras[field]=extras[field].filter(n=>n.id!==id);saveExtras();render();return;
 }
 const noteField=(label,value)=>'<label>'+label+'<textarea name="notes" maxlength="4000">'+esc(value||'')+'</textarea></label>';
 if(action==='practice'){
  const n=practice||{};
  extraEditor(practice?'Edit practice note':'Add practice note',input('Title','title',n.title,'required maxlength="140"')+input('Topic','topic',n.topic,'required maxlength="80"')+
   noteField('Explanation or question',n.notes)+input('Review date (optional)','review',n.review,'type="date"'),entry=>{
    if(!entry.title||!entry.topic)return false;
    extras.practice??=[];upsert(extras.practice,id,entry);librarySelection='note:'+(id||extras.practice.at(-1).id);libraryReading=true;libraryRecall=false;libraryTopic='';librarySearch='';libraryDue=false;return true;
   });
 }
 if(action==='interview'){
  const n=interview||{};
  extraEditor(interview?'Edit interview':'Add interview',input('Company','company',n.company,'required maxlength="100"')+input('Round or role','round',n.round,'required maxlength="140"')+
   input('Date','date',n.date,'type="date" required')+input('Time (optional)','time',n.time,'type="time"')+menu('Status','status',['Scheduled','Completed','Cancelled'].map(s=>[s,s]),n.status||'Scheduled')+
   noteField('Preparation and follow-up',n.notes),entry=>{
    if(!entry.company||!entry.round)return false;
    extras.interviews??=[];upsert(extras.interviews,id,entry);interviewSelection=id||extras.interviews.at(-1).id;interviewCompany='';return true;
   });
 }
});


