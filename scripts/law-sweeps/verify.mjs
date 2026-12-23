// 精度这一步（2026-12-21）：对账（audit.mjs）说“有”、本地摘句却没摘到的辖区叫“存疑”。以前存疑只能等人一条条去读原文，
// 现在由程序自己读：按对账点名的条号在本地条文里找到那一条（本地没有就把对账给的网址下载下来），
// 只把那一条附近的原文交给 Luna 摘原句，程序再核对句子逐字在原文里、命中本主题的 has。
//   confirmed：读到了原句 → make_sweeps 记“有”（条号 + 来源网址）
//   refuted：点名的每一条都在原文里找到了条文本身（行首的条号），读完没摘到这句 → 仍记存疑（附上这个结论），不记“没有”：
//            2026-12-21 实跑亚利桑那 33-1258 明明有“十个工作日”却被判 refuted，一次摘不到不能证明没有
//   unresolved：条文没找到或读不全 → 照旧记存疑（blocked），不许猜
// 用法：node verify.mjs <主题>   花钱走 paid.mjs → scripts/paid-batch.mjs（先考题、问过不重问、整次扫描上限、余额留底）。
import fs from 'node:fs';
import path from 'node:path';
import { batch, examOf } from './paid.mjs';
import { HERE, LAW, OUT, ST, TOPICS, norm, BILL, aboutHere, promptFor, squash, lunaBody, finish, LOG, BLOCKED_HOST, fetchPage, storedElsewhere } from './lib.mjs';

const key = process.argv[2];
const topic = TOPICS[key];
const SPEC = JSON.parse(fs.readFileSync(path.join(HERE, 'topics.json'), 'utf8'))[key];
if (!topic || !SPEC) { console.error('unknown topic'); process.exit(1); }
const auditFile = path.join(OUT, key + '.audit.json');
const AUD = fs.existsSync(auditFile) ? JSON.parse(fs.readFileSync(auditFile, 'utf8')) : {};
let hasRe = null; try { hasRe = new RegExp(SPEC.has, 'i'); } catch {}
const notRe = SPEC.not ? new RegExp(SPEC.not, 'i') : null;
// 只认讲规则的句子：目录行（“§ 414D-254 Receivership or custodianship § 414D-255 …”）和下载时写的文件头不算读到。
const rule = (s) => /\b(may|shall|must|is|are|was|be|will|has|have|entitled|required|liable|owes?|within)\b/i.test(s) && !/\b(SOURCE|DOWNLOADED|FOUND-BY):/.test(s);
const good = (s) => rule(s) && (hasRe ? hasRe.test(s) : true) && !(notRe && notRe.test(s));
const slugOf = (name) => name.toLowerCase().replace(/[. ]+/g, '-').replace('u-s-', '');

