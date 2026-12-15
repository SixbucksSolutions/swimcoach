// All of Terry's 2026-12-15 decisions at once: Needs Terry left out of RTR (red stays red), trend, pace
// and stall in active time, the clock read against the cap now in force. Compared with today.
import {load,replay,tot,fin,view,computeMetrics,cardVerdict,THRESHOLDS as T0} from './lib.mjs';
const all=load(process.argv[2]).filter(m=>m.end),pct=(a,b)=>b?(100*a/b).toFixed(0)+'%':'-';
const finish=m=>{let f=null;for(const r of m.reports){if(tot(r.L)>0&&fin(r.L)===tot(r.L))f??=r.active;else f=null;}return f??m.reports.at(-1).active;};
function next(m,look){const raw=[],rows=[],t={...T0,trend_minutes:look};let sig='',moveAct=0;
 m.reports.forEach((r,i)=>{const s=JSON.stringify(r.L);if(s!==sig){sig=s;moveAct=r.active;}
  const V=view(r.L,'drop');if(tot(V)>0&&r.active>0)raw.push({at:r.active*3600,a:r.active,f:fin(V),n:tot(V)});
  const S=raw.map(x=>({at:x.at,work:x.f/x.n,clock:x.a/r.cap,finished:x.f,total:x.n}));
  const sm={active_hours:r.active,cap_hours:r.cap,lanes:V,updated_at:r.at,last_move_at:0,reported_needs_me:null};
  const k=computeMetrics(sm,S,r.active*3600,t);
  // The verdict reads all five lanes, so a project waiting only on Terry is red, never done.
  const vm={...sm,lanes:r.L,reported_needs_me:r.L.needs_terry>0?'x':null,last_move_at:r.at-(r.active-moveAct)*3600};
  const v=cardVerdict(vm,k,r.at,t);const end=m.reports[i+1]?.at??Math.min(m.end,r.at+600);
  for(let n=r.at;n<end;n+=60)rows.push({n,v,k,r});});return rows;}
const SPLIT=Date.parse('2026-12-05T05:00:00Z')/1000;
for(const[label,M]of[['releases, all',all.filter(m=>m.kind==='release')],['releases ended by Dec 4',all.filter(m=>m.kind==='release'&&m.end<SPLIT)],['releases ended Dec 5 on',all.filter(m=>m.kind==='release'&&m.end>=SPLIT)],['turns, all',all.filter(m=>m.kind==='turn')]]){
 console.log('\n'+label,M.length);
 for(const[name,f]of[['today',m=>replay(m)],['60',m=>next(m,60)],['120',m=>next(m,120)],['240',m=>next(m,240)],['whole',m=>next(m,1e6)]]){const c={},q={};let N=0,fl=0,red=0;
  for(const m of M){const F=finish(m);let p=null;for(const x of f(m)){if(x.v.color==='done')continue;N++;const key=x.v.color+(x.v.color==='yellow'?'/'+x.v.reason:'');c[key]=(c[key]??0)+1;if(p&&p!==x.v.color)fl++;p=x.v.color;
   if(x.n===x.r.at&&x.k.call&&x.v.mode==='ratio'){const z=(q[x.k.call]??=[0,0]);z[0]++;if(F<=x.r.cap)z[1]++;}}}
  console.log(' ',name.padEnd(6),'landed: on_time',pct(...(q.on_time??[0,0]).toReversed()),'toss',pct(...(q.toss_up??[0,0]).toReversed()),'late',pct(...(q.running_late??[0,0]).toReversed()),'| n',Object.values(q).map(z=>z[0]).join('/'),'|',Object.entries(c).sort((a,b)=>b[1]-a[1]).map(([k,v])=>k+' '+pct(v,N)).join(', '),'| changes',(fl/M.length).toFixed(1));}}
