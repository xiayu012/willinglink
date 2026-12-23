#!/usr/bin/env node
// 看“去法院那一趟”每一步拿到了什么：搜到哪些网址、哪些打得开、模型摘了什么、哪些被核对丢掉。只有法院的公开内容，没有个人信息。
// 用法：AI_GATEWAY_API_KEY=… node scripts/court-trip-look.mjs urgent-stop "California:Los Angeles County" "Texas:Harris County"
import { ITEMS, officialUrls, readBody, readPages, searchBody, secondBody, tripSheet, verify } from '../workers/gmail/court-trip.mjs';
import { paidBatch, Stop } from './paid-batch.mjs';

// 考题：这几个县的法院官网是哪个（2026-12-23 人工搜过）。考不过就不问其余的县，只把考题各步打印出来，好找原因。
const HOSTS = { 'California:Los Angeles County': /lacourt\.(ca\.gov|org)/, 'California:Alameda County': /alameda\.courts\.ca\.gov/, 'Washington:King County': /kingcounty\.gov/ };
const [kind, ...rest] = process.argv.slice(2);
const at = (x) => ({ state: x.split(':')[0], place: x.split(':')[1] });
const exams = Object.keys(HOSTS);
const items = [...new Set([...exams, ...rest])].map(at);
const id = (x) => `${x.place}, ${x.state}`;
const token = process.env.AI_GATEWAY_API_KEY?.trim();
const run = async (name, body, ok) => {
  const seen = {};
  try {
    return (await paidBatch({ name: `court-look-${kind}-${name}`, items, id, body, token, exam: exams.map((e) => { const item = items.find((x) => id(x) === id(at(e))); return { item, want: String(HOSTS[e]), ok: (t) => { seen[id(item)] = t; return ok(t, HOSTS[e], item); } }; }) })).answers;
  } catch (e) {
    if (!(e instanceof Stop)) throw e;
    console.log(e.message);
    return seen;
  }
};
const official = (t, host) => officialUrls(t, [], kind).some((u) => host.test(u));
const a = await run('search', (x) => searchBody(x.state, x.place, kind), official);
const b = await run('second', (x) => secondBody(x.state, x.place, kind), official);
for (const x of items) {
  const found = `${a[id(x)] || ''}\n${b[id(x)] || ''}`;
  x.urls = officialUrls(found, [], kind);
  x.raw = [...new Set(found.match(/https?:\/\/[^\s)\]>"']+/g) || [])];
  x.log = [];
  const request = async (...r) => { try { const res = await fetch(...r); x.log.push(`${res.status} ${r[0]}`); return res; } catch (e) { x.log.push(`${e.name} ${r[0]}`); throw e; } };
  x.pages = await readPages(x.urls, request, kind);
  x.pages.push({ url: '', text: (a[id(x)] || '').replace(/https?:\S+/g, ' ').slice(0, 4000) });
}
// 洛杉矶、西雅图至少要有一条带原句、来自法院自己网页的答案；奥克兰的规则里没写这件事，不许编出“必须本人去”。
const c = await run('read', (x) => readBody(x.state, x.place, x.pages, kind), (t, _host, x) => { const v = verify(t, x.pages, kind); return x.place === 'Alameda County' ? !/^yes/i.test(v.person?.value || '') : Object.values(v).some((i) => i.url); });
for (const x of items) {
  const answer = c[id(x)] || '';
  const kept = verify(answer, x.pages, kind);
  console.log(`\n######## ${id(x)}\nin the answers: ${x.raw.join(' | ')}\nofficial: ${x.urls.join(' | ')}\nopened:\n  ${x.log.join('\n  ')}\nused: ${x.pages.map((p) => `${p.url || 'summary'} (${p.text.length})`).join(' | ')}`);
  for (const p of x.pages.slice(0, 3)) console.log(`--- ${p.url || 'summary'}\n${p.text.slice(0, 1500)}`);
  console.log(`model: ${answer.slice(0, 3500)}\nkept: ${Object.keys(kept).join(', ') || 'none'} of ${Object.keys(ITEMS).length}\nroute: ${tripSheet({ ...x, items: kept, checked: '', kind }).route}`);
}
