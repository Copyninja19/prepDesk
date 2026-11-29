// Native Node/HTTP measurements only. Run from the repository root after source edits settle.
import {performance} from 'node:perf_hooks';
import {spawnSync} from 'node:child_process';
import {readFile,stat,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {cpus,platform,release} from 'node:os';

const buildStarted=performance.now();
const build=spawnSync(process.execPath,['scripts/build.mjs'],{encoding:'utf8'});
if(build.status!==0)throw Error(build.stderr||build.stdout||'Build failed');
const buildMs=performance.now()-buildStarted;
const {startPreview}=await import('../../tests/preview.mjs');
const {server,url}=await startPreview();
const summary=values=>{
 const sorted=[...values].sort((a,b)=>a-b);
 return {samples:values.length,p50Ms:+sorted[Math.ceil(sorted.length*.5)-1].toFixed(3),p95Ms:+sorted[Math.ceil(sorted.length*.95)-1].toFixed(3)};
};
async function timed(path,options) {
 const started=performance.now(),response=await fetch(url+path,options);
 const body=Buffer.from(await response.arrayBuffer());
 if(!response.ok)throw Error(`${path}: ${response.status} ${body}`);
 return {ms:performance.now()-started,bytes:body.length,cacheControl:response.headers.get('cache-control'),body};
}
async function sampleAPI() {
 const options={headers:{Cookie:'preview_account=alice'}};
 await timed('/api/workspace',options); // Exclude the first connection/request from warm samples.
 const samples=[];
 for(let i=0;i<30;i++)samples.push(await timed('/api/workspace',options));
 return {...summary(samples.map(x=>x.ms)),responseBytes:samples[0].bytes};
}
try {
 const page=await timed('/?guest=1');
 const html=page.body.toString();
 const direct=[...html.matchAll(/(?:src|href)="(\/[^"#?]+)"/g)].map(x=>x[1]);
 const sync=await readFile('web/sync.js','utf8');
 const sequence=sync.match(/for\(const file of \[([^\]]+)\]\)/)?.[1];
 if(!sequence)throw Error('Dynamic startup script list changed; update measurement discovery.');
 const scripts=[...sequence.matchAll(/'([^']+)'/g)].map(x=>'/'+x[1]+'.js');
 const cssPaths=direct.filter(x=>x.endsWith('.css'));
 const fontPaths=[];
 for(const path of cssPaths) {
  const css=await readFile('web'+path,'utf8');
  for(const match of css.matchAll(/url\(['"]?(\/[^)'" ]+)['"]?\)/g))fontPaths.push(match[1]);
 }
 const paths=[...new Set([...direct,...scripts,...fontPaths])];
 const assets=[];
 for(const path of paths) {
  const data=await timed(path);
  assets.push({path,bytes:data.bytes,cacheControl:data.cacheControl});
 }
 const emptyAPI=await sampleAPI();
 const current=JSON.parse((await timed('/api/workspace',{headers:{Cookie:'preview_account=alice'}})).body);
 const entries={'prep-desk-v1':{stack:'',goal:5,queue:[],logs:Array.from({length:1000},(_,i)=>({
  id:'log-'+i,type:'DSA',topic:'Synthetic measurement',title:'Local history fixture '+i,date:'2026-11-28',minutes:25,notes:''
 }))}};
 await timed('/api/workspace',{method:'PUT',headers:{Cookie:'preview_account=alice',Origin:url,'Content-Type':'application/json'},body:JSON.stringify({
  scope:current.scope,revision:current.revision,generation:current.generation,mutation:crypto.randomUUID(),entries
 })});
 const thousandLogAPI=await sampleAPI();
 const worker=await readFile('dist/server/index.js');
 const result={
  measuredAt:new Date().toISOString(),environment:{node:process.version,platform:platform(),osRelease:release(),cpu:cpus()[0]?.model},
  scope:'Loopback Node HTTP adapter with in-memory SQLite; no throttling, compression, hosted edge, browser rendering or device measurements.',
  build:{singleRunMs:+buildMs.toFixed(3),workerBytes:(await stat('dist/server/index.js')).size,workerSHA256:createHash('sha256').update(worker).digest('hex')},
  guestDocument:{bytes:page.bytes,cacheControl:page.cacheControl},
  startupResources:{count:assets.length,totalBytes:assets.reduce((sum,x)=>sum+x.bytes,0),
   fontBytes:assets.filter(x=>/\.(ttf|woff2)$/.test(x.path)).reduce((sum,x)=>sum+x.bytes,0),assets},
  workspaceGET:{empty:emptyAPI,thousandLogs:thousandLogAPI},
  caveats:['Startup resource bytes count unique declared/dynamically loaded resources and CSS font references, not a browser waterfall.',
   'Local p50/p95 include response body receipt and exclude a warm-up request. They do not predict mobile/hosted latency.',
   'The history fixture exists only in the disposable local SQLite preview. No production or browser data is used.']
 };
 await writeFile(new URL(process.argv[2]||'./performance-baseline.json',import.meta.url),JSON.stringify(result,null,2)+'\n');
 console.log(JSON.stringify(result,null,2));
} finally {await new Promise(resolve=>server.close(resolve));}
