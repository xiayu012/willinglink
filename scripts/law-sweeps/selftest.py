import os as _os
HERE=_os.path.dirname(_os.path.abspath(__file__))
REPO=_os.path.abspath(_os.path.join(HERE,'..','..'))
LAWDIR=_os.environ.get('LAW_DB') or _os.path.join(REPO,'.lawdb')
_os.chdir(HERE)
# 流程自检（2026-12-21）：每个出过的漏洞写成一条检查，run_topic.sh 每次最后都跑；任何一条不过就退出码非零。
# 1) 对账反驳过的辖区，不许记 none（阿拉巴马漏洞）。 2) 联网兜底没存下页面的辖区，不许记 none。 3) blocked 必须列至少 3 个网址。
import json,os,re,sys,subprocess
sys.stdout.reconfigure(encoding='utf8')
WT=REPO
cfg=json.load(open('topics.json',encoding='utf8'))
only=sys.argv[1:] or list(cfg)
out=subprocess.run(['node','-e',"import('./workers/gmail/law-sweeps.mjs').then(m=>console.log(JSON.stringify(m.SWEEPS)))"],cwd=WT,capture_output=True,text=True,encoding='utf8').stdout
S=json.loads(out)
log={}
for l in open((LAWDIR+'/web/_log.jsonl'),encoding='utf8'):
    x=json.loads(l); log.setdefault((x['topic'],x['name']),[]).append(x)
bad=[];summary=[]
for t in only:
    c=cfg[t]; rec=[s for s in S if s['topic'].startswith(c['key'][:12])]
    if not rec: continue
    rec=rec[0]['where']
    aud=json.load(open(f'out/{t}.audit.json',encoding='utf8')) if os.path.exists(f'out/{t}.audit.json') else {}
    n_none=sum(1 for v in rec.values() if v.get('none')); n_blk=sum(1 for v in rec.values() if v.get('blocked')); n_has=sum(1 for v in rec.values() if v.get('has'))
    disp=[j for j,v in aud.items() if v.get('disputed')]
    for j,v in rec.items():
        if v.get('none') and aud.get(j,{}).get('disputed'): bad.append(f'{t}: {j} 记了 none 但对账反驳（{aud[j]["secs"]}）')
        if v.get('none') and aud and not (j in aud and not aud[j].get('disputed') and not aud[j].get('error')) and not any(x['tried'] and any(y['r'].startswith('saved') for y in x['tried']) for x in log.get((t,j),[])) and aud and j in aud:
            bad.append(f'{t}: {j} 记了 none 但联网兜底没存下页面')
        if v.get('blocked') and len(v.get('tried',[]))<3: bad.append(f'{t}: {j} blocked 不足 3 个网址')
    never=[j for j,v in rec.items() if v.get('blocked') and 'blocked' in v]
    summary.append(f'{t}: 有 {n_has} / 没有 {n_none} / 读不到或存疑 {n_blk}；对账反驳 {len(disp)} 个')
print('=== 自查清单 ===')
for s in summary: print(s)
fails={}
for (t,j),xs in log.items():
    for x in xs[-1:]:
        for y in x['tried']:
            h=re.sub(r'^https?://([^/]+).*',r'\1',y['u'])
            if not y['r'].startswith('saved'): fails[h]=fails.get(h,0)+1
print('一直失败的来源（次数）:',', '.join(f'{h} {n}' for h,n in sorted(fails.items(),key=lambda z:-z[1])[:6]) or '无')
if bad:
    print('!!! 不过关',len(bad),'条:'); [print('  ',b) for b in bad[:12]]; sys.exit(1)
print('自检全过')
