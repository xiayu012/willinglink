import re, json, gzip, math, collections, sys
import pyarrow.parquet as pq
t = pq.read_table('metadata.parquet', columns=['prompt','user_name','timestamp','seed'])
P=t.column('prompt').to_pylist(); U=t.column('user_name').to_pylist(); T=t.column('timestamp').to_pylist()
def key(p): return re.sub(r'\s+',' ',p).strip().lower()
sess=collections.defaultdict(set); users=collections.defaultdict(set); imgs=collections.Counter()
WEIGHT=re.compile(r'[()\[\]{}]|:\s*\d+(\.\d+)?')
def phrases(p):
    out=[];seen=set()
    for raw in re.split(r'[,;\n]+',p):
        ph=re.sub(r'\s+',' ',WEIGHT.sub('',raw)).strip().lower()
        if len(ph)<3 or len(ph)>60 or ph in seen: continue
        seen.add(ph); out.append(ph)
    return out
ph_users=collections.defaultdict(set)
for p,u,ts in zip(P,U,T):
    if not p: continue
    k=key(p); imgs[k]+=1; users[k].add(u)
    sess[k].add(ts.strftime('%Y%m%d%H%M') if ts else '')
    for ph in phrases(p): ph_users[ph].add(u)
corpus=[l.strip() for l in gzip.open(sys.argv[1],'rt',encoding='utf-8') if l.strip()]
rows=[]; hit=0
for c in corpus:
    k=key(c); s=len(sess.get(k,())); n=imgs.get(k,0); us=len(users.get(k,()))
    if n: hit+=1
    rows.append((s,n,us))
print('corpus',len(corpus),'matched',hit)
dist=collections.Counter(min(r[0],10) for r in rows); print('sessions dist',sorted(dist.items()))
dist=collections.Counter(min(r[2],5) for r in rows); print('users dist',sorted(dist.items()))
cphr=set(ph for c in corpus for ph in phrases(c))
pu={ph:len(ph_users[ph]) for ph in cphr if len(ph_users.get(ph,()))>=2}
print('corpus phrases',len(cphr),'with>=2 users',len(pu))
json.dump({'prompt':[[r[0],r[2]] for r in rows],'phrase':pu},gzip.open('prior.json.gz','wt',encoding='utf-8'),separators=(',',':'))
top=sorted(range(len(rows)),key=lambda i:-(rows[i][0]+2*rows[i][2]))[:15]
for i in top: print(rows[i], corpus[i][:110])
