/* 出租了很多年、物业还经手过租约，忽然说几十年前就表决过禁止出租（读帖 2026-12-23，r/fuckHOA tscc6y，伊利诺伊公寓，1992 年的表决）。
 * 原来的出租信写成“你们拒绝了我选的租客”，还要对方的审批标准，又搬出公平住房法，都不是他说的事；也没有回答“规矩不能再表决吗”。
 * 这件事办完的样子：要么协会拿不出登记过的修改，租约照旧；要么拿出来了，全体业主再表决一次，至少让已经在出租的那几户租到卖房为止，
 * 新的修改登记在案，每一户都收到全文。主席和物业都不能替业主说“没有再表决这回事”，但他们也不能自己改：要由业主凑够票数。
 * 所以两份：给董事会的一封；给每一户的一页，愿意和不愿意都请回话，先数清楚有多少家。
 * 对方也有它的道理：禁令可能真的登记过，不想要出租的业主也有份。不说禁令一定无效，也不说多年不管就等于放弃（各州说法不一，没有查）。
 * 法条只用“修改要登记才算数”那一份（amendment-recorded.mjs，56 个辖区已查）。 */
import { amendmentLawLine } from './amendment-recorded.mjs';
import { human } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';

const DAYS = 14;
const t = (/** @type {unknown} */ x) => String(x ?? '').trim().replace(/[.\s]+$/, '');
const sentence = (/** @type {unknown} */ x) => { const s = t(x).replace(/\s+/g, ' '); return s ? `${s[0].toUpperCase()}${s.slice(1)}.` : ''; };
const sign = (/** @type {string[]} */ ...who) => (who.filter(Boolean).length ? ['', ...who.filter(Boolean)] : []);
const sinceText = (/** @type {unknown} */ x) => { const s = t(x).replace(/^(for|since) /i, (m) => m.toLowerCase()); return !s ? '' : /^(for|since) /.test(s) ? ` ${s}` : /^\d{4}$/.test(s) ? ` since ${s}` : ` for ${s}`; };
const banOf = (/** @type {unknown} */ x) => { const y = /\b(?:19|20)\d\d\b/.exec(t(x))?.[0]; return y ? `a vote in ${y}` : 'an old rule'; };

/** 他说的是：已经租了好几年，现在才被告知有一条旧禁令。三样都说到才算。 */
export function longRentedThenBan(/** @type {unknown} */ said) {
  const s = String(said ?? '');
  const years = String.raw`(?:\d+|two|three|four|five|six|seven|eight|nine|ten|twelve|fifteen|twenty|many|several)\+?\s+years`;
  return new RegExp(String.raw`\b(?:rent(?:ed|ing)|leas(?:ed|ing))\b[^.!?\n]{0,80}\b(?:${years}|since (?:19|20)\d\d)\b|\b${years}\b[^.!?\n]{0,60}\b(?:rent(?:ed|ing)|leas(?:ed|ing)|tenants?)\b`, 'i').test(s)
    && /\b(?:prohibit\w*|ban(?:s|ned)?|not allow(?:ed)?|no (?:rentals?|renting|leasing)|violation of (?:the )?rental|against the rules)\b/i.test(s)
    && /\b(?:covenants?|amendment|voted|vote|rules?|bylaws|declaration)\b/i.test(s)
    && /\b(?:rentals?|renting|rent out|leasing|leases?)\b/i.test(s);
}

export function rentalOldBanLetter({ since = '', office = '', ban = '', threat = '', reason = '', state = '', condo = false, hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = human(addDays(today, DAYS));
  const law = amendmentLawLine(state, condo);
  return [
    hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager', '',
    `I have rented out my home${home ? ` at ${t(home)}` : ''}${sinceText(since)}. I am now told that ${banOf(ban)} prohibits rentals.`,
    ...(sentence(office) ? [sentence(office)] : []),
    ...(sentence(threat) ? [`What I was told will happen: ${sentence(threat)}`] : []),
    ...(sentence(reason) ? [`Why it matters to me: ${sentence(reason)}`] : []),
    '', 'I ask the board to confirm in writing that homes rented today may stay rented until the owners have decided this.',
    ...(law ? ['', law] : []),
    '', `Please send me, by ${due}:`,
    '1. The amendment that prohibits rentals, complete and as recorded with the county, with its recording number and date. If it was never recorded, please say so.',
    '2. The full declaration and bylaws with every amendment, and the part that says how they are changed: who may propose a change, how many votes it needs, and how owners can call a meeting.',
    '3. The number of homes rented now, and the date the association first told owners that rentals are prohibited. No names are needed.',
    '4. Any lease, renewal and fee for my home that the association or its manager handled. Please keep these records.',
    '', 'I was told that a new vote is not possible. Owners made this rule by a vote, and the documents say how owners change them. Please put this on the agenda of the next meeting and tell every owner its date, with two choices for the owners:',
    '- Homes rented today may stay rented until they are sold, and the rule applies to everyone else.',
    '- Rentals are allowed, up to a number of homes that the owners choose.',
    '', 'Until the owners have decided, please do not fine me or tell my tenants to leave. If a fine is still planned, give me written notice first and a date when the board will hear me.',
    '', `If I have no answer by ${due}, I will get the recorded documents from the county myself and ask the other owners to call the meeting the way the documents provide.`,
    '', 'Please reply to this email.',
    ...sign(name, home),
  ].join('\n');
}

/** 发到每一户的一页：有权改规矩的是业主，不是主席。愿意和不愿意都请回话。 */
export function rentalVotePage({ ban = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  return [
    `To every owner${hoaName ? ` in ${t(hoaName)}` : ''}`, '',
    `Some of us rent out our homes and have been told that ${banOf(ban)} prohibits it. I have asked the board for the recorded document. Whatever it shows, owners made the rule, and owners can vote to change it if enough of us agree. The president or the manager cannot decide that alone.`,
    '', 'Even if you live here yourself, this matters: it decides whether you could rent your home if you had to move for work, for family or for your health.',
    '', `Please tell me by ${human(addDays(today, 10))} which you would vote for:`,
    '[  ] A. Homes rented today may stay rented until they are sold. No new rentals.',
    '[  ] B. Rentals allowed, up to a number of homes that owners choose.',
    '[  ] C. No rentals at all.',
    '[  ] I would sign to call an owners\' meeting on this.',
    '', 'Name of every owner on the deed: ____________________   Home: __________   Signature: ____________________   Date: __________',
    '', 'This is a count, not the vote itself. I will send every owner the numbers, including the owners who chose C. If enough of us agree, the full wording goes to every home before anyone votes.',
    '', 'If you live out of town, please reply by email or give this to a neighbor you trust.',
    ...sign(name, home),
  ].join('\n');
}

/** 邻居一起签的几件事。每项不超过 300 字、不带冒号。 */
export const rentalOldBanJointItems = () => [
  'Send every owner the complete recorded amendment that prohibits rentals, with its recording number and date, or say that it was never recorded',
  'Tell every owner how the declaration is changed and how many votes that needs, and put the rental rule to a vote of the owners',
  'Let homes that are rented today stay rented, with no fine, until the owners have voted',
];
