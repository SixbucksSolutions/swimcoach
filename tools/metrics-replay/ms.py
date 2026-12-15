# Rebuild each milestone's life from every commit that touched scripts/milestones.json.
import json,subprocess,sys,datetime as D
SP=sys.argv[1]; out={}
repos={'agentspace':f'{SP}/repos/agentspace.git','ItineraryWatch':f'{SP}/repos/ItineraryWatch.git','MileageDollarTracker':f'{SP}/repos/MileageDollarTracker.git','swimcoach':'/home/ubuntu/swimcoach'}
shapes=set()
for n,r in repos.items():
    g=lambda *a:subprocess.run(['git','-C',r,*a],capture_output=True,text=True).stdout
    log=[l.split() for l in g('log','--first-parent','--reverse','--format=%H %cI','HEAD','--','scripts/milestones.json').splitlines()]
    ms={}; bad=0
    for h,t in log:
        try: d=json.loads(g('show',f'{h}:scripts/milestones.json'))
        except Exception: bad+=1; continue
        l=d.get('milestones') if isinstance(d,dict) else d
        l=l or []; names=set()
        for m in l:
            shapes.add((n,tuple(sorted(m)))); names.add(m['name'])
            x=ms.setdefault(m['name'],{'versions':[],'end':None})
            if x['end'] is not None: x['reopened']=True; x['end']=None
            x['versions'].append((t,m))
        for k,x in ms.items():
            if k not in names and x['end'] is None: x['end']=t
    out[n]=ms; print(n,len(log),'commits',len(ms),'milestones',bad,'bad',sum(1 for x in ms.values() if x.get('reopened')),'reopened')
for s in sorted(shapes): print(s)
json.dump(out,open(f'{SP}/ms.json','w'))
for n,ms in out.items():
    for k,x in list(ms.items()):
        a,z=x['versions'][0][1],x['versions'][-1][1]
        print(n,k,a.get('start'),'end',x['end'],'caps',sorted({v[1].get('cap_hours') for v in x['versions']}),'tickets',len(a.get('tickets',[])),'->',len(z.get('tickets',[])))
