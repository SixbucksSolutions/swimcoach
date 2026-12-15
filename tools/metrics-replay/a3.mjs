import {load,replay,tot,fin} from './lib.mjs';
const all=load(process.argv[2]); const pct=(a,b)=>b?(100*a/b).toFixed(0)+'%':'-';
console.log('Releases not seen done: last lanes');
for(const m of all.filter(m=>m.kind==='release')){const r=m.reports.at(-1);if(fin(r.L)!==tot(r.L))console.log(' ',m.proj,m.name,JSON.stringify(Object.values(r.L)),'active',r.active,'cap',r.cap);}
let n=0;for(const m of all.filter(m=>m.kind==='turn')){const r=m.reports.at(-1);if(fin(r.L)!==tot(r.L))n++;}console.log('turns not done at end',n);
for(const kind of['release','turn']){const c={};let N=0;
 for(const m of all.filter(m=>m.kind===kind))for(const x of replay(m)){ if(x.v.reason!=='running_late')continue;N++;
  const prog=x.r.L.in_progress>0; const base=x.k.trend; const paused=base.pace===null;
  const k=paused?'clock did not move in the look-back':!prog?'paused now, moved earlier':base.recent_done===0?'running, nothing finished in look-back':'running, some finished';c[k]=(c[k]??0)+1;}
 console.log(kind,'running-late minutes',N);for(const[k,v]of Object.entries(c))console.log('  ',pct(v,N),k);
 const s={};let S=0;for(const m of all.filter(m=>m.kind===kind))for(const x of replay(m)){if(x.v.reason!=='stalled')continue;S++;const k=x.r.L.in_progress>0?'card in progress':'nothing in progress (paused)';s[k]=(s[k]??0)+1;}
 console.log(kind,'stalled minutes',S,Object.entries(s).map(([k,v])=>k+' '+pct(v,S)).join(', '));
}
// gaps between lane changes while a card is in progress, in minutes
for(const kind of['release','turn']){const g=[];for(const m of all.filter(m=>m.kind===kind)){let last=null,act=0;for(let i=1;i<m.reports.length;i++){const a=m.reports[i-1],b=m.reports[i];if(JSON.stringify(a.L)!==JSON.stringify(b.L)){if(last!==null)g.push((b.active-last)*60);last=b.active;}}}
 g.sort((a,b)=>a-b);const q=p=>g[Math.floor(g.length*p)].toFixed(0);console.log(kind,'active minutes between lane changes p50',q(.5),'p75',q(.75),'p90',q(.9),'p95',q(.95),'over 45:',pct(g.filter(x=>x>45).length,g.length),'n',g.length);}
// RTR per card landing
const d=[];for(const m of all.filter(m=>m.kind==='release'))for(const x of replay(m))if(x.k.trend&&x.n===x.r.at&&x.v.mode==='ratio')d.push(x.k.trend_bin);
console.log('arrow on releases',Object.entries(Object.groupBy(d,x=>x)).map(([k,v])=>k+' '+pct(v.length,d.length)).join(', '));
