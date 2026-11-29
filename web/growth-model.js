// Shared classic JavaScript: bundled into the Worker and loaded before client data modules.
// Legacy collections remain canonical; this dataset only organizes and references them.
function growthDefaults(entries) {
  const prep = entries && entries['prep-desk-v1'] || {};
  const extra = entries && entries['prep-desk-college-diet-v1'] || {};
  const list = value => Array.isArray(value) ? value : [];
  const names = [...new Set([...list(prep.queue), ...list(prep.logs)].map(x => x.type).filter(x => typeof x === 'string' && x.trim()))].sort();
  if (!names.length) names.push('General');
  const categoryId = name => {
    let a=2166136261,b=5381;
    for(let i=0;i<name.length;i++){a=Math.imul(a^name.charCodeAt(i),16777619);b=Math.imul(b,33)^name.charCodeAt(i);}
    return 'category-'+(a>>>0).toString(16)+'-'+(b>>>0).toString(16);
  };
  return {
    schemaVersion: 3,
    workspaces: [
      {id:'student',name:'Student',kind:'student',enabled:!!(list(extra.subjects).length || list(extra.exams).length),order:0},
      {id:'work',name:'Work',kind:'work',enabled:!!(list(prep.queue).length || list(prep.logs).length || list(extra.practice).length || list(extra.interviews).length),order:1},
      {id:'activities',name:'Activities',kind:'activities',enabled:false,order:2},
      {id:'nutrition',name:'Nutrition',kind:'nutrition',enabled:!!list(extra.meals).length,order:3}
    ],
    categories: names.map(name => ({id:categoryId(name),name,parentId:null})),
    goals: [],
    migration: {version:1}
  };
}

function validGrowth(value, entries) {
  const obj = x => x !== null && typeof x === 'object' && !Array.isArray(x);
  const shape = (x,keys,optional=[]) => obj(x) && keys.every(k => Object.hasOwn(x,k)) && Object.keys(x).every(k=>keys.includes(k)||optional.includes(k));
  const str = (x,max,required=false) => typeof x === 'string' && x.length <= max && (!required || !!x.trim());
  const ident = x => typeof x === 'string' && /^[\w-]{1,100}$/.test(x);
  const num = (x,max) => Number.isFinite(x) && x >= 0 && x <= max;
  const records = (xs,max,valid) => Array.isArray(xs) && xs.length <= max && xs.every(x => obj(x) && ident(x.id) && valid(x)) && new Set(xs.map(x => x.id)).size === xs.length;
  const date = x => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x) && Number.isFinite(Date.parse(x)) && new Date(Date.parse(x)).toISOString().slice(0,10) === x;
  if (!shape(value,['schemaVersion','workspaces','categories','goals','migration'],['focusSettings']) || value.schemaVersion !== 3 ||
      !shape(value.migration,['version']) || value.migration.version !== 1) return false;
  if (value.focusSettings !== undefined && (!shape(value.focusSettings,['dailyTargetMinutes','breakMinutes']) || !Number.isInteger(value.focusSettings.dailyTargetMinutes) || value.focusSettings.dailyTargetMinutes < 1 || value.focusSettings.dailyTargetMinutes > 1440 || !Number.isInteger(value.focusSettings.breakMinutes) || !num(value.focusSettings.breakMinutes,60))) return false;
  if (!records(value.workspaces,100,x => shape(x,['id','name','kind','enabled','order']) && str(x.name,100,true) &&
      ['student','work','activities','nutrition','custom'].includes(x.kind) && typeof x.enabled === 'boolean' && Number.isInteger(x.order) && num(x.order,10000))) return false;
  if (!records(value.categories,500,x => shape(x,['id','name','parentId']) && str(x.name,80,true) && (x.parentId === null || ident(x.parentId))) ||
      new Set(value.categories.map(x => x.name)).size !== value.categories.length) return false;
  const categories = new Map(value.categories.map(x => [x.id,x]));
  // A category plus one subcategory level; dangling parents, cycles and deeper trees fail.
  if (value.categories.some(x => x.parentId !== null && (x.parentId === x.id || !categories.has(x.parentId) || categories.get(x.parentId).parentId !== null))) return false;
  const workspaces = new Set(value.workspaces.map(x => x.id));
  return records(value.goals,1000,x => shape(x,['id','title','description','workspaceId','categoryId','mode','target','unit','progress','deadline','status','taskRefs'],['milestones']) &&
    str(x.title,140,true) && str(x.description,4000) && (x.workspaceId === null || workspaces.has(x.workspaceId)) &&
    (x.categoryId === null || categories.has(x.categoryId)) && ['tasks','manual','target'].includes(x.mode) &&
    num(x.target,1e9) && str(x.unit,40) && num(x.progress,x.mode === 'manual' ? 100 : 1e9) &&
    (x.mode !== 'target' || x.target > 0 && str(x.unit,40,true)) && (x.deadline === '' || date(x.deadline)) &&
    ['active','completed'].includes(x.status) && Array.isArray(x.taskRefs) && x.taskRefs.length <= 5000 &&
    x.taskRefs.every(r => obj(r) && Object.keys(r).every(k => ['collection','id','status','title','milestoneId','parentId'].includes(k)) &&
      r.collection === 'queue' && ident(r.id) && (r.status === undefined || ['open','completed'].includes(r.status)) &&
      (r.title === undefined || str(r.title,140)) && (r.milestoneId === undefined || ident(r.milestoneId)) && (r.parentId === undefined || ident(r.parentId))) &&
    new Set(x.taskRefs.map(r => r.id)).size === x.taskRefs.length &&
    (x.milestones === undefined || records(x.milestones,500,m=>shape(m,['id','title']) && str(m.title,140,true))) &&
    x.taskRefs.every(r=>(r.milestoneId === undefined || (x.milestones||[]).some(m=>m.id===r.milestoneId)) &&
      (r.parentId === undefined || r.parentId !== r.id && x.taskRefs.some(p=>p.id===r.parentId && p.parentId === undefined))));
}

// Parents organize canonical references; only leaves contribute progress.
function growthLeafProgress(goal, queue) {
  const refs=goal.taskRefs||[], parents=new Set(refs.map(r=>r.parentId).filter(Boolean));
  const leaves=refs.filter(r=>!parents.has(r.id));
  const completed=leaves.filter(r=>r.status==='completed').length;
  const available=Array.isArray(queue)?queue:(typeof state!=='undefined'?state.queue:[]);
  const missing=leaves.filter(r=>r.status!=='completed'&&!available.some(t=>t.id===r.id)).length;
  return {completed,total:leaves.length,missing,percent:leaves.length?completed/leaves.length*100:0};
}
