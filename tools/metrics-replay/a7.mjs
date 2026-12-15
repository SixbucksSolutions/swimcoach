// Ceiling for hour estimates: weight each ticket by the In Progress time it really took, and compare
// with counting tickets. Needs Terry tickets are left out (Terry, 2026-12-15).
import fs from 'node:fs';
const SP=process.argv[2],ms=JSON.parse(fs.readFileSync(SP+'/ms.json')),T=s=>Date.parse(s.replace(' ','T'))/1000;
const EST=JSON.parse(fs.readFileSync(SP+'/est.json'));const pct=(a,b)=>b?(100*a/b).toFixed(0)+'%':'-'; const acc={},ratios=[],cv=[];let same=0,nn=0,diffs=[];
for(const[proj,list]of Object.entries(ms)){if(proj!=='agentspace')continue;const b=JSON.parse(fs.readFileSync(`${SP}/acts/${proj}.board.json`)),a=JSON.parse(fs.readFileSync(`${SP}/acts/${proj}.acts.json`));
 const key=Object.fromEntries(b.lanes.map(l=>[l.id,l.key])),C={},id={};for(const c of b.cards){id[c.id]=c.ticket;C[c.ticket]={lane:key[c.lane_id],created:T(c.created_at),mv:[]};}
 for(const e of a)if(e.field==='lane_id'&&id[e.resource_id])C[id[e.resource_id]].mv.push([T(e.at),key[e.before],key[e.after]]);
 for(const c of Object.values(C)){c.mv.sort((x,y)=>x[0]-y[0]);c.w=0;let s=null;for(const m of c.mv){if(m[2]==='in_progress')s=m[0];else if(s!==null){c.w+=(m[0]-s)/3600;s=null;}}}
 const er=[];for(const[t,c]of Object.entries(C)){if(c.w>0&&EST[t])er.push(c.w/EST[t]);c.act=c.w;}er.sort((p,q)=>p-q);console.log('In Progress time / estimate: p10',er[Math.floor(er.length*.1)].toFixed(2),'median',er[er.length>>1].toFixed(2),'p90',er[Math.floor(er.length*.9)].toFixed(2),'n',er.length);if(process.argv[3]==='est')for(const[t,c]of Object.entries(C))c.w=EST[t]??1;
 const lane=(t,at)=>{const c=C[t];if(!c||at<c.created)return null;let l=c.mv.length?c.mv[0][1]:c.lane;for(const m of c.mv)if(m[0]<=at)l=m[2];return l;};
 for(const[name,x]of Object.entries(list)){if(!x.end)continue;const kind=/-T\d|^T\d/.test(name)?'turn':'release',vs=x.versions.map(([t,m])=>[T(t),m]),end=T(x.end),st=T(vs[0][1].start);
  const last=vs.at(-1)[1].tickets.filter(t=>C[t]);if(last.length<3)continue;const ws=last.map(t=>C[t].w).filter(w=>w>0).sort((p,q)=>p-q);if(ws.length>2){ratios.push(ws.at(-1)/ws[ws.length>>1]);}
  let act=vs[0][1].seed_active_hours??Math.max((vs[0][0]-st)/3600,0);const rows=[];let finAct=null;
  for(let n=Math.max(vs[0][0],st);n<end;n+=60){let m=vs[0][1];for(const v of vs)if(v[0]<=n)m=v[1];const L=m.tickets.map(t=>[t,lane(t,n)]).filter(([,l])=>l&&l!=='backlog'&&l!=='blocked');
   if(L.some(([,l])=>l==='in_progress'))act+=1/60;else if(rows.length&&rows.at(-1).act===act){ }
   const f=l=>l==='ready_for_review'||l==='completed';const R=L.filter(([,l])=>l!=='needs_terry_action');const done=L.length&&L.every(([,l])=>f(l));if(done)finAct??=act;else finAct=null;
   const W=R.reduce((s,[t])=>s+Math.max(C[t].w,.05),0),clock=act/m.cap_hours;if(!R.length||clock<.15||done)continue;
   rows.push({act,cap:m.cap_hours,c:R.filter(([,l])=>f(l)).length/R.length/clock,w:R.filter(([,l])=>f(l)).reduce((s,[t])=>s+Math.max(C[t].w,.05),0)/W/clock});}
  const F=finAct??act;let p=null;for(const r of rows){if(r.act===p)continue;p=r.act;nn++;diffs.push(Math.abs(r.c-r.w));if((r.c>=1)===(r.w>=1))same++;const ok=F<=r.cap;for(const k of['c','w']){const q=(acc[kind+k]??={hi:[0,0],lo:[0,0]})[r[k]>=1?'hi':'lo'];q[0]++;if(ok)q[1]++;}}
 }}
for(const[k,v]of Object.entries(acc)){const right=v.hi[1]+(v.lo[0]-v.lo[1]);console.log(k,'RTR>=1 landed',pct(...v.hi.toReversed()),'| RTR<1 landed',pct(...v.lo.toReversed()),'| right side overall',pct(right,v.hi[0]+v.lo[0]),'n',v.hi[0]+v.lo[0]);}
ratios.sort((a,b)=>a-b);console.log('biggest/median ticket in a milestone: median',ratios[ratios.length>>1].toFixed(1),'p90',ratios[Math.floor(ratios.length*.9)].toFixed(1),'n',ratios.length);
diffs.sort((a,b)=>a-b);console.log('same side of 1.00',pct(same,nn),'| RTR gap median',diffs[diffs.length>>1].toFixed(2),'p90',diffs[Math.floor(diffs.length*.9)].toFixed(2));
