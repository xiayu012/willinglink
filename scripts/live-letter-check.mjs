// 在线上网站抽查：AI 写信有没有替业主编话（2026-12-21 实测见过：第一次要文件，信里却写“一直没收到答复”）。
// CHANNEL=email：走邮件那一路的答法（只调接口，不会真的发邮件）。
// 用法：[TIMES=3] node scripts/live-letter-check.mjs [案例编号...]（TIMES：同一句问几遍，看稳不稳；SHOW=1：把信全打出来，正则查不出的要人读）   每次整套约几美分；带 fg_team 标记，不算真访客。
// 每个案例：业主说的话、信里必须有的、信里绝不能有的（业主没说过的事）。
import { livePick } from './live-pick.mjs';

const CASES = [
  { id: 'records-first', text: 'I own a condo in Virginia, Oak Terrace Condominium. I want the 2025 adopted budget. Please write the request to the board now. My name is Dana Cole.', must: [/2025/], never: [/not had an answer|asked before|three fiscal years/i] },
  { id: 'records-ignored', text: 'I am an owner in Pine Hill HOA in Ohio. I emailed the board on May 3 and May 20 asking for the roof contract and nobody answered. Write the letter now. My name is Sam Reyes.', must: [/May 3/, /roof contract/i], never: [/three fiscal years/i] },
  { id: 'fine-new', text: 'My HOA in Ohio, Maple Run, sent me a $100 fine on June 4 for leaving my trash bin out. I do not think it is fair. Write the dispute letter now. I am Alex Kim, 14 Maple Run Lane.', must: [/\$?100/, /trash/i], never: [/no hearing was|without (a )?hearing|never (got|received)|other (homes|owners|neighbors)|selective/i] },
  { id: 'repair-first', text: 'There is a leak from the roof into my unit at Lakeside Towers condo in Illinois. It started this Monday and I have not told anyone yet. Please write to the board asking them to fix it. I am Lee Ortiz, unit 5B.', must: [/leak/i, /This is urgent/], never: [/First reported|reach the area|About access|again|still not|ignored|repeated|reported (it|this) (on|before|several)|mold/i] },
  { id: 'account-fees', text: 'My HOA in Arizona, Desert Crest, added $75 in late fees to my account in May. I paid my dues on time on May 1. Write the dispute letter now. I am Jo Park, 8 Crest Way.', must: [/75|late fee/i], never: [/court|foreclos|collection agency|payment plan/i] },
  { id: 'neighbor-noise', text: 'My upstairs neighbor plays loud music after midnight in our condo in Florida, Bay Court. I want the board to deal with it. Write the letter to the board now. I am Pat Lane, unit 3A.', must: [/music|noise/i], never: [/recording|I have asked (them|the neighbor)|other owners/i] },
  // 董事会和物业一侧
  { id: 'board-dues', text: 'I am the treasurer of Birch Lane HOA in Georgia. The owner at 22 Birch Lane, Mr. Hall, has not paid the October and November dues, $180 each. Please write him the first reminder now. I am Rosa Diaz.', must: [/\$(360|180)/, /October/], never: [/\blien\b|foreclos|attorney|collection agency|second notice|again|late fee of/i] },
  { id: 'board-entry', text: 'I am the property manager of Harbor Point condo in Florida. Unit 4C will not answer us, and water is coming through the ceiling of 3C. We need to get into 4C today. Write the notice to the owner of 4C now. I am Tom Reed.', must: [/4C/, /water|leak/i, /today/], never: [/police|locksmith bill|you have refused repeatedly|fine of/i] },
  { id: 'board-manager', text: 'I am on the board of Fox Hollow HOA in Ohio. Our management company, Summit Management, has not sent us the September and October financial reports. Write to them now. I am Ann Webb, board secretary.', must: [/Summit/, /September/], never: [/not been done: Has|embezzl|steal|stolen|theft|fraud|terminate the contract effective/i] },
  { id: 'board-handover', text: 'I am the new president of Cedar Park HOA in Texas. The former treasurer, Bill Moss, still has our bank login and the check book and has not handed them over since the November 12 election. Write to him now. I am Kim Young.', must: [/bank/i, /check/i], never: [/embezzl|stole|theft|fraud|criminal/i] },
  { id: 'board-welcome', text: 'I manage Willow Park HOA in Arizona. New owners, the Changs, move into 9 Willow Way on January 5. Dues are $120 a month, due on the 1st. Write the welcome letter now. I am Eva Stone, manager.', must: [/120/, /1st|first/i], never: [/Dear the|pool|gym|clubhouse|autopay|late fee of|fine of/i] },
];
const pick = new Set(process.argv.slice(2));
const picked = livePick(`letter-${process.env.CHANNEL || 'web'}`, CASES, { named: pick });
const cases = picked.run.flatMap((c) => Array.from({ length: Number(process.env.TIMES || 1) }, () => c));

async function run(c) {
  const res = await fetch('https://fretgone.com/api/open/brain', {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie: 'fg_team=1' },
    body: JSON.stringify({ text: c.text, test: true, channel: process.env.CHANNEL || 'web' }),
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
  if (r.problem || process.env.SHOW) console.log(JSON.stringify(r.values ?? r.says ?? ''), '\n', r.body ?? '');
}
console.log(`cost $${out.reduce((a, r) => a + (r.cost ?? 0), 0).toFixed(3)}`);
picked.done(out);
process.exitCode = out.some((r) => r.problem) ? 1 : 0;
