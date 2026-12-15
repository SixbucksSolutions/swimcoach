import {load,tot,fin,view,computeMetrics,cardVerdict,THRESHOLDS} from './lib.mjs';
const all=load(process.argv[2]).filter(m=>m.end); const pct=(a,b)=>b?(100*a/b).toFixed(0)+'%':'-';
function run(m,{rule='count',active=false,t=THRESHOLDS}={}){const S=[],rows=[];m.reports.forEach((r,i)=>{const V=view(r.L,rule),T=tot(V),F=fin(V),at=active?r.active*3600:r.at;
  if(T>0&&r.active>0)S.push({at,work:F/T,clock:r.active/r.cap,finished:F,total:T});
  const sm={active_hours:r.active,cap_hours:r.cap,lanes:V,updated_at:r.at,last_move_at:r.move,reported_needs_me:r.L.needs_terry>0?'x':null};
  const k=computeMetrics(sm,S,at,t),next=m.reports[i+1]?.at??Math.min(m.end,r.at+600);
  for(let n=r.at;n<next;n+=60)rows.push({n,v:cardVerdict(sm,k,n,t),k,r});});return rows;}
// Outcome: active hours when the last card finished; a milestone ended with its last card open finished at its end.
const finish=m=>{let f=null;for(const r of m.reports){if(tot(r.L)>0&&fin(r.L)===tot(r.L))f??=r.active;else f=null;}return f??m.reports.at(-1).active;};
const opts={'today':{},'look-back 60 active min':{active:true},'look-back 120 active min':{active:true,t:{...THRESHOLDS,trend_minutes:120}},'look-back 180 active min':{active:true,t:{...THRESHOLDS,trend_minutes:180}},'look-back 240 active min':{active:true,t:{...THRESHOLDS,trend_minutes:240}},'whole milestone':{active:true,t:{...THRESHOLDS,trend_minutes:1e6}}};
for(const kind of['release','turn']){const M=all.filter(m=>m.kind===kind);
 let a=0,b=0;for(const m of M){const f=finish(m);if(f<=m.reports[0].cap)a++;if(f<=m.reports.at(-1).cap)b++;}
 console.log(`\n${kind}: ${M.length} ended; landed inside first cap ${a}, inside final cap ${b}`);
 for(const[name,o]of Object.entries(opts)){const c={},q={},ms={};let N=0,fl=0;
  for(const m of M){const f=finish(m),per={};let p=null;for(const x of run(m,o)){if(x.v.color==='done')continue;N++;c[x.v.reason]=(c[x.v.reason]??0)+1;if(p&&p!==x.v.color)fl++;p=x.v.color;
    if(x.n===x.r.at&&x.k.call&&x.v.mode==='ratio'){(per[x.k.call]??=[0,0])[0]++;if(f<=x.r.cap)per[x.k.call][1]++;}}
   for(const[k,v]of Object.entries(per)){(q[k]??=[0,0]);q[k][0]+=v[0];q[k][1]+=v[1];(ms[k]??=[]).push(v[1]/v[0]);}}
  const avg=k=>ms[k]?(100*ms[k].reduce((x,y)=>x+y)/ms[k].length).toFixed(0)+'%':'-';
  console.log(' ',name.padEnd(26),['on_time','toss_up','running_late'].map(k=>`${k} right-side ${q[k]?pct(q[k][1],q[k][0]):'-'} (per milestone ${avg(k)}, ${ms[k]?.length??0})`).join(' | '));
  console.log('      time:',Object.entries(c).sort((x,y)=>y[1]-x[1]).map(([k,v])=>k+' '+pct(v,N)).join(', '),'| changes/milestone',(fl/M.length).toFixed(1));}}
