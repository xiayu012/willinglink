// 只是一位业主的主意，董事会还没决定，做起来却要每一户掏钱；常见的一种是装大门
// （读帖 2026-12-23，r/HOA ucmb7z：十八户连排公寓，和三栋出租公寓共用一条车道；一位业主要装大门、加车库，说每户能涨三万，根据是“自己去搜”。
//  发帖人估计全体至少要花三十万，想拿着事实去开会。同类：1suxnkq 会长逛展会看中了大门；14mimnr 没车位的也要付车库门的钱；1pkzn3b、10g34k2）。
// 站两边想：想装门的人也许有道理，被偷过的人想安心；研究里有门的小区入室盗窃确实少一些，房价也有高一些的，不能替发帖人说“没用”。
// 但那些研究看的是大片独栋小区，说不了十八户合用车道的公寓能涨多少。谁提出来谁拿依据，花钱的是全体，所以由全体看着同一张表决定。
//  - 共用的车道能不能拦，看地契和地役权，别人也有权走；这一条常常第一步就决定了做不做得成，所以排在报价前面。
//  - 消防和救护车进得来，问当地的消防部门和建筑部门，不替它们答。
//  - 真想解决的是失窃，就把便宜的办法（灯、锁、包裹柜、摄像头）放在同一张表里比。
// 不引法条：加一样公用的东西要多少票，看各家的章程，信里要的是那一条。
// 算完：提议的人和董事会把依据、全部花费、权利摆出来，每一户选过，董事会按章程要的票数决定，结果写进记录。
import { human } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';

const DAYS = 14;
const t = (/** @type {unknown} */ x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.;,:\s]+$/, '');
const cap = (/** @type {string} */ x) => (x ? `${x[0].toUpperCase()}${x.slice(1)}${/[!?]$/.test(x) ? '' : '.'}` : '');
const low = (/** @type {string} */ x) => x.replace(/^(At|About|Around|Roughly|Over|More|Between|Maybe|Probably|A|The|Up)\b/, (m) => m.toLowerCase());
const sign = (/** @type {Idea} */ a) => { const x = [a.name, a.home].map(t).filter(Boolean); return x.length ? ['', ...x] : []; };
const num = (/** @type {string[]} */ xs) => xs.map((x, i) => `${i + 1}. ${x}`);

/** @typedef {{ expense?: string, claim?: string, cost?: string, problem?: string, shared?: string, why?: string, needs?: string, instead?: string, homes?: string, hoaName?: string, name?: string, home?: string, today?: string }} Idea */

/** 说的是给小区装大门（不是某一户自己的门，也不是修旧门）。 */
export const isGate = (/** @type {string} */ x) => /\bgated (?:community|entrance|entry|driveway|parking|garage)\b|\b(?:security|entry|entrance|access|driveway|vehicle|pedestrian|garage|automatic|electric|front) gates?\b|\bgates? (?:at|on|across|for|to) (?:the |our |each |every )?(?:entrance|entry|driveway|road|street|community|parking|garage)\b|\b(?:install|add|build|put (?:in|up))\w*\b[^.]{0,30}\bgates?\b|\bbecom\w*\b[^.]{0,20}\bgated\b/i.test(String(x || '')) && !/\b(?:repair|fix|broken|replace)\w*\b[^.]{0,30}\bgates?\b/i.test(String(x || ''));

/** 装门才有的几问；信里接在别的后面。 */
export function gateAsks({ shared = '' } = {}) {
  return [
    `Who has the right to use the driveway or road the gate would close${t(shared) ? ` (it is shared with ${t(shared)})` : ''}. Please get the survey and the recorded easements first. If others have a right of way, the gate may need their agreement, so this should be known before anyone pays for bids or plans.`,
    'What the fire department and the city or county building office require: how emergency crews get in, the permit, and how much room cars need to wait without blocking the street.',
    'Who runs it after it is built: codes and remotes, guests, deliveries and trash trucks, what happens when it breaks or the power is out, and what upkeep, repairs and replacement cost each year.',
  ];
}

/** 写给董事会：先把依据和全部花费摆出来，再让每一户选。 @param {Idea} a */
export function ideaLetter(a) {
  const x = t(a.expense);
  const due = human(addDays(a.today || fineToday(), DAYS));
  const gate = isGate(x);
  const asks = [
    ...(gate ? gateAsks({ shared: a.shared }) : []),
    `The full price for each home: design, permits, construction, a margin for surprises, and what it adds to the dues every year after.${t(a.cost) ? ` My own rough estimate is ${low(t(a.cost))}.` : ''}`,
    t(a.claim)
      ? `The basis for the claim: ${t(a.claim)}. A general article or a web search does not answer that for our homes. Please ask for a short written opinion from an independent appraiser who knows sales near us and has nothing to sell, counting the higher dues as well.`
      : 'What it is expected to do for our homes, and what that is based on. If the reason is a higher sale price, please ask for a short written opinion from an independent appraiser who has nothing to sell, counting the higher dues as well.',
    t(a.problem)
      ? `The problem it should solve (${t(a.problem)}): how often it happened in the last 12 months, and what cheaper steps would do about the same thing, for example better lights, stronger locks, a parcel locker or a camera at the entrance. Please put them side by side with their prices.`
      : 'The problem it should solve, how often it happened in the last 12 months, and what cheaper steps would do about the same thing. Please put them side by side with their prices.',
    'The provision of our documents that covers adding something new to the common property, how many owner votes it needs, and how the cost would be shared.',
    ...(t(a.needs) ? [`What would have to wait if this is paid for: ${t(a.needs)}.`] : []),
  ];
  return [
    `To the Board of Directors${t(a.hoaName) ? `, ${t(a.hoaName)}` : ''}`, '',
    `An owner has proposed this for the community: ${x}. As far as I know the board has not decided anything.`,
    ...(t(a.why) ? ['', `What concerns me: ${cap(t(a.why))}`] : []),
    '', 'The idea may be good or not. Every home would pay for it, so I ask that nobody signs, pays a deposit or orders plans until the owners have these facts. The owner who proposes it is welcome to bring them:',
    ...num(asks),
    ...(t(a.instead) ? ['', `What I would support instead: ${cap(t(a.instead))}`] : []),
    '', `Then please ask every home, not only those who come to a meeting, and record the result. Please tell me by ${due} whether the board wants to look into this at all, who will collect the facts, and at which meeting it will be discussed. If the answer is that nothing is planned, one line is enough.`,
    '', `If work or plans are ordered without that, I will ask the owners to sign a request for a meeting about it.`,
    '', 'Please reply to this email.',
    ...sign(a),
  ].join('\n');
}

