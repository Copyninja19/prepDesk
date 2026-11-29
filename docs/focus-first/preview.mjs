import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
const file=new URL('./prototype.html',import.meta.url);
createServer(async(req,res)=>{if(req.url.split('?')[0]!=='/'){res.writeHead(404);return res.end()}res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(await readFile(file))}).listen(8094,'127.0.0.1',()=>console.log('Focus-first approval study: http://127.0.0.1:8094/'));
