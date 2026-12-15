// Replays each real milestone as its reporter would have reported it, minute by minute.
import fs from 'node:fs';
const SP=process.argv[2];
const ms=JSON.parse(fs.readFileSync(SP+'/ms.json'));
const CUT=Date.parse('2026-12-15T20:30:00Z')/1000, T=s=>Date.parse(s.replace(' ','T'))/1000;
const extra={ItineraryWatch:{'db11bc2c-0f69-4a87-a71f-f381e9e21e1d':10,'3de0f162-ce5c-4631-b319-7ae95b3d448b':11,'c21ed38a-66e0-4f98-b04f-030bdf034a15':13}};
const out=[];
for(const [proj,list] of Object.entries(ms)){
  const b=JSON.parse(fs.readFileSync(`${SP}/acts/${proj}.board.json`)), a=JSON.parse(fs.readFileSync(`${SP}/acts/${proj}.acts.json`));
  const key=Object.fromEntries(b.lanes.map(l=>[l.id,l.key]));
  const cards={}, id={};
  for(const c of b.cards){id[c.id]=c.ticket;cards[c.ticket]={lane:key[c.lane_id],created:T(c.created_at),mv:[],ar:[]};}
  for(const [i,t] of Object.entries(extra[proj]??{})){id[i]=t;cards[t]={lane:null,created:0,mv:[],ar:[]};}
  for(const e of a){const t=id[e.resource_id]; if(t===undefined)continue; const c=cards[t];
    if(e.field==='lane_id')c.mv.push([T(e.at),key[e.before],key[e.after]]);
    if(e.field==='archived')c.ar.push([T(e.at),e.after===true||e.after==='true'||e.after===1]);
    if(e.operation==='create'&&c.created===0)c.created=T(e.at);}
  for(const c of Object.values(cards)){c.mv.sort((x,y)=>x[0]-y[0]);c.ar.sort((x,y)=>x[0]-y[0]);}
  const laneAt=(t,at)=>{const c=cards[t]; if(!c||at<c.created)return null;
    let arch=false; for(const [x,v] of c.ar) if(x<=at)arch=v; if(arch)return null;
    let l=c.mv.length?c.mv[0][1]:c.lane; for(const m of c.mv) if(m[0]<=at)l=m[2]; return l;};
  for(const [name,x] of Object.entries(list)){
    const vs=x.versions.map(([t,m])=>[T(t),m]); const first=vs[0][0], end=x.end?T(x.end):CUT;
    const start=T(vs[0][1].start); let active=vs[0][1].seed_active_hours??Math.max((first-start)/3600,0);
    let polled=null,lastAt=-1e9,lastL='',lastMove=null; const reports=[],minutes=[];
    for(let now=Math.max(first,start);now<end;now+=60){
      let m=vs[0][1]; for(const v of vs) if(v[0]<=now)m=v[1];
      const L={ready_for_work:0,in_progress:0,needs_terry:0,ready_for_review:0,completed:0};
      for(const t of m.tickets){const l=laneAt(t,now); const k=l==='needs_terry_action'?'needs_terry':l; if(k in L)L[k]++;}
      if(polled&&L.in_progress>0)active+=(now-polled)/3600; polled=now;
      const s=JSON.stringify(L), age=(now-lastAt)/60;
      if(age>=10||(s!==lastL&&age>=5)){ if(s!==lastL)lastMove=now; reports.push({at:now,active:Math.round(active*100)/100,cap:m.cap_hours,L,move:lastMove});lastAt=now;lastL=s;}
    }
    out.push({proj,name,kind:/-T\d|^T\d/.test(name)?'turn':'release',start,end:x.end?end:null,reports});
  }
}
fs.writeFileSync(SP+'/sim.json',JSON.stringify(out));
console.log(out.length,'milestones',out.reduce((s,m)=>s+m.reports.length,0),'reports');
