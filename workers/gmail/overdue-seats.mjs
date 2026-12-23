// 任期早就到了，却多年没选举，或者董事会只肯拿出一部分席位来选（读帖 2026-12-23，r/HOA 12lhcz4，加州弗里蒙特）。
// 章程写明每年选：两个席位任期一年，三个席位任期两年。2015 年以后没选过，五个席位全都到期。业主要求五个一起选，董事会只肯选两个；
// 业主改走罢免，第一次会差五户不够人数；董事会和物业又给每户寄信，说罢免要 120 天、新董事也会再被罢免。
// 这件事什么时候算完：五个到期的席位放进同一次选举，由不参选的人管票，每户拿到选票，票数念出来。
// 所以不跟着“罢免”走：罢免是把任期里的人赶下来，这里的任期早就到了，要的只是章程本来就写着的那次选举，现任照样可以参选。
// 站在董事会一边看：他们怕的是被赶走、怕罢免没完没了。所以信里给一条出路：全部到期席位一起选，就不必再单独罢免。
// 出两份：给董事会的一封（邻居可以联署）；发到每一户的一页，说清这不是罢免，也说明人数不够时等于没选。
// 本州条文和原句在 law-sweeps/overdue-seats.mjs，2026-12-23 逐条读过。逾期可以找法院的，用 court-meeting.mjs 里读过的那一套。
import { addDays, fineToday } from './fine-dispute.mjs';
import { human } from './dates.mjs';
import { NONPROFIT_MEETING } from './court-meeting.mjs';

export const OVERDUE_DAYS = 14;
const t = (/** @type {unknown} */ x) => String(x || '').trim().replace(/[.\s]+$/, '');
const cap = (/** @type {string} */ s) => (s ? s[0].toUpperCase() + s.slice(1) : '');
const QUOTES = /^["“”\s]+|["“”\s]+$/g;

// 董事会不许自己选董事、不许自己定任期：统一共有社区法这一系的州几乎同一句话。
const own = (/** @type {string} */ cite) => `Under ${cite}, the board may not elect its own members, except to fill a vacancy for a limited time, and may not set their terms of office. An election that is not held does not give anyone a new term.`;
// 章程必须写明每年至少几分之几的席位到期。
const yearly = (/** @type {string} */ cite, share = 'one third') => `${cite} requires the bylaws to provide that the terms of at least ${share} of the board end every year, so seats come up for election every year.`;

/** 本州怎么说“任期到了就要选”。hoa / condo 分开；没列的州不写法律。
 *  @type {Record<string, { hoa?: string, condo?: string }>} */
