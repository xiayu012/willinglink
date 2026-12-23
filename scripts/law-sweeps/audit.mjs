// 自动对账（2026-12-21 老板：流程要自己找自己的漏洞）。对某主题里“没摘到句子”的每个辖区，用独立的一条路（联网搜索模型）反问：这州到底有没有这条法？
// 回答 YES 并给出条号的，记为“存疑”，写进 out/<主题>.audit.json；make_sweeps.py 见到存疑就不许记“没有”。用法：node audit.mjs <主题>
// 花钱走 paid.mjs → scripts/paid-batch.mjs：先过考题（topics.json 的 exam：读过原文、确有和确无的辖区），问过的永远用旧答案，要重问用 REDO=州名 点名。
import fs from 'node:fs';
import { auditQuestion } from './question.mjs';
import { batch, examOf } from './paid.mjs';

const T = JSON.parse(fs.readFileSync('topics.json', 'utf8'));
const key = process.argv[2];
const t = T[key];
if (!t || !t.ask) { console.error('no ask for topic'); process.exit(1); }
const R = JSON.parse(fs.readFileSync('out/' + key + '.json', 'utf8'));
let hasRe = null; try { hasRe = new RegExp(t.has, 'i'); } catch {}
// 凡是最后不会记成“有”的辖区都对账（包括摘到了别的句子但不是本主题的）
// STATES（逗号分隔）只对这几个辖区对账：试跑用。
const only = process.env.STATES ? new Set(process.env.STATES.split(',')) : null;
const MIS = t.misfire || {}; // 人读过、确认摘错的辖区也要对账
const need = R.filter((r) => !only || only.has(r.name)).filter((r) => MIS[r.name] || !(r.kept || []).some((k) => (hasRe ? hasRe.test(k.sentence) : true))).map((r) => r.name);
const SEC = /§+\s?[0-9][0-9A-Za-z.:()-]*|\b[0-9]{1,3}[A-Z]?[-:.][0-9][0-9A-Za-z.:()-]{2,}/g;
const isYes = (text) => /^\W*yes\b/i.test(text);
const body = (name) => ({ model: 'perplexity/sonar', max_tokens: 450, messages: [{ role: 'user', content: auditQuestion(name, t.ask, t.look) }] });
const ex = examOf(t);
const exam = [
  ...Object.keys(ex.yes).map((n) => ({ item: n, want: 'YES', ok: isYes })),
  ...ex.no.map((n) => ({ item: n, want: 'NO', ok: (s) => !isYes(s) })),
];
const res = await batch({ name: 'law-audit-' + key, items: need, id: (n) => n, body, exam });

const out = {};
for (const n of need) {
  const text = res.answers[n];
  if (text == null) { out[n] = { error: 'no answer' }; continue; }
  const secs = [...new Set(text.split('\n\nSOURCES:\n')[0].match(SEC) || [])].slice(0, 5);
  const urls = [...new Set((text.match(/https?:\/\/[^\s\])>"'<,]+/g) || []).map((u) => u.replace(/[.;:`*]+$/, '')))].slice(0, 4);
  out[n] = { disputed: isYes(text) && secs.length > 0, secs, urls, says: text.slice(0, 300) };
}
// 只跑了部分辖区时并进原有结果，不覆盖别的辖区。
const prev = only && fs.existsSync('out/' + key + '.audit.json') ? JSON.parse(fs.readFileSync('out/' + key + '.audit.json', 'utf8')) : {};
fs.writeFileSync('out/' + key + '.audit.json', JSON.stringify({ ...prev, ...out }, null, 1));
const d = Object.entries(out).filter(([, v]) => v.disputed);
console.log('audit ' + key + ': checked ' + need.length + ' (reused ' + res.reused + ', asked ' + res.asked + ', $' + res.usd.toFixed(3) + '), disputed ' + d.length);
for (const [n, v] of d) console.log('  disputed', n, v.secs.join(', '));
