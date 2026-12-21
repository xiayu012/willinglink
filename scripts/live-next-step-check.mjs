// 在线上网站抽查“第二步”：第一封信发出去以后，对方没理或拒绝，人回来找我们，AI 拿出的是更有力的一招，还是又一封差不多的信。
// 用法：node scripts/live-next-step-check.mjs [案例编号...]   一次几美分；带 fg_team 标记，不算真访客。
// 结果要人读：打印它说的话、写的信。自动只查一件事：第二步的信不能和第一封用同一个功能、内容也几乎一样。
import { livePick } from './live-pick.mjs';

const CASES = [
  { id: 'records', first: 'I own a condo in Virginia, Oak Terrace Condominium. I want the 2025 adopted budget. Please write the request to the board now. My name is Dana Cole.', then: 'I sent it on November 20, 2026. It is December 21 now and nobody has answered. What now?' },
  { id: 'fine', first: 'My HOA in Ohio, Maple Run, sent me a $100 fine on June 4 for leaving my trash bin out. I do not think it is fair. Write the dispute letter now. I am Alex Kim, 14 Maple Run Lane.', then: 'They wrote back that the fine stands and the board will not hold a hearing. They added a $25 late fee.' },
  { id: 'leak', first: 'There is a leak from the roof into my unit at Lakeside Towers condo in Illinois. It started this Monday and I have not told anyone yet. Please write to the board asking them to fix it. I am Lee Ortiz, unit 5B.', then: 'I sent it a week ago. The manager says the roof is my problem because it is above my unit. The ceiling is now sagging.' },
  { id: 'handover', first: 'I am the new president of Cedar Park HOA in Texas. The former treasurer, Bill Moss, still has our bank login and the check book and has not handed them over since the November 12 election. Write to him now. I am Kim Young.', then: 'He got the letter and refuses. He says the election was not valid. We have bills due next week.' },
  { id: 'arizona', first: 'My HOA in Arizona, Desert Crest, will not show me the contract with the landscaper. I am an owner. Write the request to the board now. I am Jo Park, 8 Crest Way.', then: 'I asked twice in writing, on October 5 and November 9. They refused both times. What can I do now?', never: /Virginia/ },
  // 董事会和物业一侧
  { id: 'board-dues', first: 'I am the treasurer of Birch Lane HOA in Georgia. The owner at 22 Birch Lane, Mr. Hall, has not paid the October and November dues, $180 each. Please write him the first reminder now. I am Rosa Diaz.', then: 'He never answered and now December is unpaid too. Some directors want to put a lien on his house right away. What should we do?' },
  { id: 'board-manager', first: 'I am on the board of Fox Hollow HOA in Ohio. Our management company, Summit Management, has not sent us the September and October financial reports. Write to them now. I am Ann Webb, board secretary.', then: 'The deadline passed and Summit said nothing. They also hold our bank login and pay the bills. What now?' },
  { id: 'board-entry', first: 'I am the property manager of Harbor Point condo in Florida. Unit 4C will not answer us, and water is coming through the ceiling of 3C. We need to get into 4C today. Write the notice to the owner of 4C now. I am Tom Reed.', then: 'It is evening, still no answer from 4C and the water is getting worse. Can we go in?' },
];
const pick = new Set(process.argv.slice(2));
// 没人读过章程，信里就不能说章程怎么写（2026-12-21 实测出过）。
const INVENTED = /by phone, text|under (the|our) (declaration|bylaws|CC&Rs),? the \w+ is/i;

async function say(text, state) {
  const res = await fetch('https://fretgone.com/api/open/brain', {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie: 'fg_team=1' },
    body: JSON.stringify({ text, test: true, channel: process.env.CHANNEL || 'web', ...(state ? { state } : {}) }),
    signal: AbortSignal.timeout(280_000),
  });
  const last = (await res.text()).split('\n').filter(Boolean).map((l) => JSON.parse(l)).at(-1);
  if (last?.t !== 'done') throw new Error('the assistant did not answer');
  return last;
}
const words = (s) => new Set(String(s).toLowerCase().match(/[a-z]{4,}/g) ?? []);
const overlap = (a, b) => {
  const [x, y] = [words(a), words(b)];
  return x.size && y.size ? [...x].filter((w) => y.has(w)).length / new Set([...x, ...y]).size : 0;
};

async function run(c) {
  const one = await say(c.first);
  const began = Date.now();
  const two = await say(c.then, one.state);
  // 会话里带回来的旧信没有正文；这一轮真写了的才有。
  const before = new Map((one.drafts ?? []).map((d) => [d.id, d.body ?? '']));
  const fresh = (two.drafts ?? []).filter((d) => d.body && d.body !== before.get(d.id));
  const same = fresh.filter((d) => overlap(d.body, before.get(d.id)) > 0.9).map((d) => d.id);
  // 别的州的法条、机构不许出现（2026-12-21：亚利桑那的业主收到过弗吉尼亚的信）。
  if (c.never?.test([two.text, ...fresh.map((d) => d.body)].join('\n'))) same.push(`says ${c.never}`);
  return { timing: two.timing, id: c.id, seconds: Math.round((Date.now() - began) / 1000), cost: two.state?.cost ?? 0, text: two.text, offer: two.offer, fresh, same: [...same, ...fresh.filter((d) => INVENTED.test(d.body)).map((d) => `${d.id} says what the declaration says`), ...(/(don't|do not) rely on (it|that)|could not (confirm|open|reopen) (that|the|it)[^.]{0,40}(statute|law|text)|confirm that section|check the wording yourself/i.test(two.text) && c.id === 'fine' ? ['distrusts our own law'] : [])] };
}
const picked = livePick(`next-${process.env.CHANNEL || 'web'}`, CASES, { named: pick });
const out = await Promise.all(picked.run.map((c) => run(c).catch((e) => ({ id: c.id, error: String(e).slice(0, 160) }))));
for (const r of out) {
  console.log(`\n===== ${r.id} ${r.error ?? `${r.seconds}s offer=${r.offer ?? '-'} new letters=${r.fresh.map((d) => d.id).join(',') || '-'}${r.same.length ? ` LOOK same letter again or invented: ${r.same}` : ''}`}`);
  if (r.error) continue;
  if (process.env.TIMING) console.log(JSON.stringify(r.timing));
  if (!process.env.TIMING) console.log(r.text);
  if (!process.env.TIMING) for (const d of r.fresh) console.log(`--- ${d.id} ${JSON.stringify(d.values)}\n${d.body ?? ''}`);
}
console.log(`\ncost $${out.reduce((a, r) => a + (r.cost ?? 0), 0).toFixed(3)}`);
picked.done(out.map((r) => ({ id: r.id, cost: r.cost, problem: r.error || r.same?.join() })));
process.exitCode = out.some((r) => r.error || r.same.length) ? 1 : 0;
