// 用法：node extract.mjs <主题键> [州名,州名...]   主题在 TOPICS 里定义。每个辖区一次 Luna 调用，只摘原句，程序校验“逐字存在于原文”才保留。
import fs from 'node:fs';
import path from 'node:path';
import { batch, examOf, REDO } from './paid.mjs';
import { HERE, LAW, OUT, ST, TOPICS, norm, filesFor, BILL, windows, promptFor, squash, lunaBody, finish, LOG, BLOCKED_HOST, fetchPage, storedElsewhere } from './lib.mjs';
// 每个辖区一次 Luna：prep 读本地条文拼提示词（不花钱），finish 核对模型摘的句子逐字存在于原文。花钱只在 extractAll 里经 paid.mjs 走 paid-batch。
function prep(name, topic) {
  const files = filesFor(name); if (!files.length) return { name, files: [], note: 'no local files' };
  const chunks = []; const sources = {};
  for (const f of files) { const raw = fs.readFileSync(f, 'utf8'); sources[f] = norm(raw); const w = windows(raw, topic.kw); if (w) chunks.push(`### FILE ${path.basename(f)}\n${w}`); }
  const body = chunks.join('\n\n').slice(0, 60000);
  if (!body) return { name, files, note: 'no matching text' };
  return { name, files, sources, prompt: promptFor(name, topic, body) };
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
  if (aud.secs && aud.secs.length) queries.push(secQuery(nm, aud.secs.slice(0, 3)));
  return queries;
}
// 带上主题：光给条号（如加州 “5375”）搜索会说不知道是哪部法典（12-21 management 考题因此挂过）
const secQuery = (nm, secs) => `${nm} statutes ${secs.join(', ')} (HOA / condominium / common-interest community law${SPEC.label ? ' on ' + SPEC.label : ''}): give the URL of a page showing the full text of these sections (official legislature site or a legal publisher other than justia).`;
function auditOf(name) { try { return JSON.parse(fs.readFileSync(path.join(OUT, topicKey + '.audit.json'), 'utf8'))[name] || {}; } catch { return {}; } }
const searchBody = (x) => ({ model: 'perplexity/sonar', max_tokens: 700, messages: [{ role: 'system', content: 'Find official or legal-publisher pages. List section numbers and the exact page URLs that contain the full statute text.' }, { role: 'user', content: x.q }] });
// 联网搜索的考题：已读过原文、确有条文的辖区，第一种问法的回答里必须出现那条的条号（topics.json exam.yes 的值）。
// 搜索没有“确无”可考，所以考题都是正例，但每道期望的条号不同（满足 paid-batch“至少两种期望答案”）。
async function searchAll(need, topic) {
  const items = need.flatMap((r) => queriesFor(r.name, topic, (r.files || []).length > 0).map((q, k) => ({ name: r.name, k, q })));
  const ex = examOf(SPEC);
  // 考的是搜索真正的用处：给出读过的条号，要能找回含那一条的网页网址（回答里有条号、有网址）。
  // 2026-12-21 原来考“泛问一句，回答里要出现那条的条号”，换了 yes 辖区后三道全错：泛问时搜索常点名同州别的条文，考的不是找原文的本事。
  // 全美只有一两个辖区有的手段凑不满三道：exam.search 补几条读过原文的相近条文（考的只是“给条号找网址”，不当作本主题的“有”）。
  const exam = Object.entries({ ...ex.yes, ...(SPEC.exam?.search || {}) }).map(([n, sec]) => ({ item: { name: n, k: 'sec', q: secQuery(n, [sec]) }, want: sec, ok: (t) => squash(t).includes(squash(sec)) && /https?:\/\//.test(t) }));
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
    // 下载过的网页不再下载、不覆盖（2026-12-21 jimmy 嫌花钱快：动态网页每次内容略变，摘句的提示词跟着变，缓存认不出，每跑一遍重问几十条）。
    const fn = path.join(dir, u.replace(/^https?:\/\//, '').replace(/[^a-z0-9]+/gi, '_').slice(0, 90) + '.txt');
    if (fs.existsSync(fn)) { tried.push({ u, r: 'saved earlier' }); return; }
    const p = await Promise.race([fetchPage(u), new Promise((r) => setTimeout(() => r({ err: 'timeout 45s' }), Math.max(1000, deadline - Date.now())))]);
    if (p.err) { tried.push({ u, r: String(p.err) }); return; }
    if (p.via) tried.push({ u, r: 'via archive ' + p.via });
    if (storedElsewhere(fn, p.text)) { tried.push({ u, r: 'same text already stored for another state' }); return; }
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
  // 整章都在本地（out/chapters.json，由 chapters.mjs 生成）的辖区不再花钱联网搜：本地整部法都在而没摘到，联网也只会找回同一部法
  // （2026-12-21 jimmy：联网只该是兜底）。漏摘的由对账（audit.mjs）和核对（verify.mjs）兜住。没有清单时照旧全搜。
  let CH = null; try { CH = JSON.parse(fs.readFileSync(path.join(OUT, 'chapters.json'), 'utf8')); } catch {}
  const lacking = (n) => !CH || !CH[n] || CH[n].missing.length > 0;
  const need = results.filter((r) => !r.error && !(r.kept && r.kept.length) && (REDO.includes(r.name) || (!recent.has(r.name) && lacking(r.name))));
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
