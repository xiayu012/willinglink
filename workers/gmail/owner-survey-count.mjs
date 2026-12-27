// 征求意见里不碰网络、数据库和密钥的部分（2026-12-23）：每户费用怎么写、按户计票、结果怎么说。发起页在浏览器里也用，所以不能引 violation-link.mjs。
export const t = (x) => String(x ?? '').trim();
export const end = (x) => (/[.!?]$/.test(t(x)) ? t(x) : `${t(x)}.`);
export const usd = (n) => `$${Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: Math.round(Number(n) * 100) % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;

/** 费用怎么给：每户一次、每户每年、每户每月，或者只知道总价，由我们按户平分。 */
export const PER = { once: 'per home, once', year: 'per home, each year', month: 'per home, each month', total: 'in total, split equally across all homes' };
export const NONE = 'None of these';

/** 同一只手的另外两种答法（2026-12-27，jimmy：至少七个页面骨子里是同一件事）：签名、写一段话。选一个的还是原来那种。
 *  也可以不问每一户，只问点名的几个人（named）；签名的可以设够几户（enough）。都记在 owner_dues 那一行的 data 里，不加表。 */
export const HOW = { sign: { yes: 'I sign this', no: 'I do not sign' }, write: { yes: 'Answered', no: 'I would rather not answer' }, read: { yes: 'Opened', no: 'Not opened' } };
/** read：只通知、不用回（2026-12-27）。记的“回答”只是这一户打开过自己那页。 */
export const OPEN_NOTE = 'Someone who only read the email is not counted.';
/** @param {{ asker?: any, dues?: any } | null | undefined} s @returns {{ how: 'sign' | 'write' | 'read' | '', named: boolean, enough: number }} */
export const kindOf = (s) => ({ how: (!s?.dues && s?.asker?.how in HOW && s?.asker?.how) || '', named: Boolean(!s?.dues && s?.asker?.named), enough: (!s?.dues && Number(s?.asker?.enough)) || 0 });
/** 写一段话里的一种：给法院或机关用的证人陈述，值是州名（statement-rules.mjs）。只在本人页面上写：要他自己的全名和“这是我亲眼所见”。 */
export const statementOf = (s) => (kindOf(s).how === 'write' && s?.asker?.statement) || '';

/** 发起页上给人看的几步，网站 AI 读的也是这一份（defs/ask-owners.ts）。改了董事页上能做的事（actions.ts 的 act），这里一起改：
 *  2026-12-23 真邮件里 AI 说“发出后不能改截止日”，其实可以延，就是因为它读不到。 */
export const STEPS = [
  { title: 'Check it, then send it', text: 'The board or any owner can ask. If an owner asks, the letters carry that owner’s name, not the board’s. An owner without a list of the other owners starts with their own home and gets one link to pass on, and neighbors add their homes to it. From a records request that was answered, or was not, our email to that owner has a link that opens this page already filled in. We email you one link. If records came back, that owner opens each file on the page and checks which ones every home can open; nothing is shared until then, and it can be changed later. Each choice can have a picture, and you decide whether a home picks one or every choice it would accept. Until you send the survey to the owners, you can change the question, the choices and the last day. After it goes out, the question and the choices stay as they are.' },
  { title: 'While it is open', text: 'Each home answers by replying to the email with a number, or on its own page, and can change its answer until the last day. When an owner is the one asking, a home can write what has happened there and keep its name off it until 3 homes have written, and once 3 have, the owner who asked can put those accounts into one joint letter to the board, without names or units. On your page you can give owners more time, with a new last day up to 60 days away. You can also correct the email of an owner who has not answered, enter an answer someone gave you in person, close the survey early, or withdraw it.' },
  { title: 'When it closes', text: 'Every director gets the count and the comments. Print it for the meeting, and send the totals to all owners with one button. An owner who asked gets the same, and can add directors by email so the board has the result too. A closed survey cannot be opened again.' },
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

/** answers 每户最多一条；不在名单上的户不算。many：一户可以选多个（also 是第一个以外的），每个选项仍然一户最多算一次。 */
export function countHomes(options, homes, answers, many = false, kind = { how: '', named: false, enough: 0 }) {
  const known = new Set(homes.map((h) => h.home));
  const real = answers.filter((a) => known.has(a.home) && a.choice >= 0 && a.choice <= options.length);
  const count = (n) => real.filter((a) => a.choice === n || (many && n > 0 && (a.also ?? []).includes(n))).length;
  const rows = [...options.map((o, i) => ({ n: i + 1, text: o.does ? `${usd(o.cost)} a month. ${t(o.text)}` : t(o.text), count: count(i + 1) })), { n: 0, text: kind.how ? HOW[kind.how].no : NONE, count: count(0) }];
  return { rows, answered: real.length, homes: homes.length, missing: homes.length - real.length, many, ...kind };
}

const homesWord = (n, named = false) => (named ? `${n} ${n === 1 ? 'person' : 'people'}` : `${n} ${n === 1 ? 'home' : 'homes'}`);
const yesOf = (c) => c.rows.find((r) => r.n === 1)?.count ?? 0;
/** 签名的够数了没有。没设够几户的，不算够。 */
export const isEnough = (c) => c.how === 'sign' && c.enough > 0 && yesOf(c) >= c.enough;
function gatheredLine(c) {
  const yes = yesOf(c), short = c.enough - yes;
  if (c.how === 'read') return `${yes} of ${homesWord(c.homes, c.named)} opened the page.`;
  if (c.how === 'write') return `${yes} of ${homesWord(c.homes, c.named)} answered.`;
  return `${homesWord(yes, c.named)} signed, out of ${c.homes} asked.${c.enough ? ` ${c.enough} ${c.enough === 1 ? 'was' : 'were'} needed, so ${short > 0 ? `${short} more ${short === 1 ? 'is' : 'are'} missing` : 'that is enough'}.` : ''}`;
}
/** 一句话结果。没过半就说没过半，不把“最多”说成“多数”；没回的户不算任何一边。 */
export function resultLine(c) {
  if (c.how) return gatheredLine(c);
  if (!c.answered) return c.named ? `Nobody answered, out of ${c.homes}.` : `No home answered, out of ${c.homes}.`;
  if (c.many) return acceptLine(c);
  const best = Math.max(...c.rows.map((r) => r.count));
  const top = c.rows.filter((r) => r.count === best);
  const of = `of the ${homesWord(c.answered, c.named)} that answered`;
  if (top.length > 1) return `It is a tie, with ${homesWord(best, c.named)} each: ${top.map((r) => `“${r.text}”`).join(' and ')}.`;
  if (c.answered === 1) return c.named ? `Only one person answered, and chose “${top[0].text}”.` : `Only one home answered, and it chose “${top[0].text}”.`;
  return `${best * 2 > c.answered ? 'Most' : best * 2 === c.answered ? 'Half' : 'The largest group, but less than half,'} chose “${top[0].text}”: ${best} ${of}.`;
}
/** 可以选多个时问的是“哪几个能接受”，说有多少户接受，不说“多数选了”。 */
function acceptLine(c) {
  const rows = c.rows.filter((r) => r.n > 0);
  const best = Math.max(...rows.map((r) => r.count));
  if (!best) return `None of the choices was accepted by any of the ${homesWord(c.answered)} that answered.`;
  const top = rows.filter((r) => r.count === best).map((r) => `“${r.text}”`);
  return `${top.join(' and ')} ${top.length > 1 ? 'are each' : 'is'} accepted by ${best} of the ${homesWord(c.answered)} that answered${top.length > 1 || rows.length === 1 ? '' : ', more than any other choice'}.`;
}
export const MANY_NOTE = 'A home could pick every choice it would accept, so the numbers can add up to more than the homes that answered.';
/** 贴进信里、打印件里的结果几行。 */
export const resultLines = (c) => c.how === 'read' ? [gatheredLine(c), OPEN_NOTE] : c.how ? [gatheredLine(c), ...(c.how === 'sign' ? [`Signed: ${yesOf(c)}`] : []), `${c.how === 'sign' ? 'Said no' : 'Would rather not answer'}: ${c.answered - yesOf(c)}`, `No answer yet: ${c.missing}`] : [...c.rows.map((r) => `${r.text.replace(/\.$/, '')}: ${c.many && r.n > 0 ? `${homesWord(r.count)} would accept it` : r.count}`),  `Did not answer: ${c.missing}`, '', `${c.answered} of ${homesWord(c.homes, c.named)} answered.`, ...(c.many ? [MANY_NOTE] : [])];

// ---- 每月会费那一种（2026-12-23）：各户选一个金额，规矩见 owner-survey.mjs 开头第 7 条 ----
export const DUES_QUESTION = 'What should each home pay in monthly dues?';
export const DUES_STEPS = [
  { title: 'Offer two or three amounts', text: 'For each monthly amount, say what it pays for and what it leaves undone. Any owner or director can start. We email you one link, and nothing goes to the other homes until you send it.' },
  { title: 'Every home chooses', text: 'Each home picks an amount on its own page. We remind the ones who have not answered. For a home without an email, print a note with its own link and leave it at the door.' },
  { title: 'We find the amount most homes stand behind', text: 'It is the highest amount that more than half of the homes that picked one chose, or went above. Everyone who answered counts, so a few loud voices do not decide it.' },
  { title: 'The board makes it the rule', text: 'A director opens the page and starts the step your state requires: a meeting where owners can reject the amount, an owner vote, or a board vote at an open meeting. We write the notice, count the votes and tell every home the result.' },
  { title: 'Then it applies to everyone', text: 'Once adopted, the amount applies to every home, and unpaid dues are handled the usual way. If owners later want more done, ask again and set a new amount.' },
];

/** 选项文字：交多少在费用那一行，这里只写修什么、不修什么。 */
export const tierText = (o) => [`Pays for ${t(o.does).replace(/[.\s]+$/, '')}.`, t(o.leaves) ? `Leaves undone: ${t(o.leaves).replace(/[.\s]+$/, '')}.` : ''].filter(Boolean).join(' ');
/** 大家撑得起的那一档：选了某一档的户里，过半数选了它或更高的，取最高的一档。这样不会因为票分散在三档就定不下来，也不会让最想多交或最想少交的一头说了算。
 *  过半数选了“都不选”就没有结果。@returns {{ n: number, cost: number, atLeast: number, picked: number, top: boolean } | null} */
export function duesPick(options, count) {
  const none = count.rows.find((r) => r.n === 0)?.count ?? 0;
  const picked = count.answered - none;
  if (!picked || none * 2 >= count.answered) return null;
  const tiers = options.map((o, i) => ({ n: i + 1, cost: Number(o.cost) || 0 })).sort((a, b) => b.cost - a.cost);
  let atLeast = 0;
  for (const x of tiers) {
    atLeast += count.rows.find((r) => r.n === x.n)?.count ?? 0;
    if (atLeast * 2 > picked) return { ...x, atLeast, picked, top: x.n === tiers[0].n };
  }
  return null;
}
export const pickLine = (p) => (p ? `${usd(p.cost)} a month has the most support: ${p.atLeast} of the ${homesWord(p.picked)} that picked an amount chose it${p.top ? '' : ' or a higher one'}.` : 'No amount has enough support yet. Ask again with other amounts.');
/** 各户份额不同时，这一户在某一档实际交多少；weights 没有就是人人一样。 */
export function homeDues(cost, weights, home) {
  const all = weights ? Object.values(weights) : [];
  if (!all.length || !weights[home]) return cost;
  return Math.round(((cost * all.length * weights[home]) / all.reduce((a, b) => a + b, 0)) * 100) / 100;
}
export const tierCost = (cost, weights, home) => (weights?.[home] ? `${usd(homeDues(cost, weights, home))} a month for your home (${usd(cost)} on average)` : `${usd(cost)} a month`);
export const DUES_NOT_YET = 'This count does not change what anyone owes. Dues change only when the board completes the step that state law and the governing documents require, and every home is told first.';

export const NOT_A_VOTE = 'This is a survey, not a vote. It does not change the governing documents, what anyone owes, or who is responsible for what.';
