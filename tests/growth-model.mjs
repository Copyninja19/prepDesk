import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const context = vm.createContext({});
vm.runInContext(readFileSync(new URL('../web/growth-model.js',import.meta.url),'utf8'),context);
const {growthDefaults,validGrowth} = context;
const entries = {'prep-desk-v1':{stack:'Node',goal:5,queue:[{id:'same',type:'DSA',topic:'Graph',title:'Study',minutes:25,unknown:{keep:true}}],logs:[{id:'same',type:'Reading',topic:'Book',title:'Read',minutes:10,date:'2026-11-21',notes:''}]},'prep-desk-college-diet-v1':{name:'A',subjects:[],exams:[],meals:[]}};
const clone = value => JSON.parse(JSON.stringify(value));
test('deterministic additive defaults preserve legacy records exactly and repeat idempotently',()=>{
  const before=JSON.stringify(entries), growth=growthDefaults(entries);
  assert.equal(JSON.stringify(entries),before);
  assert.deepEqual(clone(growth),clone(growthDefaults(entries)));
  assert.deepEqual(clone(growthDefaults({...entries,'prep-desk-growth-v3':growth})),clone(growth));
  assert.deepEqual(clone(growth.categories.map(x=>x.name)),['DSA','Reading']);
  assert.equal(growth.workspaces.find(x=>x.id==='work').enabled,true);
  assert.equal(growth.workspaces.find(x=>x.id==='student').enabled,false);
  assert.equal(growth.goals.length,0);
  assert.equal(validGrowth(growth,entries),true);
  assert.equal(validGrowth(growthDefaults({}),{}),true);
  assert.deepEqual(clone(growthDefaults({}).categories.map(x=>x.name)),['General']);
  const added=clone(entries);added['prep-desk-v1'].queue.push({...added['prep-desk-v1'].queue[0],id:'another',type:'Art'});
  assert.equal(growthDefaults(added).categories.find(x=>x.name==='DSA').id,growth.categories.find(x=>x.name==='DSA').id);
});
test('strict types, two-level category trees, relationships and bounded progress',()=>{
  const good=clone(growthDefaults(entries));
  good.goals=[{id:'goal',title:'Learn',description:'',workspaceId:'work',categoryId:good.categories[0].id,mode:'tasks',target:0,unit:'',progress:0,deadline:'',status:'active',taskRefs:[{collection:'queue',id:'same'}]}];
  assert.equal(validGrowth(good,entries),true);
  for(const change of [
    x=>x.schemaVersion=2,x=>x.migration.version=2,x=>x.workspaces[0].enabled='true',
    x=>x.workspaces[0].order=-1,x=>x.goals[0].workspaceId='missing',
    x=>x.goals[0].categoryId='missing',x=>x.categories[0].parentId=x.categories[0].id,
    x=>x.categories[0].parentId='missing',x=>x.goals[0].taskRefs[0].collection='logs',
    x=>x.goals[0].taskRefs[0].id='bad/id',x=>x.goals[0].taskRefs.push(x.goals[0].taskRefs[0]),
    x=>x.goals[0].progress=Infinity,x=>x.goals[0].deadline='2026-02-30',
    x=>x.goals[0].mode='arbitrary',x=>x.goals[0].status='done',x=>x.goals[0].surprise=true,
    x=>x.categories.push({...x.categories[0]}),x=>x.categories[1].name=x.categories[0].name,
    x=>{x.goals[0].mode='manual';x.goals[0].progress=101;},
    x=>{x.goals[0].mode='target';x.goals[0].target=0;}
  ]) {const bad=clone(good);change(bad);assert.equal(validGrowth(bad,entries),false,String(change));}
});
test('removed task references remain unavailable and explicit completion snapshots stay valid',()=>{
  const good=clone(growthDefaults(entries));
  good.goals=[{id:'goal',title:'Learn',description:'',workspaceId:null,categoryId:null,mode:'tasks',target:0,unit:'',progress:0,deadline:'',status:'active',taskRefs:[{collection:'queue',id:'removed'},{collection:'queue',id:'completed',status:'completed',title:'Finished explicitly'}]}];
  assert.equal(validGrowth(good,entries),true);
  good.goals[0].taskRefs[0].status='deleted';
  assert.equal(validGrowth(good,entries),false);
});
