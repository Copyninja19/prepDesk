const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const text = (value, limit, required = false) =>
  typeof value === 'string' && value.length <= limit && (!required || Boolean(value.trim()));
const number = (value, min, max) => Number.isFinite(value) && value >= min && value <= max;
const integer = (value, min, max) => Number.isInteger(value) && number(value, min, max);
const id = value => typeof value === 'string' && /^[\w-]{1,100}$/.test(value);
const date = value => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(value);
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value;
};
const records = (items, valid) => Array.isArray(items) &&
  items.every(item => object(item) && id(item.id) && valid(item)) &&
  new Set(items.map(item => item.id)).size === items.length;

function validFocusMetadata(value) {
  if(!object(value)||Object.keys(value).length!==3||value.version!==1||!text(value.timeZone,80,true)||!Array.isArray(value.segments)||value.segments.length>256)return false;
  try { new Intl.DateTimeFormat('en',{timeZone:value.timeZone}); } catch { return false; }
  if(!value.segments.every(s=>object(s)&&Object.keys(s).length===2&&Number.isFinite(s.start)&&Number.isFinite(s.end)&&s.start>=0&&s.end>=s.start&&s.end<=8640000000000000))return false;
  const sorted=[...value.segments].sort((a,b)=>a.start-b.start);let total=0,end=0;
  for(const s of sorted){total+=Math.max(0,s.end-Math.max(end,s.start));end=Math.max(end,s.end)}
  return total<=86400000;
}

const activity = (item, categories) => (['DSA','Backend','Projects','Interview'].includes(item.type) || categories.has(item.type)) &&
  text(item.topic,80,true) && text(item.title,140,true);
const prep = (value, categories) => object(value) && text(value.stack,100) && integer(value.goal,1,7) &&
  records(value.queue, item => activity(item,categories) && integer(item.minutes,1,1440) &&
    (item.plannedDate===undefined||date(item.plannedDate)) &&
    (item.deadline===undefined||date(item.deadline)) &&
    (item.startTime===undefined||typeof item.startTime==='string'&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(item.startTime)&&date(item.plannedDate)) &&
    (item.priority===undefined||['normal','high','low'].includes(item.priority))) &&
  records(value.logs, item => activity(item,categories) && date(item.date) &&
    integer(item.minutes,0,1440) && text(item.notes ?? '',1000) &&
    // Historical Focus snapshots remain valid after a goal is renamed or removed.
    (item.goalId===undefined||id(item.goalId)) &&
    (item.goalTitle===undefined||text(item.goalTitle,140)) &&
    (item.focus===undefined||validFocusMetadata(item.focus)));

function wellness(value) {
  if (!object(value) || !text(value.name,100) ||
      !records(value.subjects, subject => text(subject.title,100,true) &&
        records(subject.units, unit => text(unit.title,100,true) &&
          text(unit.notes ?? '',2000) && typeof unit.done === 'boolean'))) return false;
  const subjects = new Set(value.subjects.map(subject => subject.id));
  if(value.practice!==undefined&&!records(value.practice,n=>text(n.title,140,true)&&text(n.topic,80,true)&&text(n.notes,4000)&&(n.review===''||date(n.review))&&
    (n.stage===undefined||integer(n.stage,0,6))&&(n.reviews===undefined||Array.isArray(n.reviews)&&records(n.reviews,r=>date(r.date)&&['again','hard','good'].includes(r.rating)))))return false;
  if(value.interviews!==undefined&&!records(value.interviews,n=>text(n.company,100,true)&&text(n.round,140,true)&&date(n.date)&&
    (n.time===''||typeof n.time==='string'&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(n.time))&&
    ['Scheduled','Completed','Cancelled'].includes(n.status)&&text(n.notes,4000)))return false;
  return records(value.exams, exam => subjects.has(exam.subject) && date(exam.date) &&
    (exam.time == null || exam.time === '' || (typeof exam.time === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(exam.time))) &&
    text(exam.location ?? '',100)) &&
    records(value.meals, meal => date(meal.date) && ['Breakfast','Lunch','Dinner','Snack'].includes(meal.group) &&
      typeof meal.food === 'string' && /^(custom|\d{1,2})$/.test(meal.food) &&
      text(meal.title,100,true) && text(meal.serving,100,true) && number(meal.quantity,.01,10000) &&
      Array.isArray(meal.nutrients) && meal.nutrients.length === 4 &&
      meal.nutrients.every(value => number(value,0,10000)));
}

function validEntries(entries) {
  if (!object(entries)) return false;
  const growth = entries['prep-desk-growth-v3'];
  if (growth !== undefined && !validGrowth(growth,entries)) return false;
  const categories = new Set(growth ? growth.categories.map(x => x.name) : []);
  return object(entries) && Object.keys(entries).every(key => {
    if (key === 'prep-desk-v1') return prep(entries[key],categories);
    if (key === 'prep-desk-college-diet-v1') return wellness(entries[key]);
    if (key === 'prep-desk-growth-v3') return true;
    return false;
  });
}
