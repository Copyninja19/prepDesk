import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createRequire} from 'node:module';
import {startPreview} from './preview.mjs';
const {chromium}=createRequire(import.meta.url)(process.env.PREP_DESK_PLAYWRIGHT||'C:/Users/copyn/AppData/Local/Temp/prepdesk-browser/node_modules/playwright-core');
async function setup(t){
 const {server,url}=await startPreview();t.after(()=>server.close());
 const browser=await chromium.launch({executablePath:process.env.PREP_DESK_EDGE||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});t.after(()=>browser.close());
 const context=await browser.newContext({viewport:{width:390,height:844}});
 const page=await context.newPage();page.setDefaultTimeout(6000);
 await page.goto(url+'/?guest=1#dashboard');await page.locator('#view h1').waitFor();
 return {page,context,url};
}
test('fresh setup is optional and skip does not write or seed workspace data',async t=>{
 const {page}=await setup(t);
 await page.getByRole('button',{name:'Choose areas',exact:true}).waitFor();
 assert.equal(await page.locator('dialog[open]').count(),0);
 assert.equal(await page.evaluate(()=>workspaceEntries['prep-desk-growth-v3']),undefined);
 await page.getByRole('button',{name:'Skip setup',exact:true}).click();
 assert.equal(await page.evaluate(()=>workspaceEntries['prep-desk-growth-v3']),undefined);
 await page.reload();await page.locator('#view h1').waitFor();
 assert.equal(await page.locator('#deskOnboarding').count(),0);
 assert.equal(await page.evaluate(()=>state.queue.length+state.logs.length),0);
});
test('multiple setup areas save canonical preferences and survive reload without sample records',async t=>{
 const {page}=await setup(t);
 await page.getByRole('button',{name:'Choose areas',exact:true}).click();
 await page.getByLabel('Studying',{exact:true}).check();await page.getByLabel('Activities',{exact:true}).check();
 await page.getByRole('button',{name:'Save areas',exact:true}).click();
 await page.getByRole('status').filter({hasText:'Your areas are ready'}).waitFor();
 assert.equal(await page.locator('#deskOnboarding').getAttribute('aria-labelledby'),'onboardingTitle');assert.equal(await page.locator('#onboardingTitle').count(),1);
 await page.reload();await page.locator('#view h1').waitFor();
 assert.deepEqual(await page.evaluate(()=>growth.workspaces.filter(w=>w.enabled).map(w=>w.id)),['student','activities']);
 assert.equal(await page.evaluate(()=>growth.goals.length+state.queue.length+state.logs.length),0);
 await page.getByRole('button',{name:/^(More|Explore)$/,exact:true}).click();
 await page.getByRole('link',{name:'Workspace preferences',exact:true}).filter({visible:true}).click();
 await page.getByRole('heading',{name:'Your workspaces',exact:true}).waitFor();
 assert.equal(await page.locator('.growth-workspace-row').count(),4);
});
test('existing users get an invitation and setup preserves records and existing areas',async t=>{
 const {page}=await setup(t);
 await page.evaluate(async()=>{state.queue=[{id:'kept-task',title:'My existing task',type:'General',topic:'Reading',minutes:10}];save();await workspaceSettled();render()});
 await page.reload();await page.getByRole('button',{name:'Choose areas',exact:true}).waitFor();
 assert.equal(await page.getByRole('heading',{name:'Make this desk yours'}).count(),0);
 await page.getByRole('button',{name:'Choose areas',exact:true}).click();
 await page.getByLabel('Studying',{exact:true}).check();await page.getByRole('button',{name:'Save areas',exact:true}).click();
 await page.getByRole('status').filter({hasText:'Your areas are ready'}).waitFor();
 assert.equal(await page.evaluate(()=>state.queue[0].id),'kept-task');
 assert.equal(await page.evaluate(()=>growth.workspaces.find(w=>w.id==='work').enabled),true);
});
test('shared browser keeps onboarding dismissal scoped to each account and guest',async t=>{
 const {page,url}=await setup(t);
 await page.getByRole('button',{name:'Skip setup',exact:true}).click();
 await page.goto(url+'/__test_signin?actor=alice');await page.goto(url+'/#dashboard');
 await page.getByRole('button',{name:'Choose areas',exact:true}).waitFor();await page.getByRole('button',{name:'Skip setup',exact:true}).click();
 await page.goto(url+'/__test_signin?actor=bob');await page.goto(url+'/#dashboard');
 await page.getByRole('button',{name:'Choose areas',exact:true}).waitFor();
 assert.equal(await page.evaluate(()=>workspaceEntries['prep-desk-growth-v3']),undefined);
 await page.goto(url+'/__test_signin?actor=alice');await page.goto(url+'/#dashboard');await page.locator('#view h1').waitFor();
 assert.equal(await page.locator('#deskOnboarding').count(),0);
});
test('Back and Escape dismiss mobile dialogs before leaving the page, and navigation remains available',async t=>{
 const {page}=await setup(t);await page.getByRole('button',{name:'Skip setup',exact:true}).click();
 await page.getByRole('button',{name:/^(More|Explore)$/,exact:true}).click();await page.locator('#moreMenu[open]').waitFor();
 await page.goBack();await page.locator('#moreMenu').waitFor({state:'hidden'});assert.equal(new URL(page.url()).hash,'#dashboard');
 await page.getByRole('button',{name:/^(More|Explore)$/,exact:true}).click();await page.locator('#moreNav a[href="#queue"]').click();await page.getByRole('heading',{name:'Next tasks',exact:true}).waitFor();await page.locator('#mobileNav a[href="#goals"]').click();
 await page.getByRole('heading',{name:'Goals',exact:true}).waitFor();
 await page.getByRole('button',{name:'Add goal',exact:true}).click();await page.getByLabel('Goal title').fill('Unsubmitted draft');
 await page.goBack();await page.locator('#dialog').waitFor({state:'hidden'});assert.equal(new URL(page.url()).hash,'#goals');
 await page.getByRole('button',{name:'Add goal',exact:true}).click();await page.keyboard.press('Escape');await page.locator('#dialog').waitFor({state:'hidden'});
 assert.equal(await page.evaluate(()=>growth.goals.length),0);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
});
test('workspace navigation shows each destination once and supports enlarged text on a small phone',async t=>{
 const {page}=await setup(t);
 await page.getByRole('button',{name:'Choose areas',exact:true}).click();
 await page.getByLabel('Studying',{exact:true}).check();await page.getByLabel('Work',{exact:true}).check();await page.getByRole('button',{name:'Save areas',exact:true}).click();
 await page.getByRole('status').filter({hasText:'Your areas are ready'}).waitFor();
 assert.equal(await page.locator('#moreNav a[href="#interviews"]').count(),1);
 assert.equal(await page.locator('#desktopNav a[href="#goals"]').count(),1);
 await page.setViewportSize({width:320,height:640});await page.addStyleTag({content:'html{font-size:125%}'});
 await page.getByRole('button',{name:/^(More|Explore)$/,exact:true}).click();
 for(const name of ['Exam Preparation','Interview Calendar'])assert.equal(await page.locator('#moreNav').getByRole('link',{name,exact:true}).isVisible(),true);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
});
test('muted text meets normal-text contrast against the light and dark desk surfaces',async t=>{
 const {page}=await setup(t);
 const contrast=await page.evaluate(()=>{
  const luminance=hex=>{let text=hex.trim().replace('#','');if(text.length===3)text=[...text].map(x=>x+x).join('');const rgb=text.match(/../g).map(x=>parseInt(x,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722};
  const values=[];
  for(const theme of ['light','dark']){document.documentElement.dataset.theme=theme;const style=getComputedStyle(document.documentElement),foreground=luminance(style.getPropertyValue('--muted'));for(const surface of ['--paper','--panel','--surface-alt']){const background=luminance(style.getPropertyValue(surface));values.push({theme,surface,ratio:(Math.max(foreground,background)+.05)/(Math.min(foreground,background)+.05)})}}
  return values;
 });
 for(const {theme,surface,ratio} of contrast)assert.ok(ratio>=4.5,theme+' muted on '+surface+': '+ratio.toFixed(2));
});

test('injection-shaped category names remain plain text in actual task and activity dialogs',async t=>{
 const {page}=await setup(t);
 const category='</option></select><img src=x onerror="window.x=1">';
 await page.evaluate(async category=>{growth.categories=[{id:'plain-category',name:category,parentId:null}];workspaceWrite(growthKey,growth);await workspaceSettled()},category);
 for(const mode of ['task','log']){
  await page.evaluate(mode=>openEditor(mode),mode);await page.locator('#dialog[open]').waitFor();
  assert.equal(await page.locator('#fields img').count(),0);
  assert.ok((await page.locator('#fields [name=type] option').allTextContents()).includes(category));
  assert.equal(await page.evaluate(()=>window.x),undefined);
  await page.getByRole('button',{name:'Cancel',exact:true}).click();
  await page.waitForFunction(()=>!document.getElementById('dialog').open&&!history.state?.prepDeskDialog);
 }
});
