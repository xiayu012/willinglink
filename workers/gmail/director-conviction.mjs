// 董事（或候选人）有犯罪定罪记录（读帖 2026-12-23，r/HOA 1xn2kmd：新董事当年拿慈善机构的钱去还赌债、坐过牢，被业主查出来，他想告对方“敲诈”；
// 帖子像是编的，可对面那些业主是真的：1dfhtwq、1kw45mj、1f0hj9l、1f0ivac 都在问有案底的人能不能当董事）。
// 什么时候算完：董事会照法律和章程书面答复这个人能不能坐这个位子，保险代理人书面答复保不保这个人，管钱的事有第二个人看着，剩下的由业主在选举里决定。
// 两边都要公道：
//  - 业主：管钱的人偷过钱，这不是闲话。只凭法院公开记录，写给董事会，不群发，不提他坐牢以外的私事；同名同姓认错人时马上收回。
//  - 董事本人：坐过牢不等于再也不能做事，多数州没有法律不许。自己先说、先把手从钱上拿开，比被别人说出来好。
//  - 说出一条真的公开记录，一般不是敲诈；敲诈要有“不给钱就说出去”那样的要求。这一点写在步骤里，不写进信。
// 最要紧的一问是保险：防内部人盗窃的保单，常常不保协会已经知道偷过钱的人。加州法律直接拿这个当不许参选的理由。这句话不分州，都能问。
// 各州法条见 law-sweeps/director-conviction.mjs：56 个辖区里只有 7 个有。
import { human } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';

export const CONVICTION_DAYS = 14;
/** @type {Record<string, { hoa?: string, condo?: string }>} */
export const CONVICTION_LAW = {
  California: both('California Civil Code §5105(c)(4) lets an association disqualify a nominee whose past criminal conviction would keep it from buying the insurance required by §5806, or would end that insurance for this person. If the association is a nonprofit mutual benefit corporation, Corporations Code §7221(a) lets the board declare vacant the seat of a director convicted of a felony.'),
  'District of Columbia': both('If the association is a nonprofit corporation, D.C. Code §29-406.08(c) lets the board remove a director who has been convicted of a felony.'),
  Florida: {
    hoa: 'If this is a homeowners\' association under Florida Statutes chapter 720, §720.306(9)(b) says a person convicted of a felony is not eligible for the board unless that person\'s civil rights have been restored for at least 5 years as of the date they seek election.',
    condo: 'If this is a condominium under Florida Statutes chapter 718, §718.112(2)(d) says a person convicted of a felony is not eligible for the board unless that person\'s civil rights have been restored for at least 5 years as of the date they seek election.',
  },
  Pennsylvania: both('If the association is a nonprofit corporation, 15 Pa.C.S. §5726(b) lets the board declare vacant the seat of a director convicted of an offense punishable by more than one year in prison, unless a bylaw adopted by the members says otherwise.'),
  Texas: { hoa: 'If this is a property owners\' association under Texas Property Code chapter 209, §209.00591(b) applies once the board is given written evidence from a record kept by a governmental law enforcement authority that a board member was convicted of a felony or a crime involving moral turpitude within the past 20 years. That member is then immediately ineligible and is considered removed.' },
  Utah: {
    hoa: 'If this is a community association under Utah Code chapter 57-8a, §57-8a-501(3) lets it disqualify a director convicted of a felony, through its governing documents or the board\'s internal procedures.',
    condo: 'If this is a condominium under Utah Code chapter 57-8, §57-8-59(3) lets it disqualify a member of the management committee convicted of a felony, through its governing documents or the committee\'s internal procedures.',
  },
  Washington: both('If the association is a nonprofit corporation under chapter 24.03A RCW, §24.03A.530(5)(d) lets the board remove a director who has been convicted of a felony.'),
};
function both(/** @type {string} */ x) { return { hoa: x, condo: x }; }
export const convictionLaw = (/** @type {string} */ state, condo = false) => CONVICTION_LAW[state]?.[condo ? 'condo' : 'hoa'] ?? '';
export const convictionSplit = (/** @type {string} */ state) => { const r = CONVICTION_LAW[state]; return Boolean(r) && r.hoa !== r.condo; };

const t = (/** @type {unknown} */ x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.\s]+$/, '');
/** @typedef {{ who?: string, record?: string, seat?: string, money?: boolean, state?: string, condo?: boolean, hoaName?: string, name?: string, home?: string, today?: string }} Facts */
const sign = (/** @type {Facts} */ a) => ['', ...[t(a.name), t(a.home)].filter(Boolean)];

/** 业主写给董事会：只问资格、保险和谁碰钱。 @param {Facts} a */
export function seatQuestionLetter(a) {
  const due = human(addDays(a.today || fineToday(), CONVICTION_DAYS));
  const law = convictionLaw(t(a.state), a.condo === true);
  const running = a.seat === 'candidate';
  const person = running ? 'a candidate for the board' : 'a member of the board';
  return [
    `To the Board of Directors and the manager${t(a.hoaName) ? `, ${t(a.hoaName)}` : ''}`, '',
    `A public court record appears to show that ${person} has a criminal conviction. I am writing only to you, and I will not send this around the community.`,
    ...(t(a.record) ? ['', `What the record shows: ${t(a.record)}.`] : []),
    '',
    'If this is another person with the same name, please tell me and I will withdraw the question. A conviction does not by itself mean that anyone has done anything wrong here.', '',
    `Please answer in writing by ${due}:`,
    `1. Is this person eligible to ${running ? 'run and serve' : 'serve'} under the law and our bylaws? Which provision did the board check?`,
    '2. Has our insurance agent confirmed in writing that the policy against theft by insiders covers every person who handles the association\'s money, this person included? Such policies often leave out someone the association already knows took money before. Please send me the agent\'s answer.',
    `3. ${a.money ? 'This person now has access to the association\'s money. Until the agent has answered, will the board have two other directors approve every payment?' : 'Until the agent has answered, will the board keep this person\'s name off the accounts and cards, with two other directors approving every payment?'}`,
    '4. When will the board take this up? Please let the person speak first, and record the decision in the minutes.', '',
    ...(law ? [law, ''] : []),
    'Please use only the public record, and keep addresses, family matters and rumors out of it.',
    ...sign(a),
  ].join('\n');
}

/** 有记录的董事自己先说。 @param {Facts} a */
export function ownRecordLetter(a) {
  const law = convictionLaw(t(a.state), a.condo === true);
  return [
    `To every director${t(a.hoaName) ? `, ${t(a.hoaName)}` : ''}`, '',
    `You should hear this from me. I have a criminal conviction${t(a.record) ? `: ${t(a.record)}` : ''}. It is a public record, and owners are entitled to ask what it means for our association.`, '',
    'I ask the board to do the following, and I will not vote on it:',
    '1. Ask our insurance agent in writing whether the policy against theft by insiders covers the association while I am a director. Please send the answer to every director.',
    `2. ${a.money ? 'Take my name off the association\'s accounts and cards now.' : 'Keep my name off the association\'s accounts and cards.'} I will not sign checks, hold a card or approve payments. Two other directors should approve each one.`,
    '3. Check the law and our bylaws for whether I may serve. If I may not, I will step down in writing and help hand over my work.',
    '4. Put this on the agenda of the next board meeting. I will answer questions there, and the minutes can say that I raised it.', '',
    ...(law ? [law, ''] : []),
    'If owners ask you about it, please give them this letter. I would rather they read my words than a rumor.',
    ...sign(a),
  ].join('\n');
}
