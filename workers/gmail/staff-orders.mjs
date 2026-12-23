// “个别董事自己给员工或承包商下命令”（2026-12-23，r/HOA 12e4mxo：弗吉尼亚一个带高尔夫球场的小区，没有物业公司，
// 只有一位经理和一位球场主管；几位董事不开会就辞退两名员工、取消比赛、改着装和带狗的规矩，命令互相打架）。
// 事情算完的样子：每一件已经下的命令，董事会投票认下或撤回；谁给员工下命令写成一份决议，表决通过，发给员工、各委员会和业主。
// 原来只有 board-conduct 里一种“我们是物业公司”的写法，只请董事会“确认谁能指挥”，没有给它一份能直接表决的东西；
// 协会自己雇人的（经理、员工）和业主都用不了。所以单独成一个功能，物业公司那种也搬过来。
// 对董事会公平：董事会本来就管员工，它投过票的就照做；信里不说谁违法，不说辞退错了，只请它说清哪些是董事会的决定。
// 员工不写“我会联合业主”之类的话，他的饭碗在对方手里；信只说自己会请对方把命令写下来、交给经理。
// 法条：只引“董事会会议要对业主公开 / 不得在会外做决定”，全美 56 个辖区的记录在 law-sweeps/board-written-consent.mjs；
// 这里只放 2026-12-23 又读过原文句子的几州，原句抄在每条后面。伊利诺伊、新罕布什尔、弗吉尼亚公寓那几条这次没读到原句，不引。
import { human } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';

export const ORDERS_DAYS = 14;
export const WRITERS = {
  owner: 'I own a home here',
  manager: 'I manage the community and work for the association',
  staff: 'I work for the association in another job',
  company: 'We are the management company',
  director: 'I am on the board',
};

const openTo = (/** @type {string} */ law) => `Under ${law}, board meetings are open to the owners. A decision made outside a meeting leaves them nothing to attend.`;
/** @type {Record<string, { hoa?: string, condo?: string }>} */
export const MEETING_LAW = {
  // 33-1804：“Any quorum of the board of directors that meets informally to discuss association business, including workshops, shall comply with the open meeting and notice provisions of this section”
  Arizona: { hoa: openTo('A.R.S. 33-1804') },
  // 4910(a)：“The board shall not take action on any item of business outside of a board meeting”
  California: { hoa: 'Under Civil Code 4910, the board may not take action on any item of business outside of a board meeting.', condo: 'Under Civil Code 4910, the board may not take action on any item of business outside of a board meeting.' },
  // 720.303：“Meetings of the board must be open to all members”；718.112：“Meetings of the board of administration at which a quorum of the members is present are open to all unit owners”
  Florida: { hoa: openTo('Fla. Stat. 720.303(2)'), condo: openTo('Fla. Stat. 718.112(2)(c)') },
  // 45:22A-46：“all meetings of the executive board, except conference or working sessions at which no binding votes are to be taken, shall be open to attendance by all association members”；46:8B-13 对公寓同样写法
  'New Jersey': { hoa: openTo('N.J.S.A. 45:22A-46'), condo: openTo('N.J.S.A. 46:8B-13') },
  // 94.644 / 100.420：“all meetings of the board of directors are open to unit owners' attendance”
  Oregon: { hoa: openTo('ORS 94.644'), condo: openTo('ORS 100.420') },
  // 55.1-1816：“All meetings of the board of directors ... where the business of the association is discussed or transacted shall be open to all members of record”
  Virginia: { hoa: openTo('Va. Code 55.1-1816') },
};

const t = (/** @type {unknown} */ x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.;,\s]+$/, '');
const sentence = (/** @type {unknown} */ x) => { const s = t(x); return s ? (/[!?]$/.test(s) ? s : `${s}.`) : ''; };
const up = (/** @type {string} */ s) => s.charAt(0).toUpperCase() + s.slice(1);
const items = (/** @type {unknown} */ x) => String(x ?? '').split(/\n+/).map((l) => t(l.replace(/^\s*(?:\d+[.)]|[-*•])\s*/, ''))).filter(Boolean).slice(0, 12);
const numbered = (/** @type {string[]} */ xs) => xs.map((x, i) => `${i + 1}. ${sentence(x)}`);

/** @typedef {{ writer?: string, who?: string, orders?: string, clash?: string, lead?: string, liaison?: string, limit?: string, meeting?: string, state?: string, condo?: boolean, hoaName?: string, name?: string, home?: string, today?: string }} OrdersFacts */

/** 日常由谁带员工：填了用填的；写信的是经理或物业公司就是他们自己。 */
const leadOf = (/** @type {OrdersFacts} */ a) => t(a.lead) || (a.writer === 'company' ? 'the management company' : 'the manager');

const OPEN = {
  owner: 'I own a home here.',
  manager: 'I manage the community and work for the association.',
  staff: 'I work for the association.',
  company: 'We manage the association.',
  director: 'I am writing as a member of the board.',
};

