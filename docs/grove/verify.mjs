import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PREP_DESK_PLAYWRIGHT);
const b=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
const url=pathToFileURL(resolve('docs/grove/prototype.html')).href;
try{
 const p=await b.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
 for(const theme of ['light','dark'])for(const [device,width,height] of [['desktop',1440,1000],['mobile',390,844]]){
 await p.setViewportSize({width,height});
 for(const page of ['today','practice','exams','interviews']){
 await p.goto(url+'?theme='+theme+'&page='+page+(page==='practice'&&device==='mobile'?'&reading=1':''));
 await p.evaluate(()=>document.fonts.ready);
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,theme+' '+device+' '+page);
 await p.screenshot({path:'docs/grove/images/'+theme+'-'+device+'-'+page+'.png'});
 }
 }
 await p.goto(url);await p.getByRole('button',{name:'Start focus',exact:true}).click();await p.getByRole('button',{name:'Pause',exact:true}).waitFor();
 await p.getByRole('button',{name:'Log session',exact:true}).click();await p.getByRole('button',{name:'Save session',exact:true}).click();await p.locator('.notice').filter({hasText:'Session logged. Task remains in your plan.'}).waitFor();
 await p.locator('.bottomnav [data-page=practice]').click();await p.locator('[data-note="0"]').click();await p.getByRole('button',{name:'Reveal answer',exact:true}).click();await p.getByRole('button',{name:'Good',exact:true}).click();
 await p.locator('.bottomnav [data-page=exams]').click();await p.locator('[data-unit="1"]').check();await p.getByText('3 / 4 topics checked',{exact:true}).waitFor();
 await p.locator('.bottomnav [data-page=interviews]').click();await p.locator('#outcome').selectOption('Completed');await p.locator('.notice').filter({hasText:'Round updated in this preview.'}).waitFor();
 await p.keyboard.press('Control+k');await p.getByRole('searchbox').fill('indexes');await p.locator('#results button').first().click();
 assert.deepEqual(errors,[]);console.log('16 screen captures, no overflow or runtime errors; focus, log, recall, syllabus, round status and search passed.');
}finally{await b.close()}
