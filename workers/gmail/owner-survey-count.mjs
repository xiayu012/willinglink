// 征求意见里不碰网络、数据库和密钥的部分（2026-12-23）：每户费用怎么写、按户计票、结果怎么说。发起页在浏览器里也用，所以不能引 violation-link.mjs。
export const t = (x) => String(x ?? '').trim();
export const end = (x) => (/[.!?]$/.test(t(x)) ? t(x) : `${t(x)}.`);
export const usd = (n) => `$${Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: Math.round(Number(n) * 100) % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;

/** 费用怎么给：每户一次、每户每年、每户每月，或者只知道总价，由我们按户平分。 */
export const PER = { once: 'per home, once', year: 'per home, each year', month: 'per home, each month', total: 'in total, split equally across all homes' };
export const NONE = 'None of these';

/** 发起页上给人看的几步，网站 AI 读的也是这一份（defs/ask-owners.ts）。改了董事页上能做的事（actions.ts 的 act），这里一起改：
 *  2026-12-23 真邮件里 AI 说“发出后不能改截止日”，其实可以延，就是因为它读不到。 */
export const STEPS = [
  { title: 'Check it, then send it', text: 'We email you one link. Until you send the survey to the owners, you can change the question, the choices and the last day. After it goes out, the question and the choices stay as they are.' },
  { title: 'While it is open', text: 'Each home answers on its own page and can change its answer until the last day. On your page you can give owners more time, with a new last day up to 60 days away. You can also correct the email of an owner who has not answered, enter an answer someone gave you in person, close the survey early, or withdraw it.' },
  { title: 'When it closes', text: 'Every director gets the count and the comments. Print it for the meeting, and send the totals to all owners with one button. A closed survey cannot be opened again.' },
];
/** 董事现在在自己页面上能做什么，写进给他的短信里。 @param {string} stage */
export const boardCan = (stage) => ({
  draft: 'On your page you can change the question, the choices and the last day, and then send the survey to the owners.',
  open: 'On your page you can give owners more time, correct an email, enter an answer someone gave you in person, close the survey early or withdraw it.',
  closed: 'The survey is closed. On your page you can print the result and send the totals to all owners.',
}[stage] ?? '');

/** @param {{ cost?: number | null, per?: string }} o @param {number} homes */
export function costText(o, homes) {
  if (o.cost === null || o.cost === undefined) return '';
  if (!o.cost) return 'No extra cost';
  if (o.per !== 'total') return `${usd(o.cost)} ${PER[o.per] ?? PER.once}`;
  if (!homes) return `${usd(o.cost)} ${PER.total}`;
  return `About ${usd(Math.ceil(o.cost / homes))} per home, once (${usd(o.cost)} split equally across ${homes} homes)`;
}

/** 按户归拢：一户几位业主算一户，保持名单里的先后。 */
export function homesOf(people) {
  const out = new Map();
  for (const p of people) {
    if (p.role !== 'owner') continue;
    const h = out.get(p.home) ?? { home: p.home, unit: p.unit, people: [] };
    h.people.push(p);
    out.set(p.home, h);
  }
  return [...out.values()];
}

/** answers 每户最多一条；不在名单上的户不算。 */
export function countHomes(options, homes, answers) {
  const known = new Set(homes.map((h) => h.home));
  const real = answers.filter((a) => known.has(a.home) && a.choice >= 0 && a.choice <= options.length);
  const count = (n) => real.filter((a) => a.choice === n).length;
  const rows = [...options.map((o, i) => ({ n: i + 1, text: t(o.text), count: count(i + 1) })), { n: 0, text: NONE, count: count(0) }];
  return { rows, answered: real.length, homes: homes.length, missing: homes.length - real.length };
}

const homesWord = (n) => `${n} ${n === 1 ? 'home' : 'homes'}`;
/** 一句话结果。没过半就说没过半，不把“最多”说成“多数”；没回的户不算任何一边。 */
export function resultLine(c) {
  if (!c.answered) return `No home answered, out of ${c.homes}.`;
  const best = Math.max(...c.rows.map((r) => r.count));
  const top = c.rows.filter((r) => r.count === best);
  const of = `of the ${homesWord(c.answered)} that answered`;
  if (top.length > 1) return `It is a tie, with ${homesWord(best)} each: ${top.map((r) => `“${r.text}”`).join(' and ')}.`;
  if (c.answered === 1) return `Only one home answered, and it chose “${top[0].text}”.`;
  return `${best * 2 > c.answered ? 'Most' : best * 2 === c.answered ? 'Half' : 'The largest group, but less than half,'} chose “${top[0].text}”: ${best} ${of}.`;
}
/** 贴进信里、打印件里的结果几行。 */
export const resultLines = (c) => [...c.rows.map((r) => `${r.text}: ${r.count}`), `Did not answer: ${c.missing}`, '', `${c.answered} of ${homesWord(c.homes)} answered.`];

export const NOT_A_VOTE = 'This is a survey, not a vote. It does not change the governing documents, what anyone owes, or who is responsible for what.';
