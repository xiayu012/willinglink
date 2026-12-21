import os as _os
HERE=_os.path.dirname(_os.path.abspath(__file__))
REPO=_os.path.abspath(_os.path.join(HERE,'..','..'))
LAWDIR=_os.environ.get('LAW_DB') or _os.path.join(REPO,'.lawdb')
_os.chdir(HERE)
import json,re,sys
t=sys.argv[1]; kw=re.compile(sys.argv[2],re.I); lim=int(sys.argv[3]) if len(sys.argv)>3 else 2
for x in json.load(open(f'out/{t}.json',encoding='utf8')):
    ks=[k for k in (x.get('kept') or []) if kw.search(k['sentence']) and len(k['sentence'])>40]
    seen=set(); out=[]
    for k in ks:
        s=k['sentence']
        if s in seen: continue
        seen.add(s); out.append(f"   {k.get('section','')}| {s[:230]}")
    print('==',x['name'],len(x.get('kept') or []),x.get('note',''))
    print('\n'.join(out[:lim]))
