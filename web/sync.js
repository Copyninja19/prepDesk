const guestMode=new URLSearchParams(location.search).get('guest')==='1';
const syncKeys=['prep-desk-v1','prep-desk-college-diet-v1','prep-desk-growth-v3'];
const scope=document.querySelector('meta[name="workspace-scope"]').content;
const guestEpochKey='prep-desk:guest-epoch';
const guestEpoch=readLocal(guestEpochKey,0);
const guestKey=(key,epoch=guestEpoch)=>epoch?'guest:'+epoch+':'+key:'guest:'+key;
const draftOwner=guestMode?'guest:'+guestEpoch:scope;
const draftPrefix='prep-desk:draft:'+draftOwner+':';
let draftKey=draftPrefix+crypto.randomUUID();
const resumeKey='prep-desk:resume:'+draftOwner;
const models=new Map();
const guestLock='prep-desk:guest-write';
let guestJob=null;
let guestRefreshPending=false;
let settingsDirty=false;
let workspaceEntries={};
let remote=null;
let draft=null;
let conflict=null;
let busy=false;
let deleting=false;
let blocked=false;
let durable=true;
let statusMessage='Connecting to your account…';

function setWorkspaceStatus(message,state='saved'){
 statusMessage=message;
 const status=document.querySelector('.storage');
 status.textContent=message;
 status.dataset.state=state;
 if(status.closest('#syncBar'))status.closest('#syncBar').dataset.state=state;
 showRecovery();
}
function savedDrafts(){
 const drafts=[];
 try{
  for(let i=0;i<localStorage.length;i++){
   const key=localStorage.key(i);
   if(key?.startsWith(draftPrefix)&&key!==draftKey){
    const saved=readLocal(key);
    if(saved?.entries&&saved.base)drafts.push([key,saved]);
   }
  }
 }catch{}
 return drafts;
}
function saveDraft(){
 durable=writeLocal(draftKey,draft);
 if(durable){
  try{sessionStorage.setItem(resumeKey,draftKey)}catch{}
 }
 return durable;
}
function removeLocal(key){
 try{localStorage.removeItem(key);return true}catch{return false}
}
function clearDraft(){
 draft=null;
 conflict=null;
 durable=true;
 removeLocal(draftKey);
}
function snapshot(data){
 return {revision:data.revision,generation:data.generation,entries:data.entries};
}
function workspaceRead(key){
 const value=workspaceEntries[key];
 return value?structuredClone(value):null;
}
function workspaceModel(key,defaults){
 const value=workspaceRead(key)??structuredClone(defaults);
 models.set(key,{value,defaults});
 return value;
}
function applyEntries(entries){
 workspaceEntries=entries;
 for(const [key,{value,defaults}] of models){
  for(const property of Object.keys(value))delete value[property];
  Object.assign(value,structuredClone(entries[key]??defaults));
 }
 window.dispatchEvent(new Event('workspacechange'));
}
function stageEntries(entries){
 draft ??= {base:snapshot(remote),flight:null,conflict:null};
 workspaceEntries=entries;
 draft.entries=entries;
 draft.changedAt=Date.now();
 saveDraft();
 setWorkspaceStatus(!durable?'Draft could not be saved in this browser. Download your edits before leaving.'
  :blocked?'Sign-in changed. Edits are saved locally for the original account.'
  :conflict?'Sync needs attention. Review your draft and the saved workspace.':'Changes pending sync.',
  !durable||blocked?'unavailable':conflict?'conflict':'pending');
 if(guestMode)void commitGuest();
 else void sendWorkspace();
 return durable;
}
function workspaceWrite(key,value,additionalEntries={}){
 if(!remote||deleting)return false;
 if(guestMode&&readLocal(guestEpochKey,0)!==guestEpoch){
  setWorkspaceStatus('Guest data was cleared in another tab. Reload to start a new workspace.','unavailable');
  return false;
 }
 if(key===syncKeys[0])settingsDirty=false;
 return stageEntries({...workspaceEntries,...structuredClone(additionalEntries),[key]:structuredClone(value)});
}
function workspaceSettled(){
 return guestMode?(guestJob??Promise.resolve(!draft)):Promise.resolve(!draft||durable);
}
const same=(a,b)=>{
 if(a===b)return true;
 if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
 const keys=Object.keys(a);
 return keys.length===Object.keys(b).length&&keys.every(key=>Object.hasOwn(b,key)&&same(a[key],b[key]));
};

