// 自动对账（2026-12-21 老板：流程要自己找自己的漏洞）。对某主题里“没摘到句子”的每个辖区，用独立的一条路（联网搜索模型）反问：这州到底有没有这条法？
// 回答 YES 并给出条号的，记为“存疑”，写进 out/<主题>.audit.json；make_sweeps.py 见到存疑就不许记“没有”。用法：node audit.mjs <主题>
import fs from 'node:fs';

const T = JSON.parse(fs.readFileSync('topics.json', 'utf8'));
const key = process.argv[2];
const t = T[key];
if (!t || !t.ask) { console.error('no ask for topic'); process.exit(1); }
const tok = (process.env.AI_GATEWAY_API_KEY || '').trim();
const R = JSON.parse(fs.readFileSync('out/' + key + '.json', 'utf8'));
let hasRe = null; try { hasRe = new RegExp(t.has, 'i'); } catch {}
// 凡是最后不会记成“有”的辖区都对账（包括摘到了别的句子但不是本主题的）
const need = R.filter((r) => !(r.kept || []).some((k) => (hasRe ? hasRe.test(k.sentence) : true))).map((r) => r.name);
const out = {};
// 对账缓存（2026-12-21：重跑一次七个主题光对账就上百次联网搜索）。问法一字不变且 30 天内问过，就用上次的答案，不再花钱。
import crypto from 'node:crypto';
const CACHE_F = 'out/audit-cache-' + key + '.json'; // 每个主题一份，几个主题并行跑时互不覆盖
const cache = fs.existsSync(CACHE_F) ? JSON.parse(fs.readFileSync(CACHE_F, 'utf8')) : {};
const FRESH = 30 * 86400e3;
let hits = 0;
let i = 0;
let cost = 0;
const SEC = /§+\s?[0-9][0-9A-Za-z.:()-]*|\b[0-9]{1,3}[A-Z]?[-:.][0-9][0-9A-Za-z.:()-]{2,}/g;

async function worker() {
  while (i < need.length) {
    const n = need[i++];
    const nm = n === 'U.S. Virgin Islands' ? 'Virgin Islands (U.S.)' : n;
    const question = 'Does ' + nm + ' have a statute providing ' + t.ask + '? Look in the condominium act, the HOA or planned community act, and the nonprofit corporation act. Answer YES only if a statute itself states this specific thing; a general or related statute on the same broad subject (for example one that only says a lien may be foreclosed like a mortgage, or that only gives members a right to inspect) does NOT count. First word of your answer must be YES or NO. If YES give the exact section number(s) and the URL(s) of pages showing the full text of those sections (prefer official legislature sites; not justia). If you are not sure, answer NO.';
    const ck = crypto.createHash('sha256').update(question).digest('hex').slice(0, 24);
    const c = cache[ck];
    if (c && Date.now() - c.at < FRESH) { out[n] = c.v; hits++; continue; }
    try {
      const r = await fetch('https://ai-gateway.vercel.sh/v1/chat/completions', {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: 'Bearer ' + tok },
        signal: AbortSignal.timeout(50000),
        body: JSON.stringify({ model: 'perplexity/sonar', max_tokens: 450, messages: [{ role: 'user', content: question }] }),
      });
      if (r.status === 402 || r.status === 401) { fs.writeFileSync('out/STOP_GATEWAY', 'audit ' + key + ' ' + r.status); console.error('STOP: gateway refused (' + r.status + '); nothing written'); process.exit(2); }
      const j = await r.json();
      const text = (j && j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || '';
      cost += 0.006;
      const yes = /^\W*yes\b/i.test(text);
      const secs = [...new Set(text.match(SEC) || [])].slice(0, 5);
      const urls = [...new Set((text.match(/https?:\/\/[^\s\])>"'<,]+/g) || []).map((u) => u.replace(/[.;:`*]+$/, '')))].slice(0, 4);
      out[n] = { disputed: yes && secs.length > 0, secs, urls, says: text.slice(0, 300) };
      if (text) cache[ck] = { at: Date.now(), v: out[n] };
    } catch (e) {
      out[n] = { error: String(e).slice(0, 80) };
    }
  }
}
await Promise.all(Array.from({ length: 24 }, worker));
fs.writeFileSync('out/' + key + '.audit.json', JSON.stringify(out, null, 1));
fs.writeFileSync(CACHE_F, JSON.stringify(cache));
const d = Object.entries(out).filter(([, v]) => v.disputed);
console.log('audit ' + key + ': checked ' + need.length + ' (cached ' + hits + '), disputed ' + d.length + ', about $' + cost.toFixed(2));
for (const [n, v] of d) console.log('  disputed', n, v.secs.join(', '));