export function staffOrdersLetter(/** @type {OrdersFacts} */ a) {
  const writer = a.writer && a.writer in OPEN ? /** @type {keyof typeof OPEN} */ (a.writer) : 'owner';
  const works = ['manager', 'staff', 'company'].includes(writer);
  const we = writer === 'company';
  const [I, my] = we ? ['We', 'our'] : ['I', 'my'];
  const due = human(addDays(a.today || fineToday(), ORDERS_DAYS));
  const who = t(a.who) || 'Individual directors';
  const list = items(a.orders);
  const law = MEETING_LAW[t(a.state)]?.[a.condo ? 'condo' : 'hoa'] || '';
  const inMeeting = t(a.meeting) ? `at the board meeting (${t(a.meeting)})` : 'at the next board meeting';
  const own = ['manager', 'company'].includes(writer) && !t(a.lead);
  const lead = leadOf(a);
  return [
    t(a.hoaName) ? `To the Board of Directors, ${t(a.hoaName)}` : 'To the Board of Directors',
    '',
    `${OPEN[writer]} ${up(who)} ${/^(?:individual|some|several|two|three|a few|certain|both)\b|directors$|members$|\band\b/i.test(who) ? 'have' : 'has'} been giving orders about ${we ? 'our' : 'the association\'s'} staff and contractors that, as far as ${I === 'I' ? 'I' : 'we'} know, the board did not vote on.`,
    ...(sentence(a.clash) ? [`What it causes: ${sentence(a.clash)}`] : []),
    'The board runs the association, and staff should carry out what it decides. They need to know which orders come from the board.',
    ...(list.length ? ['', list.length > 1 ? 'The orders:' : 'The order:', ...numbered(list)] : []),
    ...(law ? ['', law] : []),
    '',
    'Please:',
    `1. By ${due}, tell ${we ? 'us' : 'me'} ${list.length ? `for ${list.length > 1 ? 'each order above' : 'the order above'}` : 'which of these orders'} ${list.length ? 'whether the board voted on it, and when' : 'the board voted on, and when'}.`,
    `2. Put any order that had no vote on the agenda ${inMeeting}, and vote to keep it or undo it.`,
    '3. At the same meeting, vote on the attached resolution. It says who gives instructions to staff. Change any line the board wants different.',
    `4. Until that vote, send instructions for staff in writing to ${own ? (we ? 'us' : 'me') : lead}.`,
    '',
    // 真实的后果：以后有人追究，要拿得出是谁决定的。不说已经违法。
    'If someone later disputes a dismissal, a cancelled event or a bill, the association will be asked who decided it. The minutes should have the answer.',
    ...(works
      ? [`${I} will carry out what the board decides. If an order comes from one director before then, ${I === 'I' ? 'I' : 'we'} will ask for it in writing${own ? ' and bring it to the whole board if it spends money, ends someone\'s job or cancels something' : ` and pass it to ${lead}`}.`]
      : [`${I} will raise this ${inMeeting} and ask that ${my} request and the board's answer go into the minutes.`]),
    '',
    'Please reply to this email.',
    ...([t(a.name), t(a.home)].filter(Boolean).length ? ['', ...[t(a.name), t(a.home)].filter(Boolean)] : []),
  ].join('\n');
}

/** 能直接拿去表决的决议。空格留给董事会填；最后一条把结果送到员工、委员会和业主手里。 */
export function staffResolution(/** @type {OrdersFacts} */ a) {
  const lead = leadOf(a);
  const limit = t(a.limit).replace(/^\$\s*/, '');
  const liaison = t(a.liaison) || 'The president';
  return [
    `Resolution: who gives instructions to staff${t(a.hoaName) ? `\n${t(a.hoaName)}` : ''}`,
    '',
    'The board resolves:',
    '',
    '1. The board decides by vote. No director or officer gives orders to staff or contractors alone, except as written here.',
    `2. ${up(lead)} directs staff and contractors day to day. Directors bring requests to ${lead}, not to staff.`,
    `3. ${up(liaison)} passes the board's decisions to ${lead} between meetings.`,
    `4. These need a vote of the board: hiring or dismissing ${lead}, spending more than $${limit || '________'} outside the budget, and changing the work rules for all staff.`,
    `5. ${up(lead)} hires and dismisses other staff, within the budget.`,
    '6. Before an event run by a committee is cancelled, the chair of that committee is told and heard.',
    '7. In an emergency that threatens people or property, any director may act to stop the danger and tells the whole board the same day.',
    `8. A complaint about a staff member goes to ${lead}. A complaint about ${lead} goes to the whole board.`,
    '9. The secretary sends this resolution to all staff, contractors, committee chairs and owners within 7 days.',
    '',
    'Where the bylaws or a contract say something different, they control.',
    '',
    'Votes: ____ yes   ____ no      Date: ______________',
    '',
    'Secretary: _________________________________',
  ].join('\n');
}
