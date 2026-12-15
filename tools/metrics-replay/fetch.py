import json,subprocess,sys
S='/home/ubuntu/swimcoach/scripts/localswim.sh'
SP=sys.argv[1]
B={'swimcoach':'62728944-eac7-482c-bd46-4d8f206e5381','agentspace':'c74ddc68-9c3a-4434-8435-563c596d3229','ItineraryWatch':'0f5ee483-43ae-4600-ab80-bc54f28f87ed','MileageDollarTracker':'1b4fa946-1b22-493d-8927-df805bb07f22','localswimV2':'39b278e7-d1ac-4e5a-88fb-8eabf141dd4d','FGA':'a7733ab9-06cb-4417-861c-b13b7765ac3b'}
def run(a):
    p=subprocess.run([S]+a,capture_output=True,text=True)
    if p.returncode: raise SystemExit(f"{a}: {p.stderr[:500]}")
    return json.loads(p.stdout)
for n,b in B.items():
    json.dump(run(['board','get','--view','lanes',b]),open(f'{SP}/acts/{n}.board.json','w'))
    out=[];to='2026-12-15 20:30:00+00:00';cur=None;pages=0
    while True:
        a=['activity','list','--view','full','--limit','200']+(['--cursor',cur] if cur else [])+[b,'2026-10-01 00:00:00+00:00',to]
        d=run(a);pages+=1
        out+=[{k:e.get(k) for k in('at','operation','resource_type','resource_id','field','before','after')} for e in d['activities'] if e['resource_type']=='card' and (e['field'] in('lane_id','parent_id','archived',None))]
        to=d['coverage']['to'];cur=d['next_cursor']
        if not cur or pages>400: break
    json.dump(out,open(f'{SP}/acts/{n}.acts.json','w'))
    lm=[e for e in out if e['field']=='lane_id']
    print(n,'pages',pages,'kept',len(out),'lane moves',len(lm),d['coverage'],'first',min((e['at'] for e in out),default=None),flush=True)
