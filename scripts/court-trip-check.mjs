#!/usr/bin/env node
// “去法院那一趟”的考题：2026-12-22 人工抽查过的 20 个县，看当场查出来的走法对不对（两次调模型都走 paid-batch）。
// 用法：AI_GATEWAY_API_KEY=… node scripts/court-trip-check.mjs [--dir 缓存目录]
import { officialUrls, readBody, readPages, routeOf, searchBody, secondBody, tripSheet, verify } from '../workers/gmail/court-trip.mjs';
import { paidBatch } from './paid-batch.mjs';

// want：人工查到的走法；拿不准的写两种都算对。
export const PLACES = [
  ['Illinois', 'Cook County', ['online']], ['Washington', 'King County', ['online']], ['Minnesota', 'Hennepin County', ['online']], ['Kansas', 'Johnson County', ['online']],
  ['Nevada', 'Las Vegas', ['online']], ['Michigan', 'Wayne County', ['online']], ['Utah', 'Salt Lake County', ['online']], ['Wisconsin', 'Dane County', ['online']], ['Maine', 'Cumberland County', ['online']],
  ['Georgia', 'Fulton County', ['window']], ['Virginia', 'Fairfax County', ['window']], ['Massachusetts', 'Middlesex County', ['window']], ['Arizona', 'Maricopa County', ['window']], ['Colorado', 'Denver', ['window']],
  ['Ohio', 'Franklin County', ['window']], ['Florida', 'Miami-Dade County', ['window', 'online']], ['Texas', 'Harris County', ['first']], ['North Carolina', 'Wake County', ['window']], ['Oregon', 'Multnomah County', ['window']], ['Maryland', 'Montgomery County', ['window', 'online']],
].map(([state, place, want]) => ({ state, place, want }));
const id = (x) => `${x.place}, ${x.state}`;
const token = process.env.AI_GATEWAY_API_KEY?.trim();
const dir = process.argv.includes('--dir') ? process.argv[process.argv.indexOf('--dir') + 1] : '.paid-batch';
const at = (p) => PLACES.find((x) => x.place === p);
const has = (re) => (t) => officialUrls(t).some((u) => re.test(u));
const found = await paidBatch({ name: 'court-trip-search', items: PLACES, id, body: (x) => searchBody(x.state, x.place), token, dir, exam: [
  { item: at('King County'), want: 'kingcounty', ok: has(/kingcounty\.gov/) }, { item: at('Fairfax County'), want: 'fairfax', ok: has(/fairfaxcounty\.gov|vacourts|state\.va/) }, { item: at('Fulton County'), want: 'fulton', ok: has(/fulton/) },
] });
const second = await paidBatch({ name: 'court-trip-second', items: PLACES, id, body: (x) => secondBody(x.state, x.place), token, dir, exam: [
  { item: at('King County'), want: 'kingcounty', ok: has(/kingcounty\.gov|courts\.wa\.gov/) }, { item: at('Fairfax County'), want: 'fairfax', ok: has(/fairfaxcounty\.gov|vacourts|state\.va/) }, { item: at('Fulton County'), want: 'fulton', ok: has(/fulton|georgia/) },
] });
await Promise.all(PLACES.map(async (x) => { x.pages = await readPages(officialUrls(`${found.answers[id(x)] || ""}\n${second.answers[id(x)] || ""}`)); x.pages.push({ url: "", text: (found.answers[id(x)] || "").replace(/https?:\S+/g, " ").slice(0, 4000) }); }));
// 查不实、叫人先打电话（ask）不算错；说反了才算错。
const route = (x) => (t) => [...x.want, 'ask'].includes(routeOf(verify(t, x.pages)));
const ready = PLACES.filter((x) => x.pages.length);
const read = await paidBatch({ name: 'court-trip-read', items: ready, id, body: (x) => readBody(x.state, x.place, x.pages), token, dir, exam: ['King County', 'Fairfax County', 'Fulton County'].map((p) => ({ item: at(p), want: at(p).want[0], ok: route(at(p)) })) });
let right = 0;
for (const x of PLACES) {
  const items = x.pages.length ? verify(read.answers[id(x)] || '', x.pages) : {};
  const s = tripSheet({ state: x.state, place: x.place, items, checked: '' });
  const verdict = x.want.includes(s.route) ? 'ok' : s.route === 'ask' ? 'unsure' : 'WRONG';
  if (verdict === 'ok') right++;
  console.log(`\n${verdict}${s.unsure ? " (unconfirmed)" : ""} ${id(x)}: ${s.route} (want ${x.want}) pages ${x.pages.length}`);
  for (const [k, v] of Object.entries(items)) console.log(`  ${k}: ${v.value}  <${v.url.slice(0, 80)}>`);
}
console.log(`\n${right}/${PLACES.length} right`);
