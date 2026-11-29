// Disposable two-tab legacy guest startup drill. No real accounts or browser profile.
import {createRequire} from 'node:module';
import {writeFile} from 'node:fs/promises';
import {startPreview} from '../../tests/preview.mjs';
const {chromium}=createRequire(import.meta.url)(process.env.PREP_DESK_PLAYWRIGHT||'playwright-core');
const {server,url}=await startPreview();
const browser=await chromium.launch({executablePath:process.env.PREP_DESK_EDGE||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
const result={cycles:0,failures:[],scope:'Disposable two-tab guest startup with legacy records; not a performance benchmark.'};
try{
 for(let i=0;i<20;i++){
  const context=await browser.newContext(),errors=[];
  context.on('page',page=>{page.setDefaultTimeout(15000);page.on('pageerror',error=>errors.push(error.message));page.on('requestfailed',request=>errors.push(request.url()+': '+request.failure()?.errorText))});
  try{
   const first=await context.newPage();await first.goto(url+'/?guest=1#queue');await first.locator('[data-act=addTask]').first().waitFor();
   await first.evaluate(()=>localStorage.setItem('guest:prep-desk-v1',JSON.stringify({stack:'',goal:5,queue:[{id:'original',type:'DSA',topic:'Trees',title:'Original task',minutes:10}],logs:[]})));
   await first.reload();
   const second=await context.newPage();await second.goto(url+'/?guest=1#queue');await second.locator('[data-act=addTask]').first().waitFor();
   if(await second.locator('[data-act=editTask]').count()!==1)throw Error('Legacy task was not available');
   result.cycles++;
  }catch(error){
   const states=await Promise.all(context.pages().map(page=>page.evaluate(()=>({url:location.href,view:document.getElementById('view')?.innerText,status:document.querySelector('.storage')?.textContent})).catch(()=>null)));
   result.failures.push({cycle:i,error:error.message,errors,states});break;
  }finally{await context.close()}
 }
 await writeFile(new URL('./startup-stress.json',import.meta.url),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
 if(result.failures.length)process.exitCode=1;
}finally{await browser.close();server.close()}
