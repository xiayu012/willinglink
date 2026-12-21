// 对老记录（law-sweeps.mjs 里 12/19 手工做的那批）的“没有”做同样的独立对账。用法：node audit_legacy.mjs   输出 out/legacy.audit.json
import fs from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';
const { SWEEPS } = await import(pathToFileURL(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../workers/gmail/law-sweeps.mjs')).href);
const tok = (process.env.AI_GATEWAY_API_KEY || '').trim();
const SEC = /§+\s?[0-9][0-9A-Za-z.:()-]*|\b[0-9]{1,3}[A-Z]?[-:.][0-9][0-9A-Za-z.:()-]{2,}/g;
const jobs = [];
for (const s of SWEEPS) for (const [j, v] of Object.entries(s.where)) if (v.none) jobs.push({ topic: s.topic, j });
const out = {}; let i = 0;
async function w() {
  while (i < jobs.length) {
    const { topic, j } = jobs[i++]; const nm = j === 'U.S. Virgin Islands' ? 'Virgin Islands (U.S.)' : j;
    const q = 'Does ' + nm + ' have a statute on this subject: "' + topic + '"? It may be in the condominium act, the HOA or planned community act, or the nonprofit corporation act. First word of your answer must be YES or NO. If YES give the exact section number(s) and the URL of a page with the full text (prefer official legislature sites, not justia). If you are not sure, answer NO.';
    try {
      const r = await fetch('https://ai-gateway.vercel.sh/v1/chat/completions', { signal: AbortSignal.timeout(60000), method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + tok }, body: JSON.stringify({ model: 'perplexity/sonar', max_tokens: 450, messages: [{ role: 'user', content: q }] }) });
      if (r.status === 402 || r.status === 401) { console.error('STOP gateway ' + r.status); process.exit(2); }
      const t = (await r.json())?.choices?.[0]?.message?.content || '';
      const secs = [...new Set(t.match(SEC) || [])].slice(0, 5);
      const urls = [...new Set((t.match(/https?:\/\/[^\s\])>"'<,]+/g) || []).map((u) => u.replace(/[.;:`*]+$/, '')))].slice(0, 4);
      (out[topic] ||= {})[j] = { disputed: /^\W*yes\b/i.test(t) && secs.length > 0, secs, urls };
    } catch (e) { (out[topic] ||= {})[j] = { error: String(e).slice(0, 60) }; }
  }
}
await Promise.all(Array.from({ length: 24 }, w));
fs.writeFileSync('out/legacy.audit.json', JSON.stringify(out, null, 1));
for (const [t, m] of Object.entries(out)) { const d = Object.values(m).filter((x) => x.disputed).length; console.log(t.slice(0, 30).padEnd(32), 'none', Object.keys(m).length, 'disputed', d); }
