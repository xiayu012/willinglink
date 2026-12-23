import os as _os
HERE=_os.path.dirname(_os.path.abspath(__file__))
REPO=_os.path.abspath(_os.path.join(HERE,'..','..'))
LAWDIR=_os.environ.get('LAW_DB') or _os.path.join(REPO,'.lawdb')
_os.chdir(HERE)
import json,re,os,sys,glob,datetime
TODAY=datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%d')
def entry(j,sec,url,quote=None,since=None,note=''):
    # “有”必须带读到的原句（law-sweeps.test.mjs 从 2026-12-24 起强制）。沿用旧记录的“有”写明是哪天读的，不冒充今天读过。
    q=lambda s: json.dumps(re.sub(r'\s+',' ',s).strip()[:600],ensure_ascii=False)
    return f"      '{j}': {{ has: {q(sec)}, "+(f'quote: {q(quote)}, ' if quote else '')+(f"checked: '{since}', " if since else '')+f"url: '{url}' }},{note}"
LAW=LAWDIR
def src_of(fname):
    for d in ['hopb','official','official2','.']+[os.path.relpath(p,LAW) for p in glob.glob(LAW+'/web/*')]:
        p=os.path.join(LAW,d,fname)
        if os.path.exists(p):
            h=open(p,encoding='utf8',errors='ignore').read(400)
            m=re.search(r'SOURCE:\s*(\S+)',h)
            if m and m.group(1).startswith('https://'): return m.group(1).rstrip('[')
    return None
BLK={'American Samoa':('没有任何可读的英文条文来源：paclii.org 人机验证，asbar.org 拒绝程序访问','https://paclii.org/as/legis/consol_act/cap318',['https://paclii.org/as/legis/consol_act/cap318','https://pacliirms.austlii.edu.au/as/legis/consol_act/cap318','https://asbar.org/legal-resources/code-annotated/code-annotated-by-title-and-chapter/']),
'U.S. Virgin Islands':('只找到 Justia（人机验证），官方站没有可读条文','https://law.justia.com/codes/virgin-islands/title-28/chapter-33/',['https://law.justia.com/codes/virgin-islands/title-28/chapter-33/','https://law.justia.com/codes/virgin-islands/2019/title-28/chapter-23/531/','https://codes.findlaw.com/vi/'])}
def has_pages(name,topic=None):
    # 该州在这个主题上联网兜底真的存下过页面（日志里有 saved），才信“没有”
    p=LAW+'/web/_log.jsonl'
    if os.path.exists(p):
        for l in open(p,encoding='utf8'):
            x=json.loads(l)
            if x['name']==name and (topic is None or x['topic']==topic) and any(t['r'].startswith('saved') for t in x['tried']): return True
    return False
def local_sources(files):
    out=[]
    for f in files:
        u=src_of(f)
        if u and u not in out: out.append(u)
    return out
def leads_of(name):
    out=[]
    p=LAW+'/web/_log.jsonl'
    if os.path.exists(p):
        for l in open(p,encoding='utf8'):
            x=json.loads(l)
            if x['name']==name:
                for t in x.get('leads',[]):
                    if t not in out: out.append(t)
    return out[:8]
AUD={}
def tried_urls(name):
    u=[]
    p=LAW+'/web/_log.jsonl'
    if os.path.exists(p):
        for l in open(p,encoding='utf8'):
            x=json.loads(l)
            if x['name']==name:
                for t in x['tried']:
                    w=t['u'].rstrip('[').split('[')[0]
                    if w.startswith('https://') and w not in u: u.append(w)
    return u
BILL_RE=re.compile(r'/bills?/(?!(\d{4}/)?mca\b)|billtext|/bill_?status|billstatus|legiscan|\bproposed\b',re.I)
def old_has(key):
    # 已有记录里读过原文的“有”不许被自动流程降级（手工核过的比自动摘句更可靠）
    import subprocess
    out=subprocess.run(['node','-e',"import('./workers/gmail/law-sweeps.mjs').then(m=>console.log(JSON.stringify(m.SWEEPS)))"],cwd=REPO,capture_output=True,text=True,encoding='utf8').stdout
    for s in json.loads(out):
        # 来源是议案（不是生效的法律）的旧“有”不保留：12-21 密西西比的止赎“有”来自 2011 年没通过的 HB1366
        if s['topic'].startswith(key[:12]): return {j:{**v,'checked':v.get('checked') or s['checked']} for j,v in s['where'].items() if v.get('has') and not BILL_RE.search(v.get('url',''))}
    return {}
