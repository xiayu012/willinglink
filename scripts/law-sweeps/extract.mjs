// 用法：node extract.mjs <主题键> [州名,州名...]   主题在 TOPICS 里定义。每个辖区一次 Luna 调用，只摘原句，程序校验“逐字存在于原文”才保留。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync, execFile } from 'node:child_process';
import { promisify } from 'node:util';
const execFileP = promisify(execFile);
import { batch, examOf, REDO } from './paid.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const LAW = process.env.LAW_DB || path.resolve(HERE, '../../.lawdb');
const OUT = path.join(HERE, 'out');
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(path.join(LAW, 'web'), { recursive: true });
const ST = { Alabama:'AL', Alaska:'AK', Arizona:'AZ', Arkansas:'AR', California:'CA', Colorado:'CO', Connecticut:'CT', Delaware:'DE', 'District of Columbia':'DC', Florida:'FL', Georgia:'GA', Hawaii:'HI', Idaho:'ID', Illinois:'IL', Indiana:'IN', Iowa:'IA', Kansas:'KS', Kentucky:'KY', Louisiana:'LA', Maine:'ME', Maryland:'MD', Massachusetts:'MA', Michigan:'MI', Minnesota:'MN', Mississippi:'MS', Missouri:'MO', Montana:'MT', Nebraska:'NE', Nevada:'NV', 'New Hampshire':'NH', 'New Jersey':'NJ', 'New Mexico':'NM', 'New York':'NY', 'North Carolina':'NC', 'North Dakota':'ND', Ohio:'OH', Oklahoma:'OK', Oregon:'OR', Pennsylvania:'PA', 'Rhode Island':'RI', 'South Carolina':'SC', 'South Dakota':'SD', Tennessee:'TN', Texas:'TX', Utah:'UT', Vermont:'VT', Virginia:'VA', Washington:'WA', 'West Virginia':'WV', Wisconsin:'WI', Wyoming:'WY', 'Puerto Rico':'PR', Guam:'GU', 'U.S. Virgin Islands':'VI', 'Northern Mariana Islands':'MP', 'American Samoa':'AS' };
const TOPICS = {
  receiver: { kw: /receiver/gi, ask: 'a court appointing a receiver (or trustee/custodian) for an HOA or condominium association, or for a unit, including when it can happen, who may ask, and what the receiver may do. Include a sentence only if it states when or how a receiver may be appointed or what the receiver may do.' },
  records_penalty: { kw: /(penalt|per day|fine of|\$[0-9][0-9,]*)[^.]{0,200}(record|book|document|inspect)|(record|book|document|inspect)[^.]{0,200}(penalt|per day|\$[0-9][0-9,]*|attorney)/gi, ask: 'a penalty, daily fine, damages, attorney fees or other consequence when an association fails to make records available to a member or owner, or the deadline for it to respond to a records request. Include a sentence only if it states a deadline or a consequence for withholding records.' },
  fine_hearing: { kw: /(fine|penalt)[^.]{0,300}(hearing|opportunity to be heard|notice)|(hearing|opportunity to be heard)[^.]{0,300}(fine|penalt)/gi, ask: 'the procedure an association must follow before imposing a fine on an owner: written notice, a hearing or opportunity to be heard before the board or a committee, a number of days, who decides, or a limit on the fine amount. Include a sentence only if it states such a requirement or limit.' },
  meeting_court: { kw: /(annual|regular|special) meeting[^.]{0,300}(court|circuit|district|superior)|(court|circuit|district|superior)[^.]{0,300}(order|compel|call)[^.]{0,100}meeting|fails? to (hold|call)[^.]{0,80}meeting/gi, ask: 'what an owner or member can do when the association fails to hold its annual or required meeting: a court ordering or compelling a meeting, a deadline after which owners may call a meeting themselves, or a court-ordered election. Include a sentence only if it states such a remedy or deadline.' },
  directors_records: { kw: /director[^.]{0,200}(inspect|examin|books|records)|(inspect|examin)[^.]{0,200}director/gi, ask: 'a director of a nonprofit corporation, HOA or condominium association having a right to inspect or copy the corporation\'s books and records, as distinct from the right of ordinary members. Include a sentence only if it speaks of directors (not only members).' },
  deemed_approval: { kw: /(deemed|considered|presumed|shall be) (to be )?(approved|granted|consented)|failure (of the (board|committee|association) )?to (respond|act|approve|disapprove|deny)|within [a-z0-9() -]{1,25} days[^.]{0,200}(approv|disapprov|architectural)/gi, ask: 'an architectural or improvement application to the association being deemed approved or allowed to proceed if the association does not answer within a time limit, or a deadline by which the association must decide. Include a sentence only if it states a response deadline or a deemed-approval consequence.' },
  // 州级受理业主投诉的部门（2026-12-21 线上实测：业主被协会无视后，网站 AI 说不出州里哪个部门受理投诉，例：弗吉尼亚公寓业主要账目没人理）。
  state_complaint_office: { kw: /ombuds|(division|commission|department|office|agency|bureau)[^.]{0,120}(complaint|investigat|hearing|petition)|(complaint|petition)[^.]{0,120}(division|commission|department|office|agency|bureau)/gi, ask: 'a state agency, ombudsman, office, division or commission that receives or investigates complaints by owners about an HOA, planned community or condominium association: which office it is, what it can do (mediate, hold hearings, issue orders, impose fines, or only record or refer), whether the owner must first use the association\'s own complaint procedure, and any deadline or filing fee. Include a sentence only if it states such an office\'s role or powers, or such a requirement, deadline or fee.' },
  foreclosure: { kw: /foreclos/gi, ask: 'conditions or limits on an HOA or condominium association foreclosing its assessment lien: a minimum amount owed, a minimum number of months or days overdue, a required board vote, required prior notices or waiting periods, a ban on foreclosing for fines or late fees only, or required court action. Include a sentence only if it states such a condition or limit.' },
};
const norm = (s) => s.replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim();
function filesFor(name) {
  const ab = ST[name]; const slug = name.toLowerCase().replace(/[. ]+/g, '-').replace('u-s-', '');
  const out = [];
  for (const dir of ['hopb', 'official', 'official2', '.']) {
    const d = path.join(LAW, dir); if (!fs.existsSync(d)) continue;
    for (const f of fs.readdirSync(d)) {
      if (!f.endsWith('.txt')) continue;
      const low = f.toLowerCase();
      const hit = dir === 'hopb' ? low.startsWith(slug + '-') : new RegExp(`^${ab.toLowerCase()}[_.]`).test(low);
      if (hit && !/director|nonprofit|np\b|hopb_|_nonprofit|nonstock|_np|^..\.txt$/i.test(f) || (hit && /condo|cic|hoa|poa|lien|planned|27|3315|5315|339|1123|3_16|3_21|34_35|34_08|14_204|21gc|ley129|43_15|57_8|209/i.test(f))) out.push(path.join(d, f));
    }
  }
  // 联网下载的页面只认讲本辖区的：搜索常拿别州的页面凑数（12-21 缅因目录里存的是宾州法、马萨诸塞摘到的是未通过的议案）。
  const wd = path.join(LAW, 'web', slug); if (fs.existsSync(wd)) for (const f of fs.readdirSync(wd)) if (f.endsWith('.txt') && aboutHere(name, path.join(wd, f))) out.push(path.join(wd, f));
  return [...new Set(out)];
}
const NAME_RE = (name) => new RegExp(name === 'U.S. Virgin Islands' ? 'Virgin Islands' : name === 'District of Columbia' ? 'District of Columbia|D\\.C\\. Code' : name.replace(/ /g, '\\s+'), 'i');
const BILL = /\/bills?\/(?!(\d{4}\/)?mca\b)|billtext|\/bill_?status|legiscan|\bproposed\b/i; // 蒙大拿法典本身放在 /bills/mca/ 下，不是议案
function aboutHere(name, file) {
  const head = fs.readFileSync(file, 'utf8').slice(0, 8000);
  const src = (head.match(/^SOURCE: (\S+)/m) || [])[1] || '';
  if (!src) return true; // 早年手工下载、没有来源头的文件照旧信任
  if (BILL.test(src)) return false; // 议案不是法律
  return NAME_RE(name).test(head);
}
function windows(text, kw, pad = 700, max = 36000) {
  const t = text.replace(/\s+/g, ' '); const spans = [];
  for (const m of t.matchAll(kw)) { const a = Math.max(0, m.index - pad), b = Math.min(t.length, m.index + pad); if (spans.length && a <= spans[spans.length - 1][1]) spans[spans.length - 1][1] = b; else spans.push([a, b]); }
  let s = spans.map(([a, b]) => t.slice(a, b)).join(' … '); return s.slice(0, max);
}
// 每个辖区一次 Luna：prep 读本地条文拼提示词（不花钱），finish 核对模型摘的句子逐字存在于原文。花钱只在 extractAll 里经 paid.mjs 走 paid-batch。
function prep(name, topic) {
  const files = filesFor(name); if (!files.length) return { name, files: [], note: 'no local files' };
  const chunks = []; const sources = {};
  for (const f of files) { const raw = fs.readFileSync(f, 'utf8'); sources[f] = norm(raw); const w = windows(raw, topic.kw); if (w) chunks.push(`### FILE ${path.basename(f)}\n${w}`); }
  const body = chunks.join('\n\n').slice(0, 60000);
  if (!body) return { name, files, note: 'no matching text' };
  return { name, files, sources, prompt: promptFor(name, topic, body) };
}
function promptFor(name, topic, body) {
  return `You are extracting statute text. Below are excerpts from ${name} statutes (from several files). Task: list every sentence that states ${topic.ask}\nRules: copy each sentence EXACTLY, character for character, from the excerpts; do not paraphrase, shorten or combine; also give the section number if it appears near the sentence. If nothing qualifies return an empty list.\nReturn JSON only: {"quotes":[{"file":"<file name>","section":"<section number or empty>","sentence":"<exact sentence>"}]}\n\n${body}`;
}
function squash(s) { return String(s).replace(/[\s§]+/g, ''); }
const lunaBody = (p) => ({ model: 'openai/gpt-6-luna', messages: [{ role: 'user', content: p.prompt }], response_format: { type: 'json_object' } });
function finish(p, content) {
  const files = p.files.map((f) => path.basename(f));
  if (content == null) return { name: p.name, files, error: 'no answer' };
  let q = []; try { q = JSON.parse(content).quotes || []; } catch { return { name: p.name, files, kept: [], dropped: 0, note: 'bad json' }; }
  const all = Object.values(p.sources).join(' ');
  const kept = [], dropped = [];
  for (const x of q) { const s = norm(String(x.sentence || '')); (s.length > 20 && all.includes(s) ? kept : dropped).push({ ...x, sentence: s }); }
  return { name: p.name, files, kept, dropped: dropped.length };
}
// 考题：topics.json 的 exam。yes 辖区本地条文里确有这条，摘出的句子里要有一句命中本主题的 has；no 辖区本地有整部法却没有这条，一句都不许命中。
const hasRe = () => { try { return new RegExp(SPEC.has, 'i'); } catch { return null; } };
const hits = (r) => { const re = hasRe(); return (r.kept || []).some((k) => (re ? re.test(k.sentence) : true)); };
async function extractAll(names, topic) {
  const ps = names.map((n) => prep(n, topic));
  const ready = ps.filter((p) => p.prompt);
  const ex = examOf(SPEC);
  // 只考本地有条文的辖区（摘句只读本地）。再加一道必有的反例：把第一个“确有”辖区的摘录里命中本主题 has 的句子全删掉，
  // 剩下的上下文一模一样，正确答案一定是“没有”（摘出的句子必须逐字在这段里且命中 has）。考的是它不乱摘。
  const re = hasRe();
  const exam = [...Object.keys(ex.yes).map((n) => [n, 'YES']), ...ex.no.map((n) => [n, 'NO'])]
    .filter(([n]) => ST[n])
    .map(([n, want]) => [prep(n, topic), want])
    .filter(([p]) => p.prompt)
    // “确有”的辖区，本地条文里得真有那一条（条号出现在本地文本里），不然摘句本来就摘不到，考的是本地库不是问法。
    .filter(([p, want]) => want !== 'YES' || squash(Object.values(p.sources).join(' ')).includes(squash(ex.yes[p.name])))
    .map(([p, want]) => ({ item: p, want, ok: (text) => hits(finish(p, text)) === (want === 'YES') }));
  const base = exam.find((e) => e.want === 'YES')?.item;
  if (base && re) {
    const body = base.prompt.slice(base.prompt.indexOf('\n\n### FILE') + 2).split(/(?<=\.)\s+/).filter((x) => !re.test(x)).join(' ');
    const c = { name: base.name + ' (minus the answer)', files: [], sources: { control: norm(body) }, prompt: promptFor(base.name, topic, body) };
    exam.push({ item: c, want: 'NO', ok: (text) => !hits(finish(c, text)) });
  }
  const res = await batch({ name: 'law-extract-' + topicKey, items: ready, id: (p) => p.name, body: lunaBody, exam });
  console.log(`extract ${topicKey}: ${ready.length} with text (reused ${res.reused}, asked ${res.asked}, $${res.usd.toFixed(3)})`);
  return ps.map((p) => (p.prompt ? finish(p, res.answers[p.name]) : { name: p.name, files: (p.files || []).map((f) => path.basename(f)), quotes: [], note: p.note }));
}

