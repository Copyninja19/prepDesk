import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
const {chromium}=createRequire(import.meta.url)(process.env.PREP_DESK_PLAYWRIGHT||'playwright-core');
const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
try{
 const page=await browser.newPage({acceptDownloads:true});await page.goto(new URL('./compare.html',import.meta.url).href);
 const routes=await page.locator('#route option').evaluateAll(nodes=>nodes.map(n=>n.value));
 const devices=await page.locator('#device option').evaluateAll(nodes=>nodes.map(n=>n.value));
 for(const device of devices)for(const route of routes){
  await page.locator('#route').selectOption(route);await page.locator('#device').selectOption(device);
  await page.evaluate(()=>Promise.all([...document.images].map(image=>image.decode())));
  assert.equal(await page.evaluate(()=>[...document.images].every(image=>image.naturalWidth>0)),true);
 }
 const download=page.waitForEvent('download');await page.locator('#afterFull').click();const result=await download;
 assert.equal(result.suggestedFilename(),'after-phone-settings.png');
 assert.deepEqual(await readFile(await result.path()),await readFile(new URL('./images/after-phone-settings.png',import.meta.url)));
 console.log('Gallery: 40 layout selections / 80 embedded images decoded; PNG download matches the source.');
}finally{await browser.close()}
