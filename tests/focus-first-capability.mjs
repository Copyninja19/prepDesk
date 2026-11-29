import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import vm from 'node:vm';import worker from '../dist/server/index.js';import {openDatabase} from './database.mjs';
const model=vm.runInNewContext(readFileSync('web/growth-model.js','utf8')+';({growthDefaults})');
const origin='https://prep.test';
const req=(DB,method='GET',body)=>worker.fetch(new Request(origin+'/api/workspace',{method,headers:{'oai-authenticated-user-id':'alice',Origin:origin,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})}),{DB});
const write=(base,entries,clientSchema=3)=>({...base,entries,clientSchema,mutation:crypto.randomUUID()});
test('older foundation clients cannot erase focus-first extensions; reads and explicit deletion remain compatible',async()=>{
 const DB=openDatabase();const entries={'prep-desk-growth-v3':JSON.parse(JSON.stringify(model.growthDefaults({})))};entries['prep-desk-growth-v3'].focusSettings={dailyTargetMinutes:120,breakMinutes:5};
 await DB.prepare('INSERT INTO workspace(user_id,revision,generation,mutation,payload) VALUES(?,1,0,?,?)').bind('alice','fixture',JSON.stringify(entries)).run();
 const base=await(await req(DB)).json();const legacy=structuredClone(entries);delete legacy['prep-desk-growth-v3'].focusSettings;
 const response=await req(DB,'PUT',write(base,legacy));assert.equal(response.status,426);assert.equal((await response.json()).minimumClientSchema,4);
 assert.deepEqual((await(await req(DB)).json()).entries,entries);
 assert.equal((await req(DB,'DELETE',write(base,undefined))).status,200);
});
test('new client can preserve legacy records and save additive preferences with replay protection',async()=>{
 const DB=openDatabase(),base=await(await req(DB)).json();const entries={'prep-desk-growth-v3':JSON.parse(JSON.stringify(model.growthDefaults({})))};entries['prep-desk-growth-v3'].focusSettings={dailyTargetMinutes:120,breakMinutes:5};const body=write(base,entries,4);
 assert.equal((await req(DB,'PUT',body)).status,200);assert.equal((await req(DB,'PUT',body)).status,200);
});

test('old writer racing focus-first adoption cannot bypass the atomic SQL guard',async()=>{
 const DB=openDatabase(),foundation={'prep-desk-growth-v3':JSON.parse(JSON.stringify(model.growthDefaults({})))};
 const initial=await(await req(DB)).json();assert.equal((await req(DB,'PUT',write(initial,foundation,3))).status,200);
 const base=await(await req(DB)).json(),adopted=structuredClone(foundation);adopted['prep-desk-growth-v3'].focusSettings={dailyTargetMinutes:120,breakMinutes:5};let injected=false;
 const raceDB={prepare(sql){const statement=DB.prepare(sql);return{bind(...values){const bound=statement.bind(...values);return{...bound,async run(){if(!injected&&sql.startsWith('UPDATE workspace')){injected=true;await DB.prepare('UPDATE workspace SET payload = ? WHERE user_id = ?').bind(JSON.stringify(adopted),'alice').run()}return bound.run()}}}}}};
 const response=await req(raceDB,'PUT',write(base,foundation,3));assert.equal(response.status,426);assert.deepEqual((await(await req(DB)).json()).entries,adopted);
});
test('malformed older-client goal shapes reject as input instead of crashing the capability gate',async()=>{const DB=openDatabase(),base=await(await req(DB)).json(),entries={'prep-desk-growth-v3':{schemaVersion:3,goals:{bad:true}}};assert.equal((await req(DB,'PUT',write(base,entries,3))).status,400)});