export const SEAT_LAW = {
  Alabama: { condo: own('Ala. Code §35-8A-303(b)') },
  Alaska: { hoa: own('AS 34.08.330(b)'), condo: own('AS 34.08.330(b)') },
  Arizona: { condo: own('A.R.S. §33-1243(B)') },
  California: Object.fromEntries(['hoa', 'condo'].map((k) => [k, 'Under Civil Code §5100(a)(2), the association must hold an election for a board seat when that director’s term ends, and at least once every four years. An election for only some of the expired seats does not meet that rule. Under §5110(a), the election is run by an independent third party chosen as inspector of elections, and under §5115 owners get notice of how to run at least 30 days before nominations close.'])),
  Colorado: { hoa: own('C.R.S. §38-33.3-303(3)(a)'), condo: own('C.R.S. §38-33.3-303(3)(a)') },
  Connecticut: { hoa: own('Conn. Gen. Stat. §47-245(b)'), condo: own('Conn. Gen. Stat. §47-245(b)') },
  Delaware: { hoa: own('25 Del. C. §81-303(b)'), condo: own('25 Del. C. §81-303(b)') },
  Florida: { condo: 'Under Fla. Stat. §718.112(2)(d), the terms of all board members of a residential condominium end at the annual meeting, unless the bylaws allow longer or staggered terms or there are no candidates.' },
  Guam: { condo: yearly('21 GCA §45120') },
  Hawaii: { condo: own('HRS §514B-106(b)') },
  Idaho: { condo: yearly('Idaho Code §55-1507') },
  Illinois: { condo: 'Under 765 ILCS 605/18(a), the terms of at least one third of the board end every year, and nobody may be elected to the board for a term of more than 2 years.', hoa: 'Under the Common Interest Community Association Act (765 ILCS 160), nobody may be elected to the board for a term of more than 4 years.' },
  Indiana: { condo: yearly('IC §32-25-8-2') },
  Kansas: { hoa: own('K.S.A. §58-4609(c)'), condo: own('K.S.A. §58-4609(c)') },
  Louisiana: { hoa: own('the Louisiana planned community law (La. R.S. 9:1141.1 and following)') },
  Maine: { condo: own('33 M.R.S. §1603-103(b)') },
  Minnesota: Object.fromEntries(['hoa', 'condo'].map((k) => [k, 'Under Minn. Stat. §515B.3-108(a), the association must meet at least once a year, and at each annual meeting there must be an election for the directors whose terms have expired.'])),
  Missouri: { condo: own('RSMo §448.3-103') },
  Montana: { condo: yearly('Mont. Code §70-23-308') },
  Nebraska: { condo: own('Neb. Rev. Stat. §76-861(b)') },
  Nevada: Object.fromEntries(['hoa', 'condo'].map((k) => [k, 'Under NRS 116.31034, a board member’s term may not be longer than 3 years, unless the declarant appointed that member, and under NRS 116.3103 the board may not set its own terms of office.'])),
  'New Hampshire': { condo: own('RSA 356-B:40') },
  'New Jersey': Object.fromEntries(['hoa', 'condo'].map((k) => [k, 'Under N.J.S.A. 45:22A-45.2, a board member’s term may not be longer than 4 years. If an association has not held an election as its documents require in two or more years, it must hold one within 90 days after any board member receives a petition signed by at least 25 percent of the members in good standing (or as many as the documents require for a quorum, if that is more).'])),
  'New Mexico': { condo: own('NMSA §47-7C-3(B)') },
  'New York': { condo: yearly('Real Property Law §339-v') },
  'North Carolina': { hoa: own('N.C.G.S. §47F-3-103(b)'), condo: own('N.C.G.S. §47C-3-103(b)') },
  Ohio: { condo: `Unless the declaration says otherwise, ${yearly('Ohio R.C. §5311.08', 'one fifth')}`, hoa: 'Ohio R.C. §5312.02 requires the declaration and bylaws to provide that the terms of at least one fifth of the directors end every year, so seats come up for election every year.' },
  Pennsylvania: { hoa: own('68 Pa.C.S. §5303(b)'), condo: own('68 Pa.C.S. §3303(b)') },
  'Rhode Island': { condo: 'R.I. Gen. Laws §34-36.1-3.08 says the general election of board members is to take place at the annual meeting.' },
  Tennessee: { condo: own('Tenn. Code §66-27-403(b)') },
  Texas: { hoa: 'Under Tex. Prop. Code §209.00593(a), whatever the association’s documents say, a board member whose term has expired must be elected by the owners.' },
  Vermont: { hoa: own('27A V.S.A. §3-103(b)'), condo: own('27A V.S.A. §3-103(b)') },
  Washington: { hoa: own('RCW 64.38.025(2)'), condo: own('RCW 64.34.308(2)') },
  'West Virginia': { hoa: own('W. Va. Code §36B-3-103(b)'), condo: own('W. Va. Code §36B-3-103(b)') },
  Wisconsin: { condo: yearly('Wis. Stat. §703.10(2)') },
};
/** 这个州和小区种类的一段。只有一类有、用户没说是哪一类时，写明管哪一类。 */
export function seatLaw(/** @type {string} */ state, kind = '') {
  const law = SEAT_LAW[state];
  if (!law) return '';
  if (kind === 'hoa' || kind === 'condo') return law[kind] || '';
  if (law.hoa && law.hoa === law.condo) return law.hoa;
  return [law.hoa && `If this is a homeowners' association: ${law.hoa}`, law.condo && `If this is a condominium: ${law.condo}`].filter(Boolean).join('\n\n');
}

// 对方不办时谁能接着推。有些州那条不是管“多年没开年会”的（关岛、麻州、弗吉尼亚），不拿来写。
const NOT_OVERDUE = ['Guam', 'Massachusetts', 'Virginia', 'Texas'];
export function seatBackstop(/** @type {string} */ state, kind = '') {
  if (state === 'California') return 'If our association is a nonprofit mutual benefit corporation, Corporations Code §7510(c) lets any one member ask the superior court to order the meeting or the ballot when it is more than 60 days past its set date or, if no date was set, 15 months after the last regular meeting. The votes cast at a court-ordered election are the quorum, whatever the bylaws say (§7510(d)).';
  if (state === 'New Jersey') return 'If this is not settled, owners can sign that petition, and the 90 days start the day a board member receives it.';
  if (state === 'Texas') return kind === 'condo' ? '' : 'If the board does not call the annual meeting within 30 days after an owner demands it by certified mail, three or more owners may form an election committee and call a meeting to elect the board (Tex. Prop. Code §209.014).';
  if (state === 'Nevada') return 'If our association is a nonprofit corporation and has gone 18 months without an election, members holding 10 percent of the votes can ask the district court to order one (NRS 82.306).';
  const m = NOT_OVERDUE.includes(state) ? null : /** @type {any} */ (NONPROFIT_MEETING)[state]?.mechanism;
  return m ? `If our association is a nonprofit corporation, state law lets a court order the meeting (${/** @type {any} */ (NONPROFIT_MEETING)[state].cite}). When: ${m.trigger} ${m.consequence}` : '';
}

