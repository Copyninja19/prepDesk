// Tracked Focus evidence is separate from editable activity minutes. No storage writes.
function focusUnion(intervals){
 const sorted=intervals.filter(s=>s&&Number.isFinite(s.start)&&Number.isFinite(s.end)&&s.start>=0&&s.end>=s.start).map(s=>({...s})).sort((a,b)=>a.start-b.start),out=[];
 for(const s of sorted){const last=out.at(-1);if(last&&s.start<=last.end)last.end=Math.max(last.end,s.end);else out.push(s)}return out;
}
function focusSessionSegments(saved,now=Date.now()){
 if(!saved)return [];
 const intervals=Array.isArray(saved.segments)?saved.segments.slice(0,256):[];
 if(Number.isFinite(saved.segmentStartedAt)&&saved.segmentStartedAt>=0){
  let end=now;
  if(saved.mode==='stopwatch')end=Math.min(end,saved.segmentStartedAt+Math.max(0,86400000-(saved.elapsedMs||0)));
  else if(saved.deadline)end=Math.min(end,saved.deadline);
  intervals.push({start:saved.segmentStartedAt,end:Math.max(saved.segmentStartedAt,end)});
 }
 let left=86400000;
 return focusUnion(intervals).flatMap(s=>{const length=Math.min(left,s.end-s.start);left-=length;return length>0?[{start:s.start,end:s.start+length}]:[]});
}
const focusZoneFormatters=new Map();
function focusDayIntervals(intervals,timeZone,dayKey){
 if(!intervals.length)return [];
 let formatter=focusZoneFormatters.get(timeZone);
 if(!formatter){try{formatter=new Intl.DateTimeFormat('en-CA',{timeZone,year:'numeric',month:'2-digit',day:'2-digit'})}catch{return []}
  if(focusZoneFormatters.size>=64)focusZoneFormatters.delete(focusZoneFormatters.keys().next().value);focusZoneFormatters.set(timeZone,formatter);
 }
 const key=ms=>{const parts=formatter.formatToParts(new Date(ms));return ['year','month','day'].map(type=>parts.find(p=>p.type===type).value).join('-')};
 const out=[];
 for(const interval of intervals){if(interval.end<=interval.start)continue;const firstDay=key(interval.start),lastDay=key(interval.end-1);if(firstDay===lastDay){if(firstDay===dayKey)out.push({...interval});continue}if(dayKey<firstDay||dayKey>lastDay)continue;let start=interval.start;while(start<interval.end){let end=Math.min(interval.end,start+3600000);if(key(start)!==key(end-1)){let low=start,high=end;const initial=key(start);while(high-low>1){const mid=Math.floor((low+high)/2);if(key(mid)===initial)low=mid;else high=mid}end=high}if(key(start)===dayKey)out.push({start,end});start=end}}
 return out;
}
function isTrackedFocusLog(log){return log.focus?.version===1&&typeof log.focus.timeZone==='string'}
function focusDailyProgress(logs,saved,dayKey,now=Date.now(),target=120){
 const tracked=(logs||[]).filter(isTrackedFocusLog);
 const committed=focusUnion(tracked.flatMap(log=>focusDayIntervals(focusSessionSegments(log.focus,now),log.focus.timeZone,dayKey)));
 const measure=rows=>rows.reduce((sum,s)=>sum+s.end-s.start,0)/60000;
 const known=focusSessionSegments(saved,now),logged=Boolean(saved&&(logs||[]).some(log=>log.id===saved.id));
 const provisional=saved&&!logged?focusDayIntervals(known,saved.timeZone,dayKey):[];
 const committedMinutes=measure(committed),totalMinutes=measure(focusUnion([...committed,...provisional]));
 let elapsed=0;if(saved){if(saved.mode==='stopwatch')elapsed=Math.min(86400000,(saved.elapsedMs||0)+(saved.runningSince?Math.max(0,now-saved.runningSince):0));else elapsed=Math.max(0,(saved.duration||0)*60000-Math.max(0,saved.deadline?saved.deadline-now:saved.remainingMs||0))}
 return {committedMinutes,provisionalMinutes:totalMinutes-committedMinutes,totalMinutes,percent:Math.min(100,Math.max(0,totalMinutes/Math.max(1,target)*100)),unallocatedMinutes:saved&&!logged?Math.max(0,elapsed/60000-measure(known)):0};
}

// Persisted anchors identify a transition; wall-clock passage is deliberately absent.
function focusTransitionSnapshot(saved){
 if(!saved)return '';
 return JSON.stringify(['id','mode','duration','deadline','remainingMs','elapsedMs','runningSince','timeZone','segments','segmentStartedAt'].map(key=>saved[key]??null));
}
