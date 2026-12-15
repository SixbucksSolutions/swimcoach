import {load,replay,tot,fin,view} from './lib.mjs';
const all=load(process.argv[2]); const pct=(a,b)=>b?(100*a/b).toFixed(0)+'%':'-';
// Outcome: active hours when the last card finished for good.
function finish(m){let f=null;for(const r of m.reports){const d=tot(r.L)>0&&fin(r.L)===tot(r.L); if(d){f??=r;}else f=null;}return f;}
for(const kind of['release','turn']){
 const M=all.filter(m=>m.kind===kind);let done=0,onFinal=0,onFirst=0,raised=0;
 for(const m of M){const f=finish(m); if(f){done++; if(f.active<=f.cap)onFinal++; if(f.active<=m.reports[0].cap)onFirst++;} if(m.reports.at(-1).cap>m.reports[0].cap)raised++;}
 console.log(`\n${kind}: ${M.length}, reached done ${done}; inside final cap ${onFinal}, inside first cap ${onFirst}; cap raised ${raised}`);
 for(const base of['cap in force','final cap']){
 const by={},bk={};
 for(const m of M){const f=finish(m); if(!f)continue;
  for(const x of replay(m)){ if(x.n!==x.r.at||!x.k.call||x.v.mode!=='ratio'||x.v.color==='done')continue;
   const ok=f.active<=(base==='final cap'?f.cap:x.r.cap); (by[x.k.call]??=[0,0,new Set()]);by[x.k.call][0]++;if(ok)by[x.k.call][1]++;by[x.k.call][2].add(m.proj+m.name);
   const b=Math.min(9,Math.floor(x.k.chance_on_time*10));(bk[b]??=[0,0]);bk[b][0]++;if(ok)bk[b][1]++;}}
 console.log(' vs',base);for(const[k,v]of Object.entries(by))console.log(`  ${k}: ${v[0]} reports over ${v[2].size} milestones, landed on time ${pct(v[1],v[0])}`);
 console.log('  chance bucket -> landed:',Object.entries(bk).map(([b,v])=>`${b}0s:${pct(v[1],v[0])}(${v[0]})`).join(' '));}
}
// What each rule does to RTR while a card sits in Needs Terry
console.log('\nEpisodes: a run of reports with Needs Terry > 0');
let E=[];
for(const m of all){let cur=null;const R=m.reports;
 R.forEach((r,i)=>{if(r.L.needs_terry>0){ if(!cur){cur={m,i0:i,prev:R[i-1]};E.push(cur);}cur.i1=i;}else cur=null;});}
const rtr=(r,rule)=>{const V=view(r.L,rule);return tot(V)&&r.active?fin(V)/tot(V)/(r.active/r.cap):null;};
const dur=E.map(e=>((e.m.reports[e.i1+1]?.at??e.m.end??e.m.reports[e.i1].at+600)-e.m.reports[e.i0].at)/3600).sort((a,b)=>a-b);
console.log(E.length,'episodes; hours median',dur[dur.length>>1].toFixed(2),'p90',dur[Math.floor(dur.length*.9)].toFixed(1),'ratio-mode',E.filter(e=>tot(e.m.reports[e.i0].L)>=3).length);
let mv=[],paused=0;
for(const e of E){const a=e.m.reports[e.i0],z=e.m.reports[e.i1]; if(tot(a.L)<3)continue; mv.push({n:e.m.proj.slice(0,5)+' '+e.m.name,nt:a.L.needs_terry,total:tot(a.L),before:e.prev?rtr(e.prev,'count'):null,count0:rtr(a,'count'),count1:rtr(z,'count'),drop0:rtr(a,'drop'),drop1:rtr(z,'drop'),credit0:rtr(a,'credit'),h:(z.at-a.at)/3600,act:z.active-a.active});}
const d1=mv.map(x=>x.count1-x.count0).sort((a,b)=>a-b);
console.log('RTR change over the wait, today: median',d1[d1.length>>1].toFixed(3),'worst',d1.slice(0,5).map(x=>x.toFixed(2)),' drops >0.05:',d1.filter(x=>x<-.05).length,'of',d1.length);
const j=mv.map(x=>x.drop0-x.count0).sort((a,b)=>a-b);console.log('Jump if left out: median',j[j.length>>1].toFixed(3),'p90',j[Math.floor(j.length*.9)].toFixed(2),'max',j.at(-1).toFixed(2));
const c=mv.map(x=>x.credit0-x.count0).sort((a,b)=>a-b);console.log('Jump if credited: median',c[c.length>>1].toFixed(3),'p90',c[Math.floor(c.length*.9)].toFixed(2));
console.log(mv.sort((a,b)=>b.h-a.h).slice(0,14).map(x=>Object.entries(x).map(([k,v])=>k+'='+(typeof v==='number'?+v.toFixed(2):v)).join(' ')).join('\n'));
// color effect: minutes whose color changes with the rule
for(const rule of['drop','credit']){let diff={},n=0,N=0,hid=0,heroDiff=0;for(const m of all){const A=replay(m),B=replay(m,{rule});A.forEach((x,i)=>{N++;const y=B[i];if(x.v.color!==y.v.color){n++;const k=x.v.reason+'->'+y.v.reason;diff[k]=(diff[k]??0)+1;}
   if(x.r.L.needs_terry>0&&x.v.mode==='ratio'){hid++;if((x.k.call)!==(y.k.call))heroDiff++;}});}
 console.log('\nrule',rule,'card color differs',n,'of',N,'minutes',JSON.stringify(diff),'| red ratio minutes',hid,'call in words differs',pct(heroDiff,hid));}