/** @param {string} last */
const lastLine = (last) => { const y = t(last).replace(/^(in|since|on) /i, ''); return y && y.length <= 40 && /\d/.test(y) ? y : ''; };
const facts = (/** @type {any} */ p) => ({ last: lastLine(p.last), expired: t(p.expired), offered: t(p.offered), said: t(p.said), words: String(p.rule || '').trim().replace(QUOTES, ''), day: /\d/.test(p.when || '') && t(p.when).length <= 40 ? t(p.when).replace(/^on /i, '') : '' });

/** 信和邻居联署用同一套。 */
export function overdueAsks({ state = '' } = {}) {
  return [
    'Put every seat whose term has run out into one election, and send all owners the date.',
    'Send all owners a list of the seats: who holds each one, when owners last elected that person, and when the term ended.',
    'Tell all owners how to run and by when. The directors serving now may run like anyone else.',
    `Have the election run and the votes counted by ${state === 'California' ? 'an independent inspector of elections' : 'someone who is not a director, a candidate or the manager'}, and read out the count for each candidate.`,
    'Say which seats are for the shorter and the longer terms our bylaws set, so that the terms are spread out again afterwards.',
    state === 'California'
      ? 'Tell owners how many homes must take part. If our documents require a quorum and it is not reached, say in the first notice that a second meeting will follow at least 20 days later, where 20 percent of the members is enough (Civil Code §5115), unless our documents set a lower number.'
      : 'Tell owners how many homes must take part, and give the date of a second meeting now in case too few do.',
  ];
}

export function overdueLetter({ item = '', state = '', kind = '', hoaName = '', name = '', home = '', today = fineToday(), ...p }) {
  const f = facts(p);
  const law = seatLaw(state, kind);
  const next = seatBackstop(state, kind);
  return [
    `To the Board of Directors and the manager${hoaName ? `, ${hoaName}` : ''}`,
    '',
    `I am asking for the election our bylaws already require, for every board seat whose term has run out.${f.last ? ` The last election of directors was in ${f.last}.` : ''}`.replace(/was in (?=[A-Z][a-z]+ \d{1,2}\b(?!\d))/, 'was on '),
    ...(f.words ? ['', `Our bylaws say: “${f.words}”`] : []),
    ...(f.expired ? ['', `The seats: ${f.expired}.`] : []),
    ...(f.offered ? ['', `What has been offered: ${f.offered}. The other expired seats need the owners' vote just as much.`] : []),
    '',
    'A director whose term has ended may stay on until owners elect someone. That keeps the association running; it is not a new term.',
    ...(law ? ['', law] : []),
    '',
    `Please, by ${human(addDays(today, OVERDUE_DAYS))}:`,
    ...[...overdueAsks({ state }), ...(t(item) ? [`Answer in writing: ${t(item)}.`] : [])].map((a, i) => `${i + 1}. ${a}`),
    '',
    'If you believe a seat is not up for election, please name the seat and the provision you rely on.',
    '',
    `This is not a request to remove anyone. If owners are glad of the work the present directors do, they can elect them again.${f.day ? ` If you confirm in writing that every expired seat will be in one election, I see no need for the separate vote on removing directors on ${f.day}.` : ''}`,
    ...(next ? ['', `I would like to settle this with you and not in court. ${next}`] : []),
    '',
    'Please reply to this email.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}

/** 发到每一户的一页。董事会已经给每户寄过信，所以这一页必须也到每一户。 */
export function overdueHomesPage({ hoaName = '', name = '', home = '', state = '', ...p }) {
  const f = facts(p);
  return [
    `To every home${hoaName ? ` in ${t(hoaName)}` : ''}`,
    '',
    `Our bylaws give each board seat a term, and owners vote when it ends.${f.last ? ` The last election was in ${f.last}.` : ''} Some terms ran out and owners have not been asked to vote.`.replace(/was in (?=[A-Z][a-z]+ \d{1,2}\b(?!\d))/, 'was on '),
    ...(f.expired ? ['', `The seats: ${f.expired}.`] : []),
    '',
    'I have asked the board for one election for every seat whose term has run out. The directors serving now can run again. You decide who sits on the board.',
    ...(f.said ? ['', `You may have been told: ${f.said}.`] : []),
    '',
    `${/\b(recall|remov)/i.test(f.said) ? 'That is about a recall. A' : 'A'} recall removes a director before the term ends. This is different: it is the regular election our bylaws already call for.`,
    '',
    'What you can do:',
    ...[
      'Email the board one line: “Please hold one election for every seat whose term has run out.”',
      'Think about running, or ask a neighbor you trust to run.',
      'When a ballot comes, send it back, whoever you support. If too few homes vote, there may be no result, and we all wait again.',
      ...(f.day ? [`A vote on removing directors is set for ${f.day}. Please take part, for or against. If you cannot come, ask the board today whether a signed proxy is accepted, and on what form.`] : []),
      ...(state === 'California' ? ['Vote privately. The ballot is secret, and an independent inspector counts it.'] : []),
    ].map((x, i) => `${i + 1}. ${x}`),
    '',
    'Questions, or willing to help? Please talk to me.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}
