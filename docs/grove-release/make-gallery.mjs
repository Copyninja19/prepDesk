import {readFile,writeFile} from 'node:fs/promises';
const root=new URL('./',import.meta.url),captures=JSON.parse(await readFile(new URL('captures.json',root),'utf8')),images={};
for(const capture of captures){
 const key=[capture.version,capture.device,capture.route].join('-');
 images[key]='data:image/png;base64,'+(await readFile(new URL('images/'+key+'.png',root))).toString('base64');
}
const template=await readFile(new URL('gallery-template.html',root),'utf8');
await writeFile(new URL('compare.html',root),template.replace('__GROVE_IMAGES__',JSON.stringify(images)));
console.log('Built self-contained gallery with '+Object.keys(images).length+' images.');
