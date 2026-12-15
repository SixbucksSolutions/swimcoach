import {load,tot,fin,view} from './lib.mjs';
const rtr=(r,rule)=>{const V=view(r.L,rule);return fin(V)/tot(V)/(r.active/r.cap);};
let w=[];for(const m of load(process.argv[2])){let c=null;m.reports.forEach((r,i)=>{if(r.L.needs_terry>0){if(!c){c={m,a:r};w.push(c);}c.z=r;}else c=null;});}
w=w.filter(x=>tot(x.a.L)>=3&&x.a.active>0);
const f=x=>x.filter(y=>y<-.05).length;
console.log('waits',w.length,'fell >0.05: count',f(w.map(x=>rtr(x.z,'count')-rtr(x.a,'count'))),'drop',f(w.map(x=>rtr(x.z,'drop')-rtr(x.a,'drop')).filter(Number.isFinite)));
for(const x of w){const d=rtr(x.z,'count')-rtr(x.a,'count');if(d<-.05)console.log(x.m.proj,x.m.name,'count',rtr(x.a,'count').toFixed(2),'->',rtr(x.z,'count').toFixed(2),'drop',rtr(x.a,'drop').toFixed(2),'->',rtr(x.z,'drop').toFixed(2),'active h',(x.z.active-x.a.active).toFixed(1));}
const u=w.filter(x=>tot(view(x.a.L,'drop'))>0).map(x=>rtr(x.a,'drop')-rtr(x.a,'count')).sort((a,b)=>a-b);console.log('raise at the ask: median',u[u.length>>1].toFixed(2),'over .05:',u.filter(y=>y>.05).length,'over .2:',u.filter(y=>y>=.2).length,'n',u.length);