function readGuestEntries(epoch=guestEpoch){
 return Object.fromEntries(syncKeys.map(key=>[key,readLocal(guestKey(key,epoch))]).filter(([,value])=>value));
}
const ambiguous=Symbol('conflicting guest edits');
function chooseChange(base,mine,saved){
 if(same(mine,base))return saved;
 if(same(saved,base)||same(mine,saved))return mine;
 return ambiguous;
}
function mergeRows(base,mine,saved){
 // A row (including a subject and its units) is the smallest independently edited record.
 const maps=[base,mine,saved].map(rows=>new Map(rows.map(row=>[row.id,row])));
 const ids=new Set(maps.flatMap(map=>[...map.keys()]));
 const merged=new Map();
 for(const id of ids){
  const value=chooseChange(...maps.map(map=>map.get(id)));
  if(value===ambiguous)return ambiguous;
  if(value!==undefined)merged.set(id,value);
 }
 const shared=new Set(base.map(row=>row.id).filter(id=>merged.has(id)&&maps[1].has(id)&&maps[2].has(id)));
 const order=rows=>rows.map(row=>row.id).filter(id=>shared.has(id));
 const sequence=chooseChange(order(base),order(mine),order(saved));
 if(sequence===ambiguous)return ambiguous;
 // Keep existing records in the chosen order. Append the other tab's distinct additions once.
 const primary=same(sequence,order(saved))?saved:mine;
 const ordered=new Set([...primary,...mine,...saved].map(row=>row.id));
 return [...ordered].filter(id=>merged.has(id)).map(id=>merged.get(id));
}
function mergeGuestEntries(base,mine,saved){
 const result={};
 for(const key of syncKeys){
  let dataset=chooseChange(base[key],mine[key],saved[key]);
  if(dataset===ambiguous){
   // Foundation scripts may not have registered their model yet (startup/import).
   // Derive only a merge baseline; never stage defaults as a side effect of reading.
   const before=base[key]??models.get(key)?.defaults??
    (key===syncKeys[2]&&typeof growthDefaults==='function'?growthDefaults(base):{});
   const left=mine[key],right=saved[key];
   if(!left||!right)return ambiguous;
   dataset={};
   for(const field of new Set([...Object.keys(before),...Object.keys(left),...Object.keys(right)])){
    const optionalRows=['practice','interviews'].includes(field);
    const values=[before[field],left[field],right[field]].map(value=>optionalRows?(value??[]):value);
    let value=chooseChange(...values);
    if(value===ambiguous&&values.every(Array.isArray)){
     value=mergeRows(...values);
    }
    if(value===ambiguous)return ambiguous;
    if(value!==undefined)dataset[field]=value;
   }
   // Removing a subject alongside an exam addition must preserve the two complete versions.
   if(key===syncKeys[1]&&dataset.exams.some(exam=>!dataset.subjects.some(s=>s.id===exam.subject)))return ambiguous;
  }
  if(dataset!==undefined)result[key]=dataset;
 }
 // Disjoint row edits can still conflict through relationships (for example a
 // removed category and a new goal using it). Keep both snapshots for recovery.
 if(result[syncKeys[2]]&&typeof validGrowth==='function'&&!validGrowth(result[syncKeys[2]],result))return ambiguous;
 return result;
}
function refreshGuest(){
 if(draft||document.querySelector('#dialog[open]')||settingsDirty){
  guestRefreshPending=true;
  return;
 }
 guestRefreshPending=false;
 const entries=readGuestEntries();
 remote={generation:guestEpoch,entries};
 if(!same(workspaceEntries,entries))applyEntries(entries);
}
function withGuestLock(write){
 if(navigator.locks)return navigator.locks.request(guestLock,write);
 // Older browsers also serialize readwrite transactions on the same object store.
 // Guest data stays in its original storage keys. The store only coordinates access.
 return new Promise((resolve,reject)=>{
  const request=indexedDB.open('prep-desk-coordination',1);
  request.onupgradeneeded=()=>request.result.createObjectStore('guest');
  request.onerror=()=>reject(request.error);
  request.onsuccess=()=>{
   const db=request.result, transaction=db.transaction('guest','readwrite');
   let result, failure;
   transaction.objectStore('guest').get('write').onsuccess=()=>{
    try{result=write()}catch(error){failure=error;transaction.abort()}
   };
   transaction.oncomplete=()=>{db.close();resolve(result)};
   transaction.onabort=()=>{db.close();reject(failure??transaction.error??Error('Guest storage is unavailable.'))};
  };
 });
}
function commitGuest(){
 if(guestJob||!draft||conflict)return guestJob;
 guestJob=withGuestLock(()=>{
  if(readLocal(guestEpochKey,0)!==guestEpoch)return false;
  const saved=readGuestEntries();
  const merged=mergeGuestEntries(draft.base.entries,draft.entries,saved);
  if(merged===ambiguous){
   needAttention({generation:guestEpoch,entries:saved});
   return false;
  }
  for(const key of syncKeys){
   if(same(saved[key],merged[key]))continue;
   const stored=merged[key]===undefined?removeLocal(guestKey(key)):writeLocal(guestKey(key),merged[key]);
   if(!stored){
    throw Error('Guest records could not be saved. Download your draft before leaving.');
   }
  }
  clearDraft();
  refreshGuest();
  setWorkspaceStatus('Guest mode · Saved in this browser.');
  return true;
 }).catch(error=>{
  setWorkspaceStatus('Guest edits need attention. Download your draft or retry. '+error.message,'unavailable');
  return false;
 }).then(result=>{
  guestJob=null;
  showRecovery();
  return result&&draft&&!conflict?commitGuest():result;
 });
 return guestJob;
}