def record_file(topic,key):
    # 一个主题一个文件：标题对得上的就改那一个，没有就按主题编号新建
    for p in sorted(glob.glob(REPO+'/workers/gmail/law-sweeps/*.mjs')):
        if "topic: '"+key[:12] in open(p,encoding='utf8').read(): return p
    return REPO+'/workers/gmail/law-sweeps/'+topic.replace('_','-')+'.mjs'
def read_lines(topic,key):
    # 已有记录里带 read 字段的辖区（人读过原文、写明读到什么）原样保留，整行照抄
    out={}
    p=record_file(topic,key)
    if not os.path.exists(p): return out
    import re as _r
    text=open(p,encoding='utf8').read()
    was=_r.search(r"^  checked: '([^']+)'",text,_r.M).group(1)
    for line in text.split('\n'):
        m=_r.match(r"\s+'([^']+)': \{.*\bread: '",line)
        # 沿用的“有”补上当时的日期，整个文件换成今天的日期后仍看得出它是哪天读的
        if m: out[m.group(1)]=line if not _r.search(r'\bhas: ',line) or _r.search(r'\bchecked: ',line) else line.replace('{ ',"{ checked: '"+was+"', ",1)
    return out
STICKY=[]
def build(topic,key,label_has,comment):
    OLD=old_has(key); global READ; READ=read_lines(topic,key)
    MISF=cfg.get(topic,{}).get('misfire',{})
    R={x['name']:x for x in json.load(open(f'out/{topic}.json',encoding='utf8'))}
    C=json.load(open(f'out/{topic}.class.json',encoding='utf8'))
    J=list(R.keys())
    global AUD
    AUD=json.load(open(f'out/{topic}.audit.json',encoding='utf8')) if os.path.exists(f'out/{topic}.audit.json') else {}
    # 精度这一步（verify.mjs）读过点名条文的结论：confirmed=读到原句记“有”，refuted=条文本身读完没有这句记“没有”，其余照旧存疑
    VER=json.load(open(f'out/{topic}.verify.json',encoding='utf8')) if os.path.exists(f'out/{topic}.verify.json') else {}
    L=[]
    for j in sorted(J):
        x=R[j]; c=C[j]; files=x.get('files') or []
        first=None
        for f in files:
            u=src_of(f)
            if u: first=u; break
        if j in READ:
            L.append(READ[j])  # 人读过原文的记录（带 read 字段），自动流程不改
        elif j in OLD and not c['has'] and j not in MISF:  # misfire 名单上的旧“有”是摘错的，不保留
            o=OLD[j]; L.append(entry(j,o['has'],o['url'],o.get('quote'),o['checked']))  # 保留手工核过的“有”
            STICKY.append(f"{topic} {j} {o['has']}")  # 这次没摘到、只靠旧记录撑着的“有”：打印出来给人看（12-21 爱达荷/萨摩亚的别州条号就是这样残留的）
        elif j in MISF:  # 人读过、确认摘错的（别州条号、联邦法、议案）：这次自动摘到也不算“有”，记存疑并写明原因（12-21 艾奥瓦/路易斯安那摘到夏威夷 514B-129）
            tu=list(dict.fromkeys(tried_urls(j)+local_sources(files)+([first] if first else [])))
            L.append(f"      '{j}': {{ blocked: '存疑：自动摘到的句子经人核对不对（{MISF[j].replace(chr(39),'')}），本辖区原文还没读到这条，不能记有也不能记没有', url: '{first or tu[0]}', tried: {tu[:6]!r} }},")
        elif c['has']:
            k=[k for k in x['kept'] if k['sentence'][:200]==c['ex'][:200] or True][0]
            fl=None; said=c['ex']
            for k in x['kept']:
                if k['sentence'].startswith(c['ex']): fl=k.get('file'); said=k['sentence']; break
            u=src_of(fl) if fl else None
            u=u or first
            sec=c['sec'].strip().replace("'","") or label_has
            L.append(entry(j,sec[:40],u,said))
        elif VER.get(j,{}).get('result')=='confirmed' and VER[j].get('url'):
            v=VER[j]; sec=(v.get('sec') or label_has).replace("'","").rstrip(':').strip()
            L.append(entry(j,sec[:40],v['url'],v.get('sentence'),note='  // 存疑项由 verify.mjs 读点名条文确认'))
        elif j in BLK:
            r,u,t=BLK[j]; L.append(f"      '{j}': {{ blocked: '{r}', url: '{u}', tried: {t!r} }},")
        elif files and first and AUD.get(j,{}).get('disputed'):
            a=AUD[j]; tu=tried_urls(j)+local_sources(files)
            why='程序读了点名条文本身也没摘到这句，但一次没摘到不能证明没有' if VER.get(j,{}).get('result')=='refuted' else '原文未读到'
            L.append(f"      '{j}': {{ blocked: '存疑：本地和联网下载的条文里没摘到，但独立的联网搜索称该州有（{', '.join(a['secs'])}），{why}，不能记没有', url: '{first}', tried: {list(dict.fromkeys(tu))[:6]!r} }},")
        elif files and first and ((j in AUD and not AUD[j].get('disputed') and not AUD[j].get('error')) if AUD else has_pages(j,topic)):  # 有对账：独立搜索也答 NO 才记没有；没有对账记录才退回“兜底存下过页面”
            L.append(f"      '{j}': {{ none: true, url: '{first}' }},")
        elif files and first:
            tu=tried_urls(j)+local_sources(files); ld=leads_of(j)
            L.append(f"      '{j}': {{ blocked: '本地有该州文件但没摘到句子，联网兜底也没存下任何可读页面（官方站超时、人机验证或没有页面），不能记没有。搜索回答点名的条号线索：{', '.join(ld) or '无'}', url: '{first}', tried: {list(dict.fromkeys(tu))[:6]!r} }},")
        else:
            tu=tried_urls(j)
            if len(tu)>=3: L.append(f"      '{j}': {{ blocked: '本地和自动联网搜索（三种问法、fetch、无头浏览器、网页档案馆）都没取到可读条文，见 lawdb/web/_log.jsonl', url: '{tu[0]}', tried: {tu[:6]!r} }},")
            else: L.append(f"      '{j}': {{ blocked: 'TODO-自动流程没试够三个网址，需要再跑 extract.mjs --fallback', url: 'https://www.hopb.co/hoa-state-laws', tried: {tu!r} }},")
    return f"""export default {{
  topic: '{key}',
  checked: '{TODAY}',
  // {comment}
  citations: [],
  where: {{
{chr(10).join('    '+l.strip() for l in L)}
  }},
}};
"""

import sys
cfg=json.load(open('topics.json',encoding='utf8'))
names=sys.argv[1:] or list(cfg)
for t in names:
    c=cfg[t]
    # 先分类
    import subprocess
    subprocess.run([sys.executable,'classify.py',t,c['has'],c.get('not','')],capture_output=True,env={**os.environ,'PYTHONIOENCODING':'utf8'})
    rec=build(t,c['key'],c['label'],c['comment'])
    p=record_file(t,c['key'])
    if os.path.exists(p):
        import re as _re
        mm=_re.search(r"citations: \[[^\]]*\],",open(p,encoding='utf8').read())
        if mm and mm.group(0)!='citations: [],': rec=rec.replace('citations: [],',mm.group(0),1)  # 保留已登记的法条引用
    open(p,'w',encoding='utf8',newline='\n').write(rec)
print('records written:',names)
if STICKY: print('kept old has (not re-extracted this run; check by hand):', '; '.join(STICKY))
