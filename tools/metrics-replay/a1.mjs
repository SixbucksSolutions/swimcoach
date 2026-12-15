import {load,replay,tot,fin} from './lib.mjs';
const all=load(process.argv[2]);
const pct=(a,b)=>(100*a/b).toFixed(0)+'%';
for(const kind of['release','turn']){
 const M=all.filter(m=>m.kind===kind); const c={},reach={}; let N=0,flips=0;
 for(const m of M){const R=replay(m).filter(x=>x.v.color!=='done'); const seen=new Set(); let p=null;
  for(const x of R){const k=x.v.color+'/'+x.v.reason;c[k]=(c[k]??0)+1;seen.add(k);N++; if(p&&p!==x.v.color)flips++;p=x.v.color;}
  for(const k of seen)reach[k]=(reach[k]??0)+1;}
 console.log(`\n${kind}: ${M.length} milestones, ${(N/60).toFixed(0)} h tracked before done, color changes per milestone ${(flips/M.length).toFixed(1)}`);
 for(const[k,v]of Object.entries(c).sort((a,b)=>b[1]-a[1]))console.log(`  ${k.padEnd(22)} ${pct(v,N).padStart(4)} of time, seen on ${reach[k]}/${M.length}`);
 const sizes={};for(const m of M){const n=tot(m.reports.at(-1).L);sizes[n]=(sizes[n]??0)+1;}console.log('  final sizes',JSON.stringify(sizes));
 const d=M.map(m=>(m.reports.at(-1).active)).sort((a,b)=>a-b);console.log('  active hours at end: median',d[d.length>>1],'p90',d[Math.floor(d.length*.9)]);
}
// Needs Terry episodes
let ep=[],paused=0,mins=0,only=0;
for(const m of all)for(const x of replay(m)){ if(x.r.L.needs_terry>0){mins++; if(x.r.L.in_progress===0)paused++;}}
console.log('\nNeeds Terry minutes',mins,'clock paused',pct(paused,mins));
