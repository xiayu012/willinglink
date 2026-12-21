import os as _os
HERE=_os.path.dirname(_os.path.abspath(__file__))
REPO=_os.path.abspath(_os.path.join(HERE,'..','..'))
LAWDIR=_os.environ.get('LAW_DB') or _os.path.join(REPO,'.lawdb')
_os.chdir(HERE)
import json,re,sys
t=sys.argv[1]; pat=re.compile(sys.argv[2],re.I)
# 第三个参数（topics.json 的 not）：命中就不算本主题，例如投诉部门主题里的反歧视/公平住房投诉。
notpat=re.compile(sys.argv[3],re.I) if len(sys.argv)>3 and sys.argv[3] else None
R=json.load(open(f'out/{t}.json',encoding='utf8'))
# topics.json 的 misfire：人读过、确认摘到的句子不是本主题（或不是本州）的辖区，句子不算数，交给对账重新判。
MIS=json.load(open('topics.json',encoding='utf8')).get(t,{}).get('misfire',{})
out={}
for x in R:
    ks=[] if x['name'] in MIS else [k for k in (x.get('kept') or []) if pat.search(k['sentence']) and not (notpat and notpat.search(k['sentence']))]
    out[x['name']]={'has':bool(ks),'files':len(x.get('files') or []),'web':bool(x.get('fallback') and x['fallback'].get('saved')),'ex':(ks[0]['sentence'][:200] if ks else ''),'sec':(ks[0].get('section','') if ks else '')}
json.dump(out,open(f'out/{t}.class.json','w',encoding='utf8'),ensure_ascii=False)
for n,v in out.items():
    print(f"{n:24} {'HAS ' if v['has'] else '--  '} f{v['files']}{' web' if v['web'] else ''} {v['sec'][:14]:14} {v['ex'][:150]}")
