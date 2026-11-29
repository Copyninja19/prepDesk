import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
const source=await readFile(new URL('./prototype.html',import.meta.url));
const server=createServer((request,response)=>{
 const path=new URL(request.url,'http://localhost').pathname;
 if(!['/','/prototype.html'].includes(path)){response.writeHead(404);return response.end('Not found')}
 response.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});response.end(source);
});
server.listen(8091,'127.0.0.1',()=>console.log('Prep Desk 3.0 design study: http://127.0.0.1:'+server.address().port+'/'));
server.on('error',error=>{if(error.code==='EADDRINUSE')server.listen(0,'127.0.0.1');else throw error});
