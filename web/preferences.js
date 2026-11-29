const themeKey='prep-desk-theme';
const systemTheme=matchMedia('(prefers-color-scheme: dark)');
function focusStorageKey(guest,owner,generation){
 return 'prep-desk:focus:'+(guest?'guest':owner)+':'+generation;
}
function clearFocusStorage(guest,owner,currentGeneration){
 const prefix=focusStorageKey(guest,owner,'');
 try{
  for(let i=localStorage.length-1;i>=0;i--){
   const key=localStorage.key(i);
   if(key?.startsWith(prefix)&&(guest||Number(key.slice(prefix.length))<currentGeneration))localStorage.removeItem(key);
  }
  return true;
 }catch{return false}
}
function readLocal(key,fallback=null){
 try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}
}
function writeLocal(key,value){
 try{localStorage.setItem(key,JSON.stringify(value));return true}
 catch{
  const status=document.querySelector('.storage');
  if(status){status.setAttribute('role','status');status.textContent='Browser storage is unavailable. Changes may disappear when you reload.'}
  return false;
 }
}
function applyTheme(){
 const chosen=readLocal(themeKey,'system');
 const dark=chosen==='dark'||(chosen==='system'&&systemTheme.matches);
 document.documentElement.dataset.theme=dark?'dark':'light';
 document.querySelector('meta[name="theme-color"]').content=dark?'#141516':'#f6f6f2';
 const toggle=document.getElementById('themeToggle');
 if(toggle){
  toggle.textContent=dark?'☀':'☾';
  toggle.setAttribute('aria-label',dark?'Switch to light mode':'Switch to dark mode');
  toggle.title=toggle.getAttribute('aria-label');
 }
 const picker=document.getElementById('themePreference');
 if(picker)picker.value=chosen;
}
applyTheme();
systemTheme.addEventListener('change',applyTheme);