/** 该辖区本地所有条文文件（比摘句时更宽：非营利法人法等也算，条号说了算）。 */
function allFiles(name) {
  const ab = ST[name].toLowerCase(); const slug = slugOf(name); const out = [];
  for (const dir of ['hopb', 'official', 'official2', '.']) {
    const d = path.join(LAW, dir); if (!fs.existsSync(d)) continue;
    for (const f of fs.readdirSync(d)) {
      if (!f.endsWith('.txt')) continue; const low = f.toLowerCase();
      if (dir === 'hopb' ? low.startsWith(slug + '-') : new RegExp(`^${ab}[_.]`).test(low)) out.push(path.join(d, f));
    }
  }
  const wd = path.join(LAW, 'web', slug);
  if (fs.existsSync(wd)) for (const f of fs.readdirSync(wd)) if (f.endsWith('.txt') && aboutHere(name, path.join(wd, f))) out.push(path.join(wd, f));
  return [...new Set(out)];
}
/** 条号的主体：去掉 §、括号里的款项、末尾标点。“§ 718.111(12)(c)” → “718.111”。 */
const core = (sec) => String(sec).replace(/^[§\s]+|^(sec(tion)?\.?\s*)/i, '').replace(/\(.*$/, '').replace(/[.:,;-]+$/, '').trim();
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** 在一份原文里找条号：返回出现位置，heading=是否像条文本身的开头（行首，前面最多有 §/Sec./法典缩写如 NRS）。
 * 12-21 内州 116.31084 行首是 “NRS  116.31084”，原先不算条文开头，只读到目录，考题挂了。 */
function locate(raw, c) {
  const re = new RegExp(`(?<![0-9A-Za-z.-])${esc(c)}(?![0-9A-Za-z])`, 'g'); const at = [];
  for (const m of raw.matchAll(re)) {
    const lineStart = raw.lastIndexOf('\n', m.index) + 1;
    const before = raw.slice(lineStart, m.index);
    // 佛州官网整章是一整行：“720.311&#x2003; Dispute resolution. &#x2014; (1)…”，行首认不出来，只读到目录（2026-12-23）。条号后面是标题加破折号的，也是条文本身。
    const titled = /^(?:&#x?[0-9a-f]+;|\s)+[A-Z][^.]{3,160}\.\s*(?:&#x2014;|—)/i.test(raw.slice(m.index + c.length, m.index + c.length + 240));
    at.push({ i: m.index, heading: titled || /^\s*(§+\s*|sec(tion)?\.?\s*|[0-9]+\s*v\.?\s*i\.?\s*c\.?\s*§?\s*|[a-z.]+\s+§\s*|(NRS|ORS|RCW|KRS|HRS|MCL|A\.?R\.?S\.?|C\.?R\.?S\.?|G\.?S\.?|N\.?R\.?S\.?)\s*§?\s*)?$/i.test(before) });
  }
  return at;
}
/** 从本地文件里取出点名条文附近的原文。条文开头往后取 12000 字（一整条），别处的引用前三处前后各取 1200 字。 */
function gather(name, secs) {
  const files = allFiles(name); const sources = {}; const chunks = []; const found = {};
  for (const f of files) {
    const raw = fs.readFileSync(f, 'utf8'); const spans = []; let head = false;
    for (const s of secs) {
      const c = core(s); if (c.length < 3) continue;
      const at = locate(raw, c); if (!at.length) continue;
      found[s] ||= { seen: true, heading: false, file: f };
      // 行首出现可能是目录、历史注释或条文本身（2026-12-21 亚利桑那 33-1258 只读到目录；康州 47-244 读到的是修订注释）。
      // 取往后 12000 字里本主题关键词最多的那一处，一样多取最后一处。
      const score = (a) => (raw.slice(a.i, a.i + 12000).match(topic.kw) || []).length;
      const h = at.filter((a) => a.heading).reduce((best, a) => (!best || score(a) >= score(best) ? a : best), null);
      if (h) { Object.assign(found[s], { heading: true, file: f }); spans.push([h.i, h.i + 12000]); head = true; }
      for (const a of at.filter((x) => !x.heading).slice(0, 3)) spans.push([Math.max(0, a.i - 1200), a.i + 1200]);
    }
    if (!spans.length) continue;
    spans.sort((x, y) => x[0] - y[0]); const merged = [];
    for (const sp of spans) { const l = merged[merged.length - 1]; if (l && sp[0] <= l[1]) l[1] = Math.max(l[1], sp[1]); else merged.push([...sp]); }
    sources[f] = norm(raw);
    chunks.push({ head, text: `### FILE ${path.basename(f)}\n` + merged.map(([a, b]) => raw.slice(a, b).replace(/\s+/g, ' ')).join(' … ') });
  }
  // 有条文本身的文件排前面；读到了条文本身，只提到条号的别的文件就不要了（2026-12-21 康州 47-244 被一堆引用挤出 6 万字上限）。
  const any = chunks.some((c) => c.head);
  const body = chunks.filter((c) => c.head || !any).sort((a, b) => Number(b.head) - Number(a.head)).map((c) => c.text).join('\n\n').slice(0, 60000);
  return { files: Object.keys(sources), sources, body, found };
}
/** 本地没有点名的条文：把对账给的网址下载下来（不花钱），存进 web/<辖区>/，写日志。 */
async function fetchUrls(name, urls) {
  const dir = path.join(LAW, 'web', slugOf(name)); fs.mkdirSync(dir, { recursive: true }); const tried = [];
  await Promise.all(urls.slice(0, 4).map(async (u) => {
    if (BLOCKED_HOST.test(u)) { tried.push({ u, r: 'skipped (captcha host)' }); return; }
    if (BILL.test(u)) { tried.push({ u, r: 'skipped (bill, not law)' }); return; }
    // 下载过的网页不再下载、不覆盖（2026-12-21 jimmy 嫌花钱快：动态网页每次内容略变，摘句的提示词跟着变，缓存认不出，每跑一遍重问几十条）。
    const fn = path.join(dir, u.replace(/^https?:\/\//, '').replace(/[^a-z0-9]+/gi, '_').slice(0, 90) + '.txt');
    if (fs.existsSync(fn)) { tried.push({ u, r: 'saved earlier' }); return; }
    const p = await Promise.race([fetchPage(u), new Promise((r) => setTimeout(() => r({ err: 'timeout 45s' }), 45000))]);
    if (p.err) { tried.push({ u, r: String(p.err) }); return; }
    if (storedElsewhere(fn, p.text)) { tried.push({ u, r: 'same text already stored for another state' }); return; }
    fs.writeFileSync(fn, `SOURCE: ${u}\nDOWNLOADED: ${new Date().toISOString().slice(0, 10)}\nFOUND-BY: verify ${key}\n\n${p.text}`);
    tried.push({ u, r: aboutHere(name, fn) ? 'saved ' + p.text.length : 'saved but not about ' + name });
  }));
  fs.appendFileSync(LOG, JSON.stringify({ at: new Date().toISOString(), name, topic: 'verify:' + key, queries: [], tried, leads: [] }) + '\n');
  return tried;
}
function srcUrl(file) { const m = fs.readFileSync(file, 'utf8').slice(0, 400).match(/^SOURCE:\s*(https:\/\/\S+)/m); return m ? m[1] : null; }
const hits = (p, text) => (finish(p, text).kept || []).filter((k) => good(k.sentence));

// ---- 要核对的辖区 ----
const only = process.env.STATES ? new Set(process.env.STATES.split(',')) : null;
const todo = Object.entries(AUD).filter(([n, a]) => a.disputed && (!only || only.has(n)));
const items = []; const meta = {};
for (const [name, a] of todo) {
  let g = gather(name, a.secs);
  let tried = [];
  if (!g.body && (a.urls || []).length) { tried = await fetchUrls(name, a.urls); g = gather(name, a.secs); }
  meta[name] = { secs: a.secs, found: g.found, tried };
  if (!g.body) continue;
  items.push({ name, files: g.files, sources: g.sources, prompt: `The excerpts below are around ${name} section(s) ${a.secs.join(', ')}.\n` + promptFor(name, topic, g.body) });
}

// ---- 考题：读过原文、确有这条的辖区（topics.json exam.yes），本地能找到那一条的，必须摘出命中 has 的原句；
// 同一段原文删掉命中 has 的句子后，必须摘不出（考它不乱摘）。 ----
const exam = [];
// 优先考读得到条文本身的辖区；这样的不到两个时，只读到引用的也考（12-21 投诉部门主题三道里两道本地只有评注引用）。
const cand = Object.entries(examOf(SPEC).yes).filter(([n]) => ST[n]).map(([n, sec]) => [n, sec, gather(n, [sec])]).filter(([, , g]) => g.body);
const withHead = cand.filter(([, , g]) => Object.values(g.found).some((f) => f.heading));
for (const [name, sec, g] of withHead.length >= 2 ? withHead : cand) {
  const yes = { name, files: g.files, sources: g.sources, prompt: `The excerpts below are around ${name} section(s) ${sec}.\n` + promptFor(name, topic, g.body) };
  exam.push({ item: yes, want: 'YES', ok: (t) => {
    if (hits(yes, t).length) return true;
    // 只打印计数（日志公开，不印条文）：摘了几句、几句逐字对得上、几句是讲规则的、几句命中 has
    const f = finish(yes, t); const k = f.kept || [];
    console.error(`  exam ${name}: quoted ${k.length + (f.dropped || 0)}, verbatim ${k.length}, rule ${k.filter((x) => rule(x.sentence)).length}, has ${k.filter((x) => hasRe && hasRe.test(x.sentence)).length}, not ${k.filter((x) => notRe && notRe.test(x.sentence)).length}, body ${g.body.length}`);
    return false;
  } });
  const body = g.body.split(/(?<=\.)\s+/).filter((x) => !good(x)).join(' ');
  const no = { name: name + ' (minus the answer)', files: [], sources: { control: norm(body) }, prompt: `The excerpts below are around ${name} section(s) ${sec}.\n` + promptFor(name, topic, body) };
  exam.push({ item: no, want: 'NO', ok: (t) => hits(no, t).length === 0 });
}

const res = items.length ? await batch({ name: 'law-verify-' + key, items, id: (p) => p.name, body: lunaBody, exam }) : { answers: {}, reused: 0, asked: 0, usd: 0 };
const out = {};
for (const [name] of todo) {
  const m = meta[name]; const p = items.find((x) => x.name === name);
  if (!p) { out[name] = { result: 'unresolved', why: '本地和对账给的网址里都没找到点名的条文', ...m }; continue; }
  const text = res.answers[name];
  if (text == null) { out[name] = { result: 'unresolved', why: 'no answer', ...m }; continue; }
  const h = hits(p, text);
  if (h.length) {
    const k = h[0]; const f = p.files.find((x) => path.basename(x) === k.file) || p.files.find((x) => p.sources[x].includes(k.sentence)) || p.files[0];
    out[name] = { result: 'confirmed', sec: (k.section || m.secs[0] || '').slice(0, 40), url: srcUrl(f), file: path.basename(f), sentence: k.sentence.slice(0, 600) };
  } else if (m.secs.length && m.secs.every((s) => m.found[s]?.heading)) {
    out[name] = { result: 'refuted', why: '点名的条文都读到了，没有这句', url: srcUrl(m.found[m.secs[0]].file), secs: m.secs };
  } else out[name] = { result: 'unresolved', why: '只读到别处对这些条号的引用，没读到条文本身', ...m };
}
const prev = only && fs.existsSync(path.join(OUT, key + '.verify.json')) ? JSON.parse(fs.readFileSync(path.join(OUT, key + '.verify.json'), 'utf8')) : {};
fs.writeFileSync(path.join(OUT, key + '.verify.json'), JSON.stringify({ ...prev, ...out }, null, 1));
const n = (r) => Object.values(out).filter((x) => x.result === r).length;
console.log(`verify ${key}: ${todo.length} disputed (asked ${res.asked}, reused ${res.reused}, $${res.usd.toFixed(3)}) → confirmed ${n('confirmed')}, refuted ${n('refuted')}, unresolved ${n('unresolved')}`);
for (const [nm, v] of Object.entries(out)) console.log('  ', nm.padEnd(24), v.result, v.sec || (v.secs || []).join(', '));
