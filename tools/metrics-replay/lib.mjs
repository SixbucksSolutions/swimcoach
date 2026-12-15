import fs from 'node:fs';
import {computeMetrics} from '/home/ubuntu/swimcoach/src/metrics/core.ts';
import {cardVerdict} from '/home/ubuntu/swimcoach/src/metrics/verdict.ts';
import {THRESHOLDS} from '/home/ubuntu/swimcoach/src/contract.ts';
export {computeMetrics,cardVerdict,THRESHOLDS};
export const load=SP=>JSON.parse(fs.readFileSync(SP+'/sim.json')).filter(m=>m.reports.length);
export const fin=L=>L.ready_for_review+L.completed, tot=L=>Object.values(L).reduce((a,b)=>a+b,0);
// rule: 'count' today; 'drop' leaves Needs Terry out of the total; 'credit' counts it as finished.
export const view=(L,rule)=>rule==='drop'?{...L,needs_terry:0}:rule==='credit'?{...L,needs_terry:0,ready_for_review:L.ready_for_review+L.needs_terry}:L;
export function replay(m,{rule='count',t=THRESHOLDS}={}){
  const samples=[],rows=[];
  m.reports.forEach((r,i)=>{const V=view(r.L,rule),T=tot(V),F=fin(V);
    if(T>0&&r.active>0)samples.push({at:r.at,work:F/T,clock:r.active/r.cap,finished:F,total:T});
    const sm={active_hours:r.active,cap_hours:r.cap,lanes:V,updated_at:r.at,last_move_at:r.move,reported_needs_me:r.L.needs_terry>0?'x':null};
    const next=m.reports[i+1]?.at??Math.min(m.end??r.at+600,r.at+600);
    const k=computeMetrics(sm,samples,r.at,t);
    // stalled can begin between reports; step by minute
    for(let n=r.at;n<next;n+=60){const v=cardVerdict(sm,k,n,t);rows.push({n,v,k,r,T,F});}
  });return rows;}
