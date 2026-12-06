const routes=[
 ['dashboard','Today','today','Today'],
 ['queue','Planner','planner','Planner'],
 ['library','Practice','library','Practice Library'],
 ['exams','Exams','exams','Exam Preparation'],
 ['interviews','Interviews','interviews','Interview Calendar'],
 ['activity','Insights','insights','Insights'],
 ['focus','Focus','focus','Focus'],
 ['goals','Goals','check','Goals'],
 ['spaces','Workspaces','settings','Workspace preferences'],
 ['fitness','Fitness','diet','Fitness'],
 ['diet','Diet','diet','Diet'],
 ['profile','Profile','profile','Profile'],
 ['settings','Settings','settings','Settings']
];
function navLink([path,short,icon,long],compact=false){
 return '<a href="#'+path+'" aria-label="'+long+'" title="'+long+'">'+groveIcon(icon)+'<span>'+(compact?short:long)+'</span></a>';
}
$('desktopNav').innerHTML=routes.map(r=>navLink(r)).join('');
$('mobileNav').innerHTML=routes.slice(0,4).map(r=>navLink(r,true)).join('')+
 '<button type="button" id="openMore" aria-haspopup="dialog">'+groveIcon('plus')+'<span>More</span></button>';
$('moreNav').innerHTML=routes.slice(4).map(r=>navLink(r)).join('');
function renderGrowthNav(){
 const route=location.hash.slice(1).split('/')[0]||'dashboard',lookup=path=>routes.find(r=>r[0]===path),data=growthView();
 const core=['dashboard','focus','goals'];
 const exploreButton=(id)=>'<button type="button" id="'+id+'" aria-haspopup="dialog" aria-controls="moreMenu" aria-expanded="'+$('moreMenu').open+'">'+groveIcon('search')+'<span>Explore</span></button>';
 const desktop=core.map(path=>navLink(lookup(path))).join('')+exploreButton('desktopMore')+'<div class="growth-nav-footer">'+navLink(lookup('spaces'))+navLink(lookup('settings'))+'</div>';
 if($('desktopNav').dataset.growthMarkup!==desktop){$('desktopNav').innerHTML=desktop;$('desktopNav').dataset.growthMarkup=desktop}
 $('desktopMore').onclick=()=>$('moreMenu').showModal();
 const mobile=core.map(path=>navLink(lookup(path),true)).join('')+exploreButton('openMore');
 if($('mobileNav').dataset.growthMarkup!==mobile){$('mobileNav').innerHTML=mobile;$('mobileNav').dataset.growthMarkup=mobile}
 $('openMore').onclick=()=>$('moreMenu').showModal();
 const enabled=[...data.workspaces].filter(w=>w.enabled).sort((a,b)=>a.order-b.order);
 let more='<p class="more-nav-heading">Your shared tools</p>'+['dashboard','goals','queue','library','activity','fitness'].map(path=>navLink(lookup(path))).join('');
 const destinations=new Set();
 for(const w of enabled){const paths=w.kind==='student'?['exams','interviews']:w.kind==='work'?['interviews']:w.kind==='nutrition'?['diet']:[];more+='<p class="more-nav-heading">'+esc(w.name)+'</p>';for(const path of paths)if(!destinations.has(path)){more+=navLink(lookup(path));destinations.add(path)}if(!paths.length)more+='<p class="explore-context">Your goals and tasks stay together in the shared desk.</p>'}
 more+='<p class="more-nav-heading">Your environment</p>'+['spaces','profile','settings'].map(path=>navLink(lookup(path))).join('');
 if($('moreNav').dataset.growthMarkup!==more){$('moreNav').innerHTML=more;$('moreNav').dataset.growthMarkup=more}
 $('moreTitle').textContent='Explore';
 const current=route==='today'?'dashboard':route==='insights'?'activity':route;
 for(const link of document.querySelectorAll('nav a')){const active=link.hash==='#'+current;link.classList.toggle('active',active);if(active)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current')}
 $('openMore').classList.toggle('active',!['dashboard','today','focus','goals'].includes(route));
}
$('log').hidden=false;
document.querySelector('[data-open-search]').hidden=false;
document.querySelector('[data-open-search]').innerHTML=groveIcon('search')+'<span>Search</span><kbd>⌘ K</kbd>';
$('themeToggle').hidden=false;

$('deskThemeSwitch').onclick=()=>$('themeToggle').click();
$('deskSearch').innerHTML=groveIcon('search');
$('deskSearch').onclick=()=>document.querySelector('[data-open-search]').click();
const sidebarToggle = $('sidebarToggle');
const desktopSidebar = $('desktopSidebar');
sidebarToggle.hidden = false;
sidebarToggle.innerHTML = '<span class="sidebar-menu-icon" aria-hidden="true"><i></i><i></i><i></i></span>';

function applySidebar(open = false, restoreFocus = false) {
 document.body.classList.toggle('sidebar-open', open);
 sidebarToggle.setAttribute('aria-expanded', String(open));
 sidebarToggle.setAttribute('aria-label', open ? 'Close sidebar' : 'Open sidebar');
 if (restoreFocus) sidebarToggle.focus();
}

sidebarToggle.addEventListener('click', () => {
 applySidebar(!document.body.classList.contains('sidebar-open'));
});
desktopSidebar.addEventListener('click', event => {
 if (event.target.closest('a')) applySidebar();
});
document.addEventListener('keydown', event => {
 if (event.key !== 'Escape' || !document.body.classList.contains('sidebar-open')) return;
 if (event.defaultPrevented || document.querySelector('dialog[open]') || document.body.classList.contains('focus-session-active')) return;
 applySidebar(false, true);
});
document.addEventListener('click', event => {
 if (document.body.classList.contains('sidebar-open') && !event.target.closest('#desktopSidebar, #sidebarToggle')) applySidebar();
});
matchMedia('(max-width: 850px)').addEventListener('change', () => applySidebar());
function refreshGroveShell(){
 const route=location.hash.slice(1).split('/')[0]||'dashboard';
 document.body.classList.toggle('showing-today',['today','dashboard'].includes(route));
 document.body.classList.add('reference-page');
 document.querySelector('.desk-mast').hidden=false;
 $('deskProfile').textContent=$('initials').textContent;
 const section=route==='profile'?'#profile':route==='focus'?'#focus':['diet','fitness'].includes(route)?'#fitness':['dashboard','today','queue'].includes(route)?'#dashboard':'#explore';
 for(const a of document.querySelectorAll('.desk-mast nav a, #deskProfile')){if(a.hash===section)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')}
 const selected=routes.find(r=>r[0]===route);
 $('workspaceCrumb').textContent='Your desk / '+(selected?.[3]||(route==='insights'?'Insights':'Today'));
 const link=document.querySelector('[data-focus-return]'),current=focusView();
 if(current.active&&route!=='focus'){
  link.innerHTML=groveIcon(current.status==='running'?'pause':'focus')+'<span>'+(current.status==='elapsed'?'Session finished':current.status==='paused'?'Paused':'In focus')+'</span><span data-live-clock>'+formatClock(current.remaining)+'</span>';
 }
 const pause=$('focusPause');
 pause.hidden=!current.active||route==='focus'||route==='dashboard'||current.status==='elapsed';
 pause.innerHTML=groveIcon(current.status==='running'?'pause':'play');
 pause.setAttribute('aria-label',current.status==='running'?'Pause focus timer':'Resume focus timer');
 $('themeToggle').innerHTML=groveIcon('theme');
 document.body.classList.toggle('immersive-focus',route==='focus');
 if(typeof renderOnboarding==='function')renderOnboarding();
}
$('openMore').onclick=()=>$('moreMenu').showModal();
$('closeMore').onclick=()=>$('moreMenu').close();
$('moreNav').addEventListener('click',event=>{
 const link=event.target.closest('a');if(!link)return;
 event.preventDefault();$('moreMenu').dataset.destination=link.hash;$('moreMenu').close();
});
// Give every app dialog its own history entry so Android/browser Back dismisses
// the open layer before changing the page beneath it. Native dialog focus and
// Escape behavior remain intact.
for(const dialog of document.querySelectorAll('dialog')){
 const nativeShow=dialog.showModal.bind(dialog);
 dialog.showModal=()=>{
  if(dialog.open)return;
  dialog.workspaceHistoryToken=crypto.randomUUID();
  dialog.workspaceReturnFocus=document.activeElement;
  history.pushState({...history.state,prepDeskDialog:dialog.workspaceHistoryToken},'',location.href);
  nativeShow();
  if(dialog.id==='moreMenu')for(const id of ['openMore','desktopMore'])$(id)?.setAttribute('aria-expanded','true');
 };
 dialog.addEventListener('close',()=>{
  if(dialog.open)return;
  const destination=dialog.dataset.destination,selector=dialog.workspaceDestinationSelector||'#view h1';delete dialog.dataset.destination;delete dialog.workspaceDestinationSelector;
  const navigate=()=>{if(destination)navigateWorkspace(destination,selector)};
  if(history.state?.prepDeskDialog===dialog.workspaceHistoryToken){
   if(destination)window.addEventListener('popstate',navigate,{once:true});
   history.back();
  }else navigate();
  if(dialog.id==='moreMenu')for(const id of ['openMore','desktopMore'])$(id)?.setAttribute('aria-expanded','false');
  if(!destination&&dialog.workspaceReturnFocus?.isConnected)dialog.workspaceReturnFocus.focus({preventScroll:true});
 });
}
window.addEventListener('popstate',()=>{
 for(const dialog of document.querySelectorAll('dialog[open]'))if(history.state?.prepDeskDialog!==dialog.workspaceHistoryToken)dialog.close();
});
$('themeToggle').onclick=()=>{
 writeLocal(themeKey,document.documentElement.dataset.theme==='dark'?'light':'dark');
 applyTheme();refreshGroveShell();
};
document.addEventListener('change',event=>{
 if(event.target.id==='themePreference'){
  writeLocal(themeKey,event.target.value);applyTheme();refreshGroveShell();
 }
});
document.querySelector('.skip-link').addEventListener('click',event=>{event.preventDefault();$('view').focus()});
let pendingRouteFocus=null;
function focusWorkspace(selector,preventScroll=false){
 const target=document.querySelector(selector)||document.querySelector('#view h1');
 if(!target)return;
 if(!target.matches('button,input,select,a,[tabindex]'))target.tabIndex=-1;
 target.focus({preventScroll});
}
function navigateWorkspace(hash,selector='#view h1'){
 const layer=history.state?.prepDeskDialog&&[...document.querySelectorAll('dialog')].find(dialog=>dialog.workspaceHistoryToken===history.state.prepDeskDialog);
 if(layer){layer.dataset.destination=hash;layer.workspaceDestinationSelector=selector;if(layer.open)layer.close();return}
 if(location.hash===hash){render();focusWorkspace(selector);return}
 pendingRouteFocus={hash,selector};location.hash=hash;
}
window.addEventListener('hashchange',event=>{
 if(new URL(event.newURL).hash!==location.hash)return;
 const pending=pendingRouteFocus?.hash===location.hash?pendingRouteFocus:null;
 pendingRouteFocus=null;window.scrollTo(0,0);
 focusWorkspace(pending?.selector||'#view h1',!pending);
});
window.addEventListener('workspacechange',render);
document.addEventListener('keydown',event=>{
 if(event.altKey&&event.shiftKey&&event.key.toLowerCase()==='n'&&!document.querySelector('dialog[open]')&&!deleting){
  event.preventDefault();openEditor('task');
 }
});
installExperience();
applySidebar();
render();
