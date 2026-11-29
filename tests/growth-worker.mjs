import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import worker from '../dist/server/index.js';
import {openDatabase} from './database.mjs';
const context=vm.createContext({});
vm.runInContext(readFileSync(new URL('../web/growth-model.js',import.meta.url),'utf8'),context);
const legacy={'prep-desk-v1':{stack:'Node',goal:5,queue:[{id:'task',type:'DSA',topic:'Graphs',title:'Study',minutes:20}],logs:[]}};
const foundation=()=>({...structuredClone(legacy),'prep-desk-growth-v3':context.growthDefaults(legacy)});
const origin='https://prep.test';
function setup(DB=openDatabase()) {
  return async(method='GET',body)=>worker.fetch(new Request(origin+'/api/workspace',{method,headers:{'oai-authenticated-user-id':'alice',Origin:origin,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})}),{DB});
}
const next=(snapshot,entries,clientSchema=3)=>({scope:snapshot.scope,revision:snapshot.revision,generation:snapshot.generation,mutation:crypto.randomUUID(),entries,...(clientSchema===undefined?{}:{clientSchema})});
test('migration preserves legacy, allows dynamic categories, gates stale clients and prevents downgrade',async()=>{
  const request=setup(), initial=await(await request()).json();
  const migrated=foundation();
  assert.equal((await request('PUT',next(initial,migrated,2))).status,426);
  const write=next(initial,migrated);
  assert.equal((await request('PUT',write)).status,200);
  assert.equal((await request('PUT',write)).status,200);
  const latest=await(await request()).json();
  assert.deepEqual(latest.entries['prep-desk-v1'],legacy['prep-desk-v1']);
  for(const body of [next(latest,legacy,2),next(latest,legacy),next(initial,legacy,2)]) {
    const res=await request('PUT',body);assert.equal(res.status,426);assert.equal((await res.json()).upgradeRequired,true);
  }
  const dynamic=structuredClone(latest.entries);
  dynamic['prep-desk-growth-v3'].categories.push({id:'reading',name:'Reading',parentId:null});
  dynamic['prep-desk-v1'].queue[0].type='Reading';
  assert.equal((await request('PUT',next(latest,dynamic))).status,200);
  dynamic['prep-desk-v1'].queue[0].type='Undefined';
  assert.equal((await request('PUT',next(latest,dynamic))).status,400);
});
test('CAS migration races, response loss, explicit deletion and resurrection guards',async()=>{
  const request=setup(), initial=await(await request()).json();
  const a=next(initial,foundation()), b=next(initial,foundation());
  const responses=await Promise.all([request('PUT',a),request('PUT',b)]);
  assert.deepEqual(responses.map(x=>x.status).sort(),[200,409]);
  const latest=await(await request()).json(), winner=responses[0].status===200?a:b;
  assert.equal((await request('PUT',winner)).status,200);
  const deletion=next(latest,undefined,2), deletedResponse=await request('DELETE',deletion);
  assert.equal(deletedResponse.status,200);
  const deleted=await deletedResponse.json();assert.equal(deleted.generation,1);assert.deepEqual(deleted.entries,{});
  assert.equal((await request('DELETE',deletion)).status,200);
  assert.equal((await request('PUT',next(latest,foundation()))).status,409);
  assert.equal((await request('PUT',next(deleted,foundation()))).status,200);
});
test('atomic schema predicate blocks an older write racing migration after its gate read',async()=>{
  const DB=openDatabase();
  const normal=setup(DB), initial=await(await normal()).json();
  let injected=false;
  const racing={prepare(sql){
    const statement=DB.prepare(sql);
    return {bind(...values){
      const bound=statement.bind(...values);
      return {...bound,async run(){
        if(!injected && sql.startsWith('UPDATE workspace')) {
          injected=true;
          assert.equal((await normal('PUT',next(initial,foundation()))).status,200);
        }
        return bound.run();
      }};
    }};
  }};
  const old=setup(racing);
  const response=await old('PUT',next({...initial,revision:1},legacy,2));
  assert.equal(response.status,426);
  assert.equal((await(await normal()).json()).entries['prep-desk-growth-v3'].schemaVersion,3);
});
