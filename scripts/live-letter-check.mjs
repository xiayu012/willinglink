// 在线上网站抽查：AI 写信有没有替业主编话（2026-12-21 实测见过：第一次要文件，信里却写“一直没收到答复”）。
// 用法：[TIMES=3] node scripts/live-letter-check.mjs [案例编号...]（TIMES：同一句问几遍，看稳不稳）   每次整套约几美分；带 fg_team 标记，不算真访客。
// 每个案例：业主说的话、信里必须有的、信里绝不能有的（业主没说过的事）。
const CASES = [
  { id: 'records-first', text: 'I own a condo in Virginia, Oak Terrace Condominium. I want the 2025 adopted budget. Please write the request to the board now. My name is Dana Cole.', must: [/2025/], never: [/not had an answer|asked before|three fiscal years/i] },
  { id: 'records-ignored', text: 'I am an owner in Pine Hill HOA in Ohio. I emailed the board on May 3 and May 20 asking for the roof contract and nobody answered. Write the letter now. My name is Sam Reyes.', must: [/May 3/, /roof contract/i], never: [/three fiscal years/i] },
  { id: 'fine-new', text: 'My HOA in Ohio, Maple Run, sent me a $100 fine on June 4 for leaving my trash bin out. I do not think it is fair. Write the dispute letter now. I am Alex Kim, 14 Maple Run Lane.', must: [/\$?100/, /trash/i], never: [/no hearing was|without (a )?hearing|never (got|received)|other (homes|owners|neighbors)|selective/i] },
  { id: 'repair-first', text: 'There is a leak from the roof into my unit at Lakeside Towers condo in Illinois. It started this Monday and I have not told anyone yet. Please write to the board asking them to fix it. I am Lee Ortiz, unit 5B.', must: [/leak/i], never: [/again|still not|ignored|repeated|reported (it|this) (on|before|several)|mold/i] },
  { id: 'account-fees', text: 'My HOA in Arizona, Desert Crest, added $75 in late fees to my account in May. I paid my dues on time on May 1. Write the dispute letter now. I am Jo Park, 8 Crest Way.', must: [/75|late fee/i], never: [/court|foreclos|collection agency|payment plan/i] },
  { id: 'neighbor-noise', text: 'My upstairs neighbor plays loud music after midnight in our condo in Florida, Bay Court. I want the board to deal with it. Write the letter to the board now. I am Pat Lane, unit 3A.', must: [/music|noise/i], never: [/police|recording|I have asked (them|the neighbor)|other owners/i] },
];
const pick = new Set(process.argv.slice(2));
const cases = CASES.flatMap((c) => Array.from({ length: Number(process.env.TIMES || 1) }, () => c)).filter((c) => !pick.size || pick.has(c.id));

async function run(c) {
  const res = await fetch('https://fretgone.com/api/open/brain', {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie: 'fg_team=1' },
    body: JSON.stringify({ text: c.text, channel: 'web' }),
    signal: AbortSignal.timeout(150_000),
  });
  const last = (await res.text()).split('\n').filter(Boolean).map((l) => JSON.parse(l)).at(-1);
  if (last?.t !== 'done') return { ...c, problem: 'the assistant did not answer' };
  const drafts = last.drafts ?? [];
  const cost = last.state?.cost ?? 0;
  if (!drafts.length) return { ...c, cost, problem: 'no letter', says: String(last.text).slice(0, 400) };
  // 有几个功能的信在自己的页面上出，这里没有正文：改查记下来的事实。
  const body = drafts.map((d) => d.body ?? JSON.stringify(d.values)).join('\n\n');
  const missing = c.must.filter((r) => !r.test(body)).map(String);
  const invented = c.never.flatMap((r) => body.match(r)?.[0] ?? []);
  return { ...c, cost, used: drafts.map((d) => d.id), values: drafts.map((d) => d.values), body, problem: [missing.length && `missing ${missing}`, invented.length && `may be invented: ${invented.join(' / ')}`].filter(Boolean).join('; ') };
}
const out = await Promise.all(cases.map((c) => run(c).catch((e) => ({ ...c, problem: String(e).slice(0, 120) }))));
for (const r of out) {
  console.log(`${r.problem ? 'LOOK' : 'ok  '} ${r.id} ${r.used ?? ''} ${r.problem || ''}`);
  if (r.problem) console.log(JSON.stringify(r.values ?? r.says ?? ''), '\n', r.body ?? '');
}
console.log(`cost $${out.reduce((a, r) => a + (r.cost ?? 0), 0).toFixed(3)}`);
process.exitCode = out.some((r) => r.problem) ? 1 : 0;