// ===== 兜底：本地没搜到就自动联网搜（perplexity/sonar 经网关），把引用的网页下载成本地文件并写日志，再重新摘句 =====
const LOG = path.join(LAW, 'web', '_log.jsonl');
const BLOCKED_HOST = /justia\.com|paclii\.org|findlaw\.com|casetext\.com/; // 这些站对程序有人机验证，不去碰（findlaw 只能用内置浏览器，程序里跳过）
function strip(html) { return html.replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n'); }
const EDGE = process.env.CHROME_PATH || (process.platform === 'win32' ? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe' : '/opt/pw-browsers/chromium');
const CHALLENGE = /Just a moment|cf-chl|challenge-platform|Attention Required|Verify you are human/i;
async function viaFetch(u) {
  try { const r = await fetch(u, { headers: { 'user-agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(40000), redirect: 'follow' }); if (!r.ok) return { err: r.status };
    const ct = r.headers.get('content-type') || ''; const buf = Buffer.from(await r.arrayBuffer());
    if (/pdf/.test(ct) || u.toLowerCase().split('?')[0].endsWith('.pdf')) { const tmp = path.join(OUT, '_t.pdf'); fs.writeFileSync(tmp, buf); try { return { text: execSync(`pdftotext -layout "${tmp}" -`, { encoding: 'utf8', maxBuffer: 1e8 }) }; } catch { return { err: 'pdf' }; } }
    const html = buf.toString('utf8'); if (CHALLENGE.test(html.slice(0, 4000))) return { err: 'captcha' };
    return { text: strip(html) }; } catch (e) { return { err: String(e).slice(0, 60) }; }
}
async function viaBrowser(u) { // 无头 Edge：异步执行（原来 execSync 会卡住整个程序，24 路并发全被串行）；遇到人机验证页不绕过
  if (!fs.existsSync(EDGE)) return { err: 'no browser' };
  try {
    const { stdout } = await execFileP(EDGE, ['--headless', '--disable-gpu', '--no-sandbox', '--virtual-time-budget=8000', '--dump-dom', u], { timeout: 35000, maxBuffer: 1e8, windowsHide: true });
    if (CHALLENGE.test(stdout.slice(0, 4000))) return { err: 'captcha' };
    return { text: strip(stdout) };
  } catch (e) { return { err: 'browser ' + String(e).slice(0, 40) }; }
}
async function viaArchive(u) { // 网页档案馆里的旧版本（官方站现在拒绝程序时，旧版常常还在）
  try { const r = await fetch('https://archive.org/wayback/available?url=' + encodeURIComponent(u), { signal: AbortSignal.timeout(30000) }); const j = await r.json(); const c = j?.archived_snapshots?.closest; if (!c?.available) return { err: 'no archive' };
    const x = await viaFetch(c.url); return x.text ? { text: x.text, via: c.url } : x; } catch (e) { return { err: 'archive ' + String(e).slice(0, 40) }; }
}
async function fetchPage(u) {
  const steps = []; let p = await viaFetch(u); steps.push('fetch:' + (p.err || 'ok'));
  if (p.text && p.text.length >= 1200) return { ...p, steps };
  if (p.err !== 'captcha' && p.err !== 404 && p.err !== 410 && !p.text) { const b = await viaBrowser(u); steps.push('browser:' + (b.err || 'ok')); if (b.text && b.text.length >= 3000) return { ...b, steps }; }
  const a = (p.err === 404 || p.text) ? { err: 'skip' } : await viaArchive(u); steps.push('archive:' + (a.err || 'ok')); if (a.text && a.text.length >= 3000) return { ...a, steps };
  return { err: steps.join(' | '), steps };
}
// 兜底的三四种问法（不花钱，只拼字）。对账步骤（audit.mjs）点名的条号是线索：用条号再问一次原文网址。
function queriesFor(name, topic, haveFiles) {
  const nm = name === 'U.S. Virgin Islands' ? 'Virgin Islands' : name;
  const queries = haveFiles
    ? [`${nm} statute text: ${topic.ask} Give section numbers and the URL of the page with the full statute text.`,
       `${nm} official legislature website: the chapter of the code containing the condominium act or the homeowners association act. Give the exact URL of the chapter page or PDF.`,
       `${nm} ${topic.short || 'association'} statute section number and the legal publisher URL (public.law, casetext alternatives, state legislature, hopb.co) with full text.`]
    : [`${nm}: official full text of the condominium act, the homeowners or planned community act, and the nonprofit corporation act (whole chapters). Give the URLs of pages with the full text.`,
       `${nm} statute text: ${topic.ask}`,
       `${nm} official legislature or code revision commission website: where to read the code online. Give exact chapter URLs.`];
  const aud = auditOf(name);
  if (aud.secs && aud.secs.length) queries.push(`${nm} statutes ${aud.secs.slice(0, 3).join(', ')}: give the URL of a page showing the full text of these sections (official legislature site or a legal publisher other than justia).`);
  return queries;
}
function auditOf(name) { try { return JSON.parse(fs.readFileSync(path.join(OUT, topicKey + '.audit.json'), 'utf8'))[name] || {}; } catch { return {}; } }
const searchBody = (x) => ({ model: 'perplexity/sonar', max_tokens: 700, messages: [{ role: 'system', content: 'Find official or legal-publisher pages. List section numbers and the exact page URLs that contain the full statute text.' }, { role: 'user', content: x.q }] });
// 联网搜索的考题：已读过原文、确有条文的辖区，第一种问法的回答里必须出现那条的条号（topics.json exam.yes 的值）。
// 搜索没有“确无”可考，所以考题都是正例，但每道期望的条号不同（满足 paid-batch“至少两种期望答案”）。
async function searchAll(need, topic) {
  const items = need.flatMap((r) => queriesFor(r.name, topic, (r.files || []).length > 0).map((q, k) => ({ name: r.name, k, q })));
  const ex = examOf(SPEC);
  const exam = Object.entries(ex.yes).map(([n, sec]) => ({ item: { name: n, k: 0, q: queriesFor(n, topic, true)[0] }, want: sec, ok: (t) => squash(t).includes(squash(sec)) }));
  const res = await batch({ name: 'law-search-' + topicKey, items, id: (x) => `${x.name}#${x.k}`, body: searchBody, exam, redo: items.filter((x) => REDO.includes(x.name)).map((x) => `${x.name}#${x.k}`) });
  console.log(`search ${topicKey}: ${items.length} questions for ${need.length} jurisdictions (reused ${res.reused}, asked ${res.asked}, $${res.usd.toFixed(3)})`);
  /** @type {Record<string, {q: string, text: string}[]>} */
  const by = {};
  for (const x of items) (by[x.name] ||= []).push({ q: x.q, text: res.answers[`${x.name}#${x.k}`] || '' });
  return by;
}
// 把搜索回答里的网址下载成本地文件（不花钱），写日志。
async function download(name, answers) {
  const slug = name.toLowerCase().replace(/[. ]+/g, '-').replace('u-s-', ''); const dir = path.join(LAW, 'web', slug); fs.mkdirSync(dir, { recursive: true });
  const urls = new Set(auditOf(name).urls || []), leads = new Set();
  for (const a of answers) {
    (a.text.match(/https?:\/\/[^\s\])>"'<,]+/g) || []).map((u) => u.replace(/\[\d*\]?$/, '').replace(/[.;:`*]+$/, '')).forEach((u) => urls.add(u));
    (a.text.match(/(?:§+\s?|\bsection\s)[0-9][0-9A-Za-z.:\-()]*/gi) || []).forEach((x) => leads.add(x.trim()));
  }
  const saved = [], tried = [];
  const deadline = Date.now() + 45000; // 每辖区总时限 45 秒：超时的网址记为 timeout，不拖整批
  await Promise.all([...urls].slice(0, 7).map(async (u) => {
    if (BLOCKED_HOST.test(u)) { tried.push({ u, r: 'skipped (captcha host)' }); return; }
    if (BILL.test(u)) { tried.push({ u, r: 'skipped (bill, not law)' }); return; }
    const p = await Promise.race([fetchPage(u), new Promise((r) => setTimeout(() => r({ err: 'timeout 45s' }), Math.max(1000, deadline - Date.now())))]);
    if (p.err) { tried.push({ u, r: String(p.err) }); return; }
    if (p.via) tried.push({ u, r: 'via archive ' + p.via });
    const fn = path.join(dir, u.replace(/^https?:\/\//, '').replace(/[^a-z0-9]+/gi, '_').slice(0, 90) + '.txt');
    fs.writeFileSync(fn, `SOURCE: ${u}\nDOWNLOADED: ${new Date().toISOString().slice(0, 10)}\nFOUND-BY: ${(answers[0]?.q || '').slice(0, 120)}\n\n${p.text}`); saved.push(fn); tried.push({ u, r: 'saved ' + p.text.length });
  }));
  fs.appendFileSync(LOG, JSON.stringify({ at: new Date().toISOString(), name, topic: topicKey, queries: answers.map((a) => a.q), tried, leads: [...leads].slice(0, 12) }) + '\n');
  return { saved, tried };
}
const topicKey = process.argv[2]; const topic = TOPICS[topicKey]; if (!topic) { console.error('unknown topic'); process.exit(1); }
const SPEC = JSON.parse(fs.readFileSync(path.join(HERE, 'topics.json'), 'utf8'))[topicKey] || {};
const names = process.argv[3] && !process.argv[3].startsWith('--') ? process.argv[3].split(',') : Object.keys(ST);
if (!(process.env.AI_GATEWAY_API_KEY || '').trim()) { console.error('缺少环境变量 AI_GATEWAY_API_KEY'); process.exit(2); }
const results = await extractAll(names, topic);
if (process.argv.includes('--fallback')) {
  // 7 天内联网找过的辖区不再下载一遍（搜索的回答本来就存着，不会重花钱）；要重找用 REDO=州名 点名。
  const recent = new Set(); try { for (const l of fs.readFileSync(LOG, 'utf8').split('\n').filter(Boolean)) { const x = JSON.parse(l); if (x.topic === topicKey && Date.now() - Date.parse(x.at) < 7 * 864e5) recent.add(x.name); } } catch {}
  const need = results.filter((r) => !r.error && !(r.kept && r.kept.length) && (REDO.includes(r.name) || !recent.has(r.name)));
  const found = need.length ? await searchAll(need, topic) : {};
  const fb = {};
  let k = 0;
  async function fw() { while (k < need.length) { const r = need[k++]; try { fb[r.name] = await download(r.name, found[r.name] || []); } catch (e) { fb[r.name] = { err: String(e).slice(0, 100) }; } } }
  await Promise.all(Array.from({ length: 16 }, fw));
  const again = need.filter((r) => fb[r.name]?.saved?.length);
  const redone = again.length ? await extractAll(again.map((r) => r.name), topic) : [];
  for (const r of need) {
    const f = fb[r.name];
    const n = redone.find((x) => x.name === r.name);
    if (n) Object.assign(r, n, { fallback: { saved: f.saved.map((x) => path.basename(x)), tried: f.tried } });
    else r.fallback = f || null;
  }
  console.log('fallback for', need.length, 'jurisdictions,', again.length, 'got new pages');
}
results.sort((a, b) => a.name.localeCompare(b.name));
// 只跑了部分辖区（试跑）时并进原有结果。2026-12-21 试跑一个州把整份结果覆盖成只剩那一个州。
const outFile = path.join(OUT, `${topicKey}.json`);
let merged = results;
if (names.length < Object.keys(ST).length && fs.existsSync(outFile)) {
  try { const got = new Set(results.map((r) => r.name)); merged = [...JSON.parse(fs.readFileSync(outFile, 'utf8')).filter((r) => !got.has(r.name)), ...results].sort((a, b) => a.name.localeCompare(b.name)); } catch {}
}
fs.writeFileSync(outFile, JSON.stringify(merged, null, 1));
console.log(`done ${results.length} jurisdictions`);
for (const r of results) console.log(r.name.padEnd(24), r.error ? 'ERR ' + r.error : `files ${r.files?.length ?? 0} kept ${r.kept?.length ?? 0} dropped ${r.dropped ?? 0} ${r.note || ''}`);
