/* 有人一再向县里、市里投诉他家，每月收一张通知，可他并没有违规（2026-12-23，r/HOA x84y4t：协会六七年前就由约 75% 的业主解散了，
 * 几位旧会员以个人名义每月向县里投诉他的车和拖车，另有十来户也收到；还有人开车慢慢经过、在街上拍照）。
 * 原来网站写出来的是一封“致董事会”的违规回应，请一个已经不存在的协会不要罚款。发通知的是县里，能结案的也只有县里。
 * 两边各有道理：谁都可以向县里投诉，县里收到就得看一眼；站在街上拍照通常也不犯法。所以不要求县里不理投诉，也不逼问是谁。
 *   只要求每张通知都有一个书面结果；同一件事看过没问题的，下次先对照旧结果、先去看一眼再寄信。
 * 另一件不能瞒着的事：协会解散了，登记在地上的限制未必跟着没了，别的业主有时能自己拿它去起诉。要分开查清，步骤里照实说。
 * 什么时候算完：县里的档案写明他家没有违规、旧案都结了，再有人投诉同一件事时对照结案；登记的限制是已经撤销，还是由邻居签字撤销。
 * 不引法条：县市的执法规则在各地条例里，没有逐地查；少数州对匿名投诉另有规定，也还没有查遍 56 个辖区，不写。 */
import { human } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';

const DAYS = 14;
const t = (/** @type {unknown} */ x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.;,\s]+$/, '');
const GOV = String.raw`(?:the )?(?:county|city|town|township|village|municipality|code enforcement|zoning (?:office|department|board)|building department)`;

/** 他说的是：有人向县市投诉他家。他自己去投诉别人的不算。 */
export function reportedToCounty(/** @type {unknown} */ said) {
  const s = String(said ?? '').replace(/\u2019/g, "'");
  const theyDid = new RegExp(String.raw`\b(?:(?:people|members?|neighbou?rs?|someone|somebody|they|he|she|who|(?:the |our |my )?(?:hoa|board|president|association))\b[^.!?\n]{0,60}?\b(?:report(?:s|ed|ing)?|call(?:s|ed|ing)?|contact(?:s|ed|ing)?|complain(?:s|ed|ing)?|fil(?:es|ed|ing) (?:\w+ ){0,3}complaints?)\b(?! (?:me|us)\b) ?(?:me |us |on me |on us |my \w+ |our \w+ )?(?:to |with |on )?${GOV})\b`, 'i');
  const onMe = /\b(?:reported (?:me|us) to|complain\w* (?:to [^.!?\n]{0,30} )?about (?:me|us|my|our)|notices? of (?:the )?complaints?|complaints? (?:about|against|on) (?:me|us|my|our)|(?:me|my|our|us)\b[^.!?\n]{0,80}\b(?:get|got|gets|getting|receive[ds]?|receiving)\b[^.!?\n]{0,40}\b(?:notices?|letters?|citations?)|(?:called|call|calling|reported|report|reporting) (?:the )?(?:county|city|town|township|code enforcement) on (?:me|us|my|our)|(?:county|city|code enforcement)\b[^.!?\n]{0,60}\b(?:came|comes|coming|visited|inspected|sent|sends|keeps?)\b[^.!?\n]{0,40}\b(?:me|us|my|our|out)\b)/i;
  return theyDid.test(s) && onMe.test(s) || /\b(?:called|calls|calling|reported|reports|reporting|sicced|sending|sends?) (?:me to )?(?:the )?(?:county|city|town|township|code enforcement)(?: (?:code )?(?:enforcement|inspectors?))? on (?:me|us|my|our)\b/i.test(s) || new RegExp(String.raw`\breport(?:s|ed|ing)? (?:me|us) to ${GOV}\b`, 'i').test(s);
}
/** 协会已经不在了。 */
export const hoaGone = (/** @type {unknown} */ said) => /\b(?:hoa|association)\b[^.!?\n]{0,120}\b(?:dissol\w+|disband\w+|defunct|no longer exists?|got rid of it|voted out)\b|\b(?:dissol\w+|disband\w+|defunct|got rid of|former|old|used to have an?|had an?)\b[^.!?\n]{0,30}\b(?:hoa|association)\b(?=[^\n]{0,200}\b(?:until|ago|dissol|disband|defunct|any ?more|got rid)|[^\n]{0,5}$)/i.test(String(said ?? ''));

/** @typedef {{ office?: string, about?: string, since?: string, often?: string, checked?: boolean, clean?: boolean, latest?: string, reply?: string, others?: string, alsoHomes?: string, exHoa?: boolean, name?: string, home?: string, today?: string }} C */

