import {readFile,writeFile} from 'node:fs/promises';
let rows='';
for(const view of ['today','task','goal','focus'])for(const size of ['desktop','mobile'])for(const theme of ['light','dark']){
 const name=`${view}-${size}-${theme}.png`;
 rows+=`<h2>${view} · ${size} · ${theme}</h2><div class="pair ${size}">`;
 for(const [label,path] of [['Before refinement','before/images/'+name],['Refined prototype','images/'+name]])rows+=`<figure><figcaption>${label}</figcaption><img alt="${label} ${view} ${size} ${theme}" src="data:image/png;base64,${(await readFile('docs/focus-first/'+path)).toString('base64')}"></figure>`;
 rows+='</div>';
}
await writeFile('docs/focus-first/comparison.html',`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Focus-first refinement comparison</title><style>body{background:#f6f6f2;color:#22334b;font:14px/1.5 system-ui;padding:24px}h2{font-size:18px;margin-top:40px}.pair{display:grid;grid-template-columns:1fr 1fr;gap:20px}.mobile{max-width:800px}figure{margin:0}img{width:100%}@media(max-width:700px){.pair{grid-template-columns:1fr}}</style><h1>Focus-first · Focused refinement</h1><p>Original Stage A → refined Stage A. Identical records, viewport and theme. <a href="implementation/gallery.html">Working Stage B application screenshots</a>.</p>${rows}</html>`);
console.log('Wrote 16 matched before/after pairs.');
