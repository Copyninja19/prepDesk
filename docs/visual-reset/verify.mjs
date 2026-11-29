import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const {chromium}=createRequire(import.meta.url)(process.env.PREP_DESK_PLAYWRIGHT);
const b=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
try{
const p=await b.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(pathToFileURL(resolve('docs/visual-reset/prototypes.html')).href);
for(const c of ['fieldwork','signal','atelier']){
 await p.locator('[data-concept='+c+']').click();
 for(const [name,width] of [['desktop',1440],['mobile',390]]){
 await p.setViewportSize({width,height:name==='desktop'?1024:844});
 await p.screenshot({path:'docs/visual-reset/'+c+'-'+name+'.png'});
 if(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth))throw Error(c+' overflows '+name);
 }
 await p.locator('[data-action=search]').click();await p.getByRole('textbox',{name:'Search records'}).fill('indexes');await p.locator('#results button').click();
 await p.locator('[data-page=More]').last().click();await p.locator('#more [data-page=Exams]').click();
}
console.log('Six screenshots captured, no overflow. Runtime errors',JSON.stringify(errors));if(errors.length)process.exitCode=1;
}finally{await b.close()}
