# Read the written hour estimate off each agentspace story card.
import json,re,sys
SP=sys.argv[1]; b=json.load(open(f'{SP}/acts/agentspace.board.json')); ms=json.load(open(SP+'/ms.json'))['agentspace']
need={t for x in ms.values() for v in x['versions'] for t in v[1]['tickets']}; est={}; bad=[]
for c in b['cards']:
    if c['ticket'] not in need: continue
    m=re.search(r'Estimate:?\s*\**\s*(?:about\s+)?(\d+(?:\.\d+)?)\s*(hours?|h\b|minutes?|min)',c['description'],re.I)
    if m: est[c['ticket']]=float(m[1])/(60 if m[2].lower().startswith('m') else 1)
    else: bad.append(c['ticket'])
v=sorted(est.values()); print('parsed',len(v),'unparsed',bad,'between 1.5 and 2.75:',sum(1.5<=x<=2.75 for x in v))
json.dump(est,open(SP+'/est.json','w'))