/** 给每一户：两边的话都写，不拉票。 @param {Idea} a */
export function ideaNotice(a) {
  const x = t(a.expense);
  if (!x) return null;
  const gate = isGate(x);
  return {
    title: 'To every owner: an idea all of us would pay for',
    recipient: 'All owners\' emails, or print one for each door',
    subject: 'An idea for our community: what do you think?',
    watch: false,
    body: [
      `To every owner${t(a.hoaName) ? ` in ${t(a.hoaName)}` : ''}`, '',
      `An owner has proposed this: ${x}. The board has not decided anything as far as I know. If it goes ahead, all of us would be paying for it.`,
      ...(t(a.claim) ? ['', `What is said for it: ${cap(t(a.claim))} I have asked what that is based on.`] : []),
      ...(t(a.cost) ? ['', `My own rough estimate of the cost is ${low(t(a.cost))}. We need real bids to know.`] : []),
      ...(t(a.why) ? ['', `What concerns me: ${cap(t(a.why))}`] : []),
      '', 'I have asked the board for the full price per home, the yearly cost, the evidence and the cheaper choices, before anything is ordered.',
      '', 'Please write back with three short answers:',
      ...num([
        'Would you want this? What is the most your home would pay for it?',
        t(a.problem) ? `Has this happened to you in the last 12 months: ${t(a.problem)}? When?` : 'What problem should it solve for you, and when did it last happen?',
        gate ? 'Who comes to your home by the driveway: guests, deliveries, carers, children on bikes? What would a gate change for them?' : 'What would you rather spend the money on?',
      ]),
      '', 'Answers for and against are equally welcome. I will share the count with the board, without names.',
      ...sign(a),
    ].join('\n'),
  };
}

/** 他说的是某一位业主想做，不是董事会已经在办：信里不能写成“董事会正在计划”。 */
export const oneOwnersIdea = (/** @type {string} */ said) => {
  const x = String(said || '');
  if (/\b(?:the |our |hoa )?board (?:is |are )?(?:wants?|plans?|planning|voted|decided|approved|announced|signed|going to)\b/i.test(x)) return false;
  return /\b(?:(?:an?|one|this|the|another|some) (?:\w+ )?(?:member|owner|homeowner|neighbou?r|resident|guy|person|man|woman)|he|she|someone)\b[^.!?]{0,120}\b(?:wants?|proposes|proposed|(?:is|keeps) pushing|suggested|suggests)\b[^.!?]{0,30}\b(?:us|our|we|the (?:community|hoa|association|complex|building)|an? (?:gated|security|new)|to (?:install|add|build|put))\b/i.test(x);
};

export function ideaJointItems(/** @type {Idea} */ a) {
  const x = t(a.expense);
  if (!x) return [];
  return [
    `Do not order plans or sign anything for this until every owner has the facts: ${x}`,
    ...(isGate(x) ? ['Check first who has a right to use the driveway or road, and what the fire department and the building office require'] : []),
    'Send every home the full price per home, the yearly cost, the evidence and the cheaper choices side by side',
    'Then ask every home, use the owner vote our documents require, and record the result in the minutes',
  ];
}

// 两篇研究的结论照原样讲，也讲它们说不了什么（2026-12-23 打开页面读过摘要和报道）。
export const GATE_FACTS = [
  { title: 'What the research says about crime', text: 'A national study of US homes (Addington and Rennison, 2013) found fewer burglaries in gated communities. The authors call it a first look with limits in the data, and it covers burglary, not thefts from open cars or parcels. Say so at the meeting: it makes the rest of your facts easier to believe.', href: 'https://www.sciencedaily.com/releases/2013/03/130320115113.htm' },
  { title: 'What it says about prices', text: 'A study of St. Louis house sales, checked against three suburbs in Southern California (LaCour-Little and Malpezzi, 2009), found higher prices on streets with limited access. Those are houses in subdivisions. It does not tell you what a gate adds to a condominium that shares its driveway. A local appraiser can.', href: 'https://ideas.repec.org/a/taf/rjrhxx/v18y2009i1p19-43.html' },
];
export const IDEA_STEPS = [
  { title: 'Ask for the facts before anyone orders plans', text: 'The letter asks for the full price per home, the yearly cost, the evidence and the cheaper choices. The person with the idea is welcome to bring them.' },
  { title: 'Hear from every home', text: 'Send the second letter to all owners. To count the answers with one page per home, use Ask every owner what they prefer.', href: '/#ask-owners-preview' },
  { title: 'Take the count to the meeting', text: 'Bring the letter, the answers and the count. Ask that the decision and the number of votes our documents require go in the minutes.' },
];