export function countyLetter({ office = '', about = '', since = '', often = '', checked = false, clean = false, latest = '', reply = '', others = '', name = '', home = '', today = fineToday() } = /** @type {C} */ ({})) {
  const asks = [
    `For each complaint about my property${t(since) ? ` since ${t(since).replace(/^since\s+/i, '')}` : ' in the last 12 months'}: its date, the code section it was checked against, whether someone from your office looked, and the result.`,
    'For each one where no violation was found, a line in writing that says so and that the case is closed.',
    'Whether any case is still open and what it needs from me, with the date.',
    checked ? 'If you need to look again, please call me first. I will meet the inspector and show whatever can be seen from the street or that I agree to show.' : 'One visit by an inspector, at a time we agree on. I will meet the inspector. If something needs to change, tell me then, with the code section and a date to fix it. If not, please write down that the property complied that day.',
    'When a new complaint is about the same thing, please compare it with the last result and look from the street before a notice goes out. If nothing has changed, please add it to the closed case instead of opening a new one.',
  ];
  return [
    `To ${t(office) || 'the code enforcement office'}`,
    '',
    `I own ${t(home) ? `the home at ${t(home)}` : 'a home in your area'}. I ${t(often) ? `get notices of complaints about it ${t(often)}` : 'keep getting notices of complaints about it'}${t(about) ? `. They are about ${t(about).replace(/^about\s+/i, '')}` : ''}.${clean ? ' As far as I know, no violation has been found.' : ''}`,
    ...(t(latest) ? ['', `The latest notice is dated ${t(latest)}. ${t(reply) ? `It asks for an answer by ${t(reply)}. Please take this as my answer, and tell me if you need it in another form.` : 'Please take this as my answer to it, and tell me if you need it in another form.'}`] : []),
    '',
    'Anyone may send you a complaint, and I am not asking who did. I am asking for a clear result in the file, so that the same question does not have to be checked every month.',
    '',
    `Please send me, by ${human(addDays(today, DAYS))}:`,
    ...asks.map((x, i) => `${i + 1}. ${x}`),
    ...(t(others) ? ['', `These homes get the same kind of notices and ask for the same: ${t(others)}.`] : []),
    '',
    'If I need to fill out a form for the records or the visit, please send it to me.',
    ...([t(name), t(home)].some(Boolean) ? ['', ...[t(name), t(home)].filter(Boolean)] : []),
  ].join('\n');
}

/** 给也收到通知的那些户：各家的结果凑在一起，县里才看得出来是同一批投诉。不点名是谁投诉的。 */
export function noticedHomesNote({ office = '', exHoa = false, name = '', home = '' } = /** @type {C} */ ({})) {
  const where = t(office) || 'the county';
  return [
    'Dear neighbor,',
    '',
    `Several homes here keep getting notices of complaints, and mine is one of them. I am asking ${where} for a written result on each one, and to check it against the last result before the next notice goes out.`,
    '',
    'If you get these notices too, please reply with:',
    '1. The dates of your notices, what they were about, and whether anyone came to look.',
    '2. Whether a violation was found. If one was, please fix it or answer it by its own date. My letter does not do that for you.',
    `3. Whether I may add your address to my letter. You can also send ${where} the same letter for your home.`,
    ...(exHoa ? ['4. Whether you have any recorded paper about the end of our old association, or about the rules that were recorded on our lots. Ending an association and ending recorded rules can be two separate steps, and I want to know whether both were done.'] : []),
    '',
    'Please do not confront anyone over this. A clear file will do more than an argument in the street.',
    ...([t(name), t(home)].some(Boolean) ? ['', ...[t(name), t(home)].filter(Boolean)] : []),
  ].join('\n');
}

export const countySteps = (/** @type {{ exHoa?: boolean, reply?: string }} */ { exHoa = false, reply = '' }) => [
  { title: t(reply) ? `Answer the open notice by ${t(reply)}` : 'Check the latest notice for a date', text: 'A notice can have its own deadline to answer, fix or appeal, even if the complaint is wrong. The letter answers it, but follow the instructions on the notice too.' },
  { title: 'Get a written result for every complaint', text: 'Only the county or city can close these cases. The letter asks for the result of each one, one visit with you there, and a look at the old result before a new notice goes out.' },
  { title: 'Bring in the other homes', text: 'Send the second letter to everyone who gets these notices. Add the addresses of those who say yes, then send the letter to the county.' },
  ...(exHoa ? [{ title: 'Check whether the recorded rules ended too', text: 'Dissolving an association does not always end the restrictions recorded on the lots, and another owner may still be able to go to court over them. Ask the county recorder for every document on your lot, and look for one that ends the declaration. If there is none, "No HOA, but old recorded restrictions on your lot" asks the owners who would sign to end it. Do this before you tell anyone the old rules are gone.' }] : []),
  { title: 'No answer after 14 days?', text: '"Get records from a government office" asks for the complaint file under your state\'s public records law and counts the days they have.' },
  { title: 'Cars going by and pictures', text: 'Taking pictures from a public street is usually allowed, so do not argue over it. Write down dates. If someone comes onto your land after you told them not to, or threatens you, call the police.' },
];