async function requestWorkspace(method='GET',body){
 let response;
 try{response=await fetch('/api/workspace',{
  method,cache:'no-store',signal:AbortSignal.timeout(12000),
  ...(body?{headers:{'Content-Type':'application/json'},body:JSON.stringify({...body,scope,clientSchema:4})}:{})
 })}catch{throw Error(method==='PUT'?'Changes pending sync. Reconnect or retry from Profile.':'Workspace unavailable. Reconnect and retry.')}
 if(response.status===401||response.status===403){
  blocked=true;
  throw Error('Sign-in changed. Reload to reconnect. Saved drafts stay with the original account.');
 }
 if(response.status===426)throw Error('This workspace needs a newer Prep Desk client. Reload to reconnect. Your local draft is preserved.');
 if(response.status===400)throw Error('Workspace data was rejected. Export your edits before making further changes.');
 if(!response.ok&&response.status!==409)throw Error('Changes pending sync. Reconnect or retry from Profile.');
 const data=await response.json();
 if(data.scope!==scope){
  blocked=true;
  throw Error('Sign-in changed. Reload to reconnect. Saved drafts stay with the original account.');
 }
 return {data,collision:response.status===409};
}
function needAttention(latest){
 remote=latest;
 conflict=latest;
 draft.conflict=latest;
 saveDraft();
 if(!guestMode&&draft.base.generation!==latest.generation){
  clearFocusStorage(false,scope,latest.generation);
  if(durable){
   // Leave the previous generation under its own recovery key. A new edit gets a new base.
   draftKey=draftPrefix+crypto.randomUUID();
   draft=null;conflict=null;
   try{sessionStorage.removeItem(resumeKey)}catch{}
   if(document.getElementById('dialog')?.open)document.getElementById('dialog').close();
   applyEntries(latest.entries);
  }
  setWorkspaceStatus('This workspace was deleted. You can download or discard your older draft.'+
   (durable?'':' This browser could not store your draft.'),'conflict');
  return;
 }
 setWorkspaceStatus('Sync needs attention. Review your draft and the saved workspace.'+
  (durable?'':' This browser could not store your draft.'),'conflict');
}
async function sendWorkspace(){
 if(guestMode||blocked||busy||!draft||conflict)return;
 busy=true;
 setWorkspaceStatus(durable?'Syncing changes…':'Syncing changes. Download your draft before leaving. Browser storage is unavailable.',durable?'pending':'unavailable');
 try{
  while(draft){
   draft.flight ??= {revision:draft.base.revision,generation:draft.base.generation,
    mutation:crypto.randomUUID(),entries:draft.entries};
   saveDraft();
   const flight=draft.flight;
   const {data,collision}=await requestWorkspace('PUT',flight);
   if(collision&&!(data.generation===flight.generation&&same(data.entries,flight.entries))){
    if(data.generation===draft.base.generation&&same(data.entries,draft.base.entries)){
     remote=data;
     draft.base=snapshot(data);
     draft.flight=null;
     saveDraft();
     continue;
    }
    needAttention(data);
    return;
   }
   remote=data;
   if(same(draft.entries,flight.entries)){
    clearDraft();
   }else{
    draft.base=snapshot(data);
    draft.flight=null;
    saveDraft();
   }
  }
  setWorkspaceStatus('Workspace saved.');
 }catch(error){
  setWorkspaceStatus(error.message+(durable?'':' This browser could not store your draft. Download it before leaving.'),blocked||!durable?'unavailable':'pending');
 }finally{
  busy=false;
  showRecovery();
 }
}
function canImportLocal(){
 const epoch=readLocal(guestEpochKey,0);
 return !guestMode&&!blocked&&remote?.revision===0&&!draft&&!busy&&
  syncKeys.some(key=>readLocal(key)||readLocal(guestKey(key,epoch)));
}
function browserCopies(){
 const legacy=Object.fromEntries(syncKeys.map(key=>[key,readLocal(key)]).filter(([,v])=>v));
 return {legacy,guest:readGuestEntries(readLocal(guestEpochKey,0))};
}
function importChoices(){
 if(!canImportLocal())return '';
 const {legacy,guest}=browserCopies();
 if(mergeGuestEntries({},guest,legacy)!==ambiguous)return extraBtn('Import browser records','import');
 return '<p class="import-note">Guest and older browser records contain different versions. Choose which set to import. You can download both first.</p>'+
  extraBtn('Download browser copies','browserCopies')+extraBtn('Import guest records','importGuest')+extraBtn('Import older records','importLegacy');
}
function importLocal(source){
 const importRecords=()=>{
  if(!canImportLocal())return;
  const {legacy,guest}=browserCopies();
  const entries=source==='guest'?guest:source==='legacy'?legacy:mergeGuestEntries({},guest,legacy);
  if(entries===ambiguous){render();return}
  stageEntries(entries);
  applyEntries(entries);
 };
 return withGuestLock(importRecords).catch(()=>setWorkspaceStatus('Could not read browser records. Retry the import.','unavailable'));
}
function downloadData(data,filename){
 const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
 const link=document.createElement('a');
 link.href=url;
 link.download=filename;
 link.click();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
}
async function exportWorkspace(){
 if(guestMode){
  downloadData({guest:readGuestEntries(),localFocus:readLocal(focusStorageKey(true,'',guestEpoch)),localDraft:draft?.entries??null,
   otherDrafts:savedDrafts().map(([,value])=>value.entries)},'prep-desk-guest.json');
  return;
 }
 let saved=remote;
 try{saved=(await requestWorkspace()).data}catch(error){
  if(blocked){setWorkspaceStatus(error.message,'unavailable');return}
  setWorkspaceStatus('Export includes the last known saved version because the server is unavailable.','unavailable');
 }
 downloadData({saved:saved?.entries??null,localFocus:readLocal(focusStorageKey(false,scope,saved?.generation)),localDraft:draft?.entries??null,
  otherDrafts:savedDrafts().map(([,value])=>value.entries)},'prep-desk-data.json');
}
async function clearGuest(){
 if(!confirm('Clear guest tasks, goals, activity, exams, meals and profile from this browser?'))return;
 const clear=()=>{
  const previous=readLocal(guestEpochKey,0);
  if(!writeLocal(guestEpochKey,crypto.randomUUID()))return;
  clearFocusStorage(true,'');
  const keys=syncKeys.map(key=>guestKey(key,previous));
  try{
   for(let i=0;i<localStorage.length;i++){
    const key=localStorage.key(i);
    if(key?.startsWith('prep-desk:draft:guest:'))keys.push(key);
   }
  }catch{}
  if(!keys.map(removeLocal).every(Boolean)){
   setWorkspaceStatus('Guest data could not be cleared. Check your browser storage settings.','unavailable');
   return;
  }
  if(guestMode)location.reload();
  else setWorkspaceStatus('Guest data cleared in this browser.');
 };
 try{await withGuestLock(clear)}
 catch{setWorkspaceStatus('Guest data could not be cleared. Check your browser storage settings.','unavailable')}
}
async function deleteWorkspace(){
 if(guestMode||!remote||blocked||busy||
    !confirm('Delete your synced workspace and its drafts in this browser? This cannot be undone.'))return;
 busy=true;
 deleting=true;
 const knownDrafts=savedDrafts();
 const locked=[document.getElementById('view'),document.querySelector('.top-actions'),document.getElementById('recovery')];
 for(const element of locked)element.inert=true;
 setWorkspaceStatus('Deleting workspace…','pending');
 const deletion={revision:remote.revision,generation:remote.generation,mutation:crypto.randomUUID()};
 try{
  let result;
  try{result=await requestWorkspace('DELETE',deletion)}
  catch(error){
   if(blocked)throw error;
   result=await requestWorkspace('DELETE',deletion);
  }
  const {data,collision}=result;
  if(collision){
   if(draft)needAttention(data);
   else{
    if(remote.generation!==data.generation)clearFocusStorage(false,scope,data.generation);
    remote=data;
    if(document.getElementById('dialog')?.open)document.getElementById('dialog').close();
    applyEntries(data.entries);
    setWorkspaceStatus('The saved workspace changed. Review it before trying deletion again.','conflict');
   }
   return;
  }
  clearDraft();
  for(const [key,saved] of knownDrafts){
   if(saved.base.generation<data.generation&&same(readLocal(key),saved))removeLocal(key);
  }
  clearFocusStorage(false,scope,data.generation);
  location.reload();
 }catch(error){setWorkspaceStatus(error.message,'unavailable')}
 finally{deleting=false;busy=false;for(const element of locked)element.inert=false;showRecovery()}
}
function showRecovery(){
 const panel=document.getElementById('recovery');
 if((!guestMode&&!scope)||!panel)return;
 const others=savedDrafts();
 panel.hidden=blocked||(!others.length&&!conflict&&(!draft||busy&&durable));
 const controls=panel.querySelector('[data-recovery-controls]');
 const entries=[];
 const button=(label,action)=>{
  const element=document.createElement('button');
  element.type='button';
  element.className='plain';
  element.textContent=label;
  element.onclick=action;
  entries.push(element);
 };
 if(draft&&conflict){
  button('Download both versions',()=>downloadData({
   base:draft.base.entries,draft:draft.entries,saved:conflict.entries
  },'prep-desk-recovery.json'));
  if(!busy&&!blocked&&draft.base.generation===conflict.generation){
   button('Replace saved with my draft',()=>{
    if(!confirm('Replace the saved workspace with your draft? Download both versions first if you need to keep the other device’s changes.'))return;
    draft.base=snapshot(conflict);
    draft.flight=null;
    draft.conflict=null;
    conflict=null;
    saveDraft();
    if(guestMode)void commitGuest();
    else void sendWorkspace();
   });
  }
  if(!busy)button('Discard my draft',()=>{
   if(confirm('Discard edits from this draft and reload the saved workspace?')){
    clearDraft();
    location.reload();
   }
  });
 }else if(draft){
  button('Download draft',()=>downloadData(draft.entries,'prep-desk-draft.json'));
  if(!busy&&!blocked)button('Retry sync',guestMode?commitGuest:sendWorkspace);
 }
 for(const [key,saved] of others){
  const date=new Date(saved.changedAt).toLocaleString();
  button('Download draft · '+date,()=>downloadData(saved.entries,'prep-desk-draft.json'));
  if(!busy&&!draft&&!blocked&&remote&&saved.base.generation===remote.generation){
   button('Open draft · '+date,()=>{
    try{sessionStorage.setItem(resumeKey,key);location.reload()}
    catch{setWorkspaceStatus('Could not open this draft. You can still download it.')}
   });
  }
  button('Discard draft · '+date,()=>{
   if(confirm('Remove this local draft?')){removeLocal(key);showRecovery()}
  });
 }
 const focus=document.activeElement;
 const focusedLabel=controls.contains(focus)?focus.textContent:null;
 controls.replaceChildren(...entries);
 if(focusedLabel)(entries.find(button=>button.textContent===focusedLabel)??panel).focus();
}
window.addEventListener('storage',event=>{
 if(guestMode&&(event.key===guestEpochKey||event.key===null)){location.reload();return}
 if(guestMode&&syncKeys.some(key=>event.key===guestKey(key)))refreshGuest();
 if(event.key?.startsWith(draftPrefix)||event.key===null)showRecovery();
});
document.addEventListener('input',event=>{
 if(guestMode&&['stack','goal'].includes(event.target.id))settingsDirty=true;
});
document.addEventListener('close',()=>{
 if(guestMode&&guestRefreshPending)refreshGuest();
},true);
window.addEventListener('hashchange',()=>{
 settingsDirty=false;
 if(guestMode&&guestRefreshPending)refreshGuest();
});
window.addEventListener('online',sendWorkspace);
window.addEventListener('beforeunload',event=>{
 if(draft&&!durable){event.preventDefault();event.returnValue=''}
});
async function startWorkspace(){
 let saved;
 try{saved=sessionStorage.getItem(resumeKey)}catch{}
 if(saved?.startsWith(draftPrefix))draft=readLocal(saved);
 if(draft&&saveDraft()&&saved!==draftKey)removeLocal(saved);
 if(guestMode){
  remote={generation:guestEpoch,entries:readGuestEntries()};
  workspaceEntries=draft?.entries??remote.entries;
  conflict=draft?.conflict??null;
  if(conflict)needAttention(remote);
  else setWorkspaceStatus('Guest mode · Records stay in this browser.');
 }else{
  try{
   if(!scope)throw Error('Sign in to open your workspace.');
   remote=(await requestWorkspace()).data;
   clearFocusStorage(false,scope,remote.generation);
  }catch(error){
   if(!draft||blocked){
    setWorkspaceStatus(error.message,'unavailable');
    document.getElementById('view').innerHTML='<section class="card startup-error"><h1>Workspace unavailable</h1><p>Reload to reconnect to your account.</p><div class="recovery-actions"><a class="button-link" href="/">Reload workspace</a><a class="button-link" href="/?guest=1">Open guest workspace</a></div></section>';
    return;
   }
   remote=draft.conflict||draft.base;
  }
  workspaceEntries=draft?.entries??remote.entries;
  if(draft){
   if(remote.generation!==draft.base.generation||draft.conflict)needAttention(remote);
   else void sendWorkspace();
  }else setWorkspaceStatus('Workspace saved.');
 }
 for(const file of ['wellness','workspaces','intelligence','experience','growth','focus-ledger','app','focus-first-today','shell','onboarding']){
  await new Promise((resolve,reject)=>{
   const script=document.createElement('script');
   script.src='/'+file+'.js';
   script.onload=resolve;script.onerror=reject;
   document.body.append(script);
  });
 }
 if(guestMode&&draft&&!conflict)void commitGuest();
}
startWorkspace().catch(()=>setWorkspaceStatus('Could not start Prep Desk. Reload to retry.','unavailable'));
