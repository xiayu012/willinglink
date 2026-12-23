/* 买房时协会给的文件里没有这条规矩，搬进来才拿出别的文件要他照办（2026-12-23，r/fuckHOA wrjehy，佛州：2021 年买房，协会审批时只给了一份 2000 年的文件；
 * 垃圾桶放哪、能不能挂旗都不在里面。查县里登记也只有那一份；吵了半年，业主网站上忽然多出 2015、2019 年的几份）。
 * 宠物那种早就有一封（pet-bought.mjs），别的规矩原来只会问“这条规则怎么通过的”，没说“我是照你们给的文件买的”，也没有人去问过户公司。
 * 对方未必是骗：前一任物业可能就是给漏了。所以不说欺诈、不要赔偿；请它逐条指出出自哪份文件、登记号是多少，当年到底给了什么。
 * 什么时候算完：真登记过的，每一户都拿到同一整套，从写明的那天起一样执行；没登记过、说不出来的，书面撤回。
 * 章程的修改登记了才生效，引的是 amendment-recorded.mjs 里查过的那一条；董事会自己定的规则归 rules-recorded.mjs。两样分开问，不混成一条。 */
import { amendmentLawLine } from './amendment-recorded.mjs';
import { human } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';
import { ruleFiling } from './rules-recorded.mjs';

const DAYS = 14;
const t = (/** @type {unknown} */ x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.;,\s]+$/, '');
const sentence = (/** @type {unknown} */ x) => { const s = t(x); return s ? `${s[0].toUpperCase()}${s.slice(1)}${/[!?]$/.test(s) ? '' : '.'}` : ''; };
const sign = (/** @type {string[]} */ ...who) => (who.filter(Boolean).length ? ['', ...who.filter(Boolean)] : []);

/** 他说的是：买房时给的文件里没有这条规矩。宠物的归 pet-bought。 */
export function notInMyPapers(/** @type {unknown} */ said) {
  const s = String(said ?? '');
  return /\b(bought|purchased|buying|purchase|closed on|closing|new owner|at the time of (the )?sale)\b/i.test(s)
    && s.split(/(?<=[.!?])\s+|\n+/).some((x) => /\b(cc\s?&?\s?rs?|covenants?|declarations?|documents?|docs|paperwork|papers|bylaws|disclosures?|packet)\b/i.test(x)
      && /\b(not|n['’]t|never|no) (?:\w+ ){0,3}(contain\w*|in|included?|mention\w*|listed|part of|given|provided|disclosed|told|up to date|anything)\b|\b(wrong|incomplete|outdated|out of date|old|missing)\b/i.test(x)
      && /\b(rules?|restrictions?|given|gave|provided|received|got|sent|contain\w*|mention\w*)\b/i.test(x))
    && /\b(rules?|restrictions?)\b/i.test(s) && /\b(enforc\w*|violations?|fin(e|es|ed|ing)|trying to|telling (me|us)|now say\w*)\b/i.test(s);
}

export function boughtPapersLetter({ rule = '', boughtWhen = '', documents = '', found = '', state = '', condo = false, hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = human(addDays(today, DAYS));
  const law = amendmentLawLine(state, condo);
  const filing = ruleFiling(state, condo);
  return [
    hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager', '',
    `I bought my home here${t(boughtWhen) ? ` (${t(boughtWhen)})` : ''} after reading the community documents I was given for the purchase. ${sentence(documents)}`.trim(),
    '', `The association now asks me to follow rules that were not in those documents: ${t(rule) || 'the ones in its recent notices'}.`,
    ...(sentence(found) ? [sentence(found)] : []),
    ...(law ? ['', law] : []),
    ...(filing ? ['', filing.law] : []),
    '', `Please send me, by ${due}:`,
    ...[
      'For each of these rules, the document and the section it comes from.',
      'For each document that adds to or changes the declaration or the bylaws, its recording number and date and a copy as recorded. If it was never recorded, please say so.',
      `For each rule the board made itself, its text, the date and meeting at which it was adopted, and the provision that lets the board make it.${filing ? ` Please also tell me ${filing.ask('it')}.` : ''}`,
      'What the association or its manager sent for my purchase, to whom and on what date, and whether these documents were included.',
      'When and how the other owners were given them.',
    ].map((x, i) => `${i + 1}. ${x}`),
    '', 'An earlier manager may simply have sent an incomplete set. If so, other owners are likely missing the same pages. I ask the board to put this on the agenda of its next meeting and to:',
    '- send every owner one complete set, with the recording numbers;',
    '- name a date from which the rules that hold up will apply to every home in the same way, and leave out anything before that date;',
    '- withdraw in writing any rule it cannot trace to a document in force.',
    '', 'Until I have your answer, please do not fine me or take other action over these rules.',
    '', 'Please reply to this email.',
    ...sign(name, home),
  ].join('\n');
}

/** 给过户（产权）公司：买房那天登记簿上有什么，它查过。收信人在小区外面，不提我们。 */
export function closingFileLetter({ rule = '', boughtWhen = '', found = '', name = '', home = '' }) {
  return [
    'Hello,', '',
    `You handled the closing on my home${home ? ` at ${t(home)}` : ''}${t(boughtWhen) ? ` (${t(boughtWhen)})` : ''}. The homeowners association now asks me to follow rules that were not in the documents I was given${t(rule) ? `: ${t(rule)}` : ''}.${sentence(found) ? ` ${sentence(found)}` : ''}`,
    '', 'Please send me:',
    '1. The list of recorded documents your title search found for my lot, with recording numbers and dates, including any amendment to the declaration. If it found no amendment, please say so.',
    '2. The association documents you received for this sale, who sent them, and the date.',
    '3. If a recorded amendment was missed, how to open a claim under my owner\'s title policy. Please keep this email as my notice.',
    '', 'I am trying to find out what was on record on the day I bought. Please reply to this email.',
    ...sign(name),
  ].join('\n');
}

/** 邻居一起签：漏发的多半不止一户。 */
export const boughtPapersJointItems = [
  'Send every owner one complete set of the governing documents and rules, with the recording number and date of each recorded document',
  'Name the date from which each newly found rule applies, the same for every home, and send no fine for anything before it',
  'Withdraw in writing any rule that cannot be traced to a document in force',
];
