// 整栋楼的外墙漏水（2026-12-23，r/HOA 1kgdzqx：麻州 11 层 72 户公寓，楼龄四十年，外墙四年多一直进水，协会承认是外墙，也有五到八户在漏；
// 换了两家物业、三位经理，问计划和时间都没人答。听说整面墙要两三百万，董事会多半是怕摊派才不吭声）。
// 这种活不可能两周内给出“哪天修好”，照原来那样问，董事会只会接着不答。所以改要它现在就答得出的：
//   先在漏得最重的几处临时封住；谁来看整面墙、哪天来；六十天内给全体业主一份计划，写明先后、报价、钱从哪来、要不要投票；屋里的哪些现在就能修、谁付。
// 承认它是大工程、要全体出钱，董事会才有台阶。只有外墙、而且不止一家的才这样写；一扇窗、一户的渗水照旧问哪天修。
// 上下两户是租客：真正能签字、能投票的是房东，房东可能根本不知道，所以请协会通知受影响各户的业主。
import { addDays } from './fine-dispute.mjs';
import { human } from './dates.mjs';

const SHELL = /\b(fa[cç]ades?|exterior walls?|outside walls?|outer walls?|curtain walls?|cladding|stucco|brickwork|masonry|building envelope|exterior of the building|building['’]s exterior)\b/i;
const WET = /\b(water|rain\w*|leak\w*|storms?|moisture|seep\w*|damp)\b/i;
export const PLAN_DAYS = 60;

/** @param {{ problem?: unknown, where?: unknown, others?: unknown }} a */
export const isShellLeak = ({ problem = '', where = '', others = '' }) => { const x = `${problem ?? ''} ${where ?? ''}`; return Boolean(String(others ?? '').trim()) && SHELL.test(x) && WET.test(x); };

/** 信里的前两条，替掉“哪天修好、谁来修”。 @param {string} due */
export const shellFirst = (due) => [
  `1. By ${due}, have the places where water comes in now sealed or covered for the time being, starting with the homes that are worst off, and tell me the date for mine.`,
  '2. By the same date, tell me which engineer or building envelope consultant is looking at the whole wall, and when. If nobody has been hired, tell me the date of the meeting where the board will decide that.',
];
/** @param {string} today */
export const shellAsks = (today) => [
  (/** @type {number} */ n) => `${n}. By ${human(addDays(today, PLAN_DAYS))}, give all owners one written plan: what has to be done and in what order, the bids, the start date, and how it would be paid for (reserves, an assessment, a loan or insurance), with the date of any owner vote. I know a job like this is large and slow. I am asking for dates, not for all of it at once.`,
  (/** @type {number} */ n) => `${n}. Tell me which repairs inside my home can be done now, which have to wait until the wall keeps water out, and who will pay for them.`,
  (/** @type {number} */ n) => `${n}. Tell the owner of every affected home, including homes that are rented out, what was found. A tenant may not have passed it on.`,
];
export const shellJointItems = () => [
  'Seal or cover the places where water comes in now, starting with the homes that are worst off',
  'Hire an engineer or building envelope consultant to look at the whole wall, and give all owners the report',
  `Give all owners one written plan within ${PLAN_DAYS} days: the order of the work, the bids, the dates and how it would be paid for`,
  'Tell the owner of every affected home, including rented homes, what was found',
];
export const SHELL_STEPS = [
  { title: "Ask for what the board can answer now", text: "Repairing the outside of a building takes months and is paid for by every owner, so asking when it will be finished gets no answer. The letter asks for a temporary seal, the name of the engineer, and one plan with dates and costs for all owners." },
  { title: "Reach the other affected owners", text: "Use the button under the letter so they can sign the same request. If a home is rented, the tenant cannot sign or vote for the owner. Ask the tenant to pass it on, or find the owner in the county property records." },
  { title: "Keep a storm log", text: "For each storm: the date, the wind and rain, where water came in, and photos. It shows that the wall is the cause, and an engineer can use it." },
  { title: "Expect a cost for everyone", text: "A big repair can mean an assessment. Asking for the plan early gives owners time to choose between payments, a loan and doing the work in stages." },
];

/** 他已经请了律师：信先给律师看。 @param {unknown} said */
export const hasLawyer = (said) => /\b(?:my|our) (?:own )?(?:lawyer|attorney)\b|\bhired (?:a|an) (?:\w+ )?(?:lawyer|attorney)\b/i.test(String(said ?? ''));
export const LAWYER_NOTE = 'You already have a lawyer, so let them read this before it goes out. They may want to send it themselves, and it should not say anything that conflicts with what they have written.';
