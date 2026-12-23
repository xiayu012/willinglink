// 违规案的两张州表（2026-12-23）：听证和罚款要守的数字；去小额法庭时协会由谁出面。网页和收信程序共用。
//
// 听证表：只写读过条文原文、确有数字的州（CA 5850/5855、FL 718.303(3)/720.305(2)、NV 116.31031、VA 55.1-1819/1959、CT 47-278(c)、
// TX 209.006/209.007、NC 47C-3-107.1、NM 47-16-18、ID 55-3206、OH 5311.081/5312.11、MD 11-113）。CO 209.5(1.7) 和 MD 11B-111.10 读的是
// 法律站的逐条说明，不是原文。其余州：fine-dispute-states.mjs 里记着“通知加申辩”而没有天数的，用 10 天这个合理默认值，页面照实写“州法没有给天数”。
// 没有州法记录的州：仍走同一套通知、听证、书面决定，只写“以章程为准”，不引用法律。
//
// 小额法庭表：56 个辖区都查过（2026-12-22/23，读的是法院规则、法条页和书记员说明，多数经网页工具读出，不是逐字全文）。
// unknown = 换过来源仍没读到“非律师能否代表协会”那一句：照实说没查实，让他先问书记员，同时给律师那份材料包。
import { fineRule, hasSeparateCondoRule } from './fine-dispute-states.mjs';

/** 默认：至少 10 天通知，董事会决定，14 天内给书面决定，决定送达 30 天后到期。 */
const BASE = {
  noticeDays: 10, noticeStated: false, minCure: 0, who: 'board', perMax: null, totalMax: null, daily: true, dailyMax: null, dailyDays: null,
  weekly: false, safety: false, paper: false, decisionDays: 14, decisionStated: false, payDays: 30, dailyFrom: 0, packetDays: 0, curedStops: false, notes: /** @type {string[]} */ ([]),
};
const FL = { noticeDays: 14, noticeStated: true, who: 'committee', perMax: 100, dailyMax: 100, totalMax: 1000, decisionDays: 7, decisionStated: true, curedStops: true };
const VA = { noticeDays: 14, noticeStated: true, perMax: 50, dailyMax: 10, dailyDays: 90, paper: true, decisionDays: 7, decisionStated: true, notes: ['Hearing notices and the result go by hand delivery or by registered or certified mail, return receipt requested.', 'The owner may bring a lawyer to the hearing.'] };
const OH = { noticeDays: 7, noticeStated: true, notes: ['The owner has 10 days from the notice to ask for a hearing. No charge may be made before a hearing they asked for is held.', 'Written notice of a charge goes out within 30 days after the hearing.'] };
const MD = { noticeDays: 10, noticeStated: true, minCure: 15, notes: ['First a written demand with at least 15 days to stop. Then a written notice of the right to a hearing, with at least 10 days to ask for one and the sanction proposed.', 'The owner may present evidence and question witnesses. Proof of notice goes in the minutes.'] };
const NC = { perMax: 100, dailyMax: 100, dailyFrom: 5, notes: ['A daily fine can start only after the fifth day following the decision, without another hearing.', 'If a panel decides, the owner may appeal to the board within 15 days.'] };

const HEARING = {
  California: { hoa: { noticeDays: 10, noticeStated: true, perMax: 100, daily: false, safety: true, decisionDays: 14, decisionStated: true, curedStops: true, notes: ['A new violation on another date is a separate matter with its own notice.', 'The amount must also be in the fine schedule already sent to members. $100 is the most for one violation unless the board makes a written health or safety finding in an open meeting.', 'The owner may ask for the hearing to be held in executive session.', 'No late charge or interest on fines.'] } },
  Florida: {
    hoa: { ...FL, notes: ['The fine needs the approval, by majority vote, of a committee of at least three members who are not officers, directors or employees, or their close relatives. The board cannot decide alone.', 'The hearing is held within 90 days of the notice.'] },
    condo: { ...FL, payDays: 5, notes: ['The fine needs the approval, by majority vote, of a committee of at least three owners who are not officers, directors or employees, or their close relatives.'] },
  },
  Nevada: { hoa: { noticeDays: 14, noticeStated: false, perMax: 100, dailyMax: null, daily: false, weekly: true, totalMax: 1000, minCure: 14, notes: ['The owner must have had the rule in writing at least 30 days before the violation.', 'The notice must include a clear photo when the condition can be photographed.', 'If it is still not fixed 14 days after the fine, a further fine may be added for each 7 days without another hearing.'] } },
  Virginia: { hoa: VA, condo: VA },
  Connecticut: { hoa: { noticeDays: 16, noticeStated: true, paper: true, decisionDays: 30, decisionStated: true, notes: ['The hearing needs at least 10 business days’ notice by mail, and the decision is mailed within 30 days. A hearing like this is also required before most lawsuits against an owner.'] } },
  Texas: { hoa: { noticeDays: 10, noticeStated: true, paper: true, packetDays: 10, curedStops: true, notes: ['The first notice goes by certified mail and gives a reasonable time to fix it. The owner may ask for a hearing within 30 days of the mailing.', 'The photos and papers the board will use go to the owner at least 10 days before the hearing.', 'Members of the military on active duty may have extra rights.'] } },
  'North Carolina': { hoa: NC, condo: NC },
  'New Mexico': { hoa: { noticeDays: 14, noticeStated: true, notes: ['The owner may give a written statement instead of coming to the hearing.'] } },
  Idaho: { hoa: { noticeDays: 30, noticeStated: true, paper: true, curedStops: true, notes: ['The covenants must clearly allow fines. Notice of the meeting goes by personal service or certified mail at least 30 days before.', 'No fine while the owner is fixing the problem in good faith.'] } },
  Ohio: { hoa: OH, condo: OH },
  Maryland: { hoa: MD, condo: MD },
  Colorado: { hoa: { minCure: 30, totalMax: 500, daily: false, paper: true, curedStops: true, notes: ['Two 30-day periods to fix it come before any lawsuit, and fines for one violation stop at $500. A threat to safety has a 72-hour period instead.', 'If the owner sends a photo showing it is fixed, it counts as fixed on that date. Without a photo, the association inspects.', 'The people deciding must be impartial.'] } },
  Minnesota: { hoa: { notes: ['From January 1, 2027, a single violation can be fined at most $100 unless owners holding a majority of the votes approved more at a board meeting. A repeat of the same conduct, a serious health or safety effect, physical damage, or use for financial gain can be fined more.'] } },
  Utah: { condo: { notes: ['Fines for violations of the same rule stop at $500 in any one calendar month.'] } },
  'Puerto Rico': { condo: { perMax: 100, dailyMax: null, daily: false, notes: ['$200 is the most when the violation is by a short-term rental occupant.'] } },
};

/** 这个州、这种小区，听证和罚款要守什么。 */
export function hearingRule(state, kind = 'hoa') {
  const own = HEARING[state];
  const law = fineRule(state, kind);
  const recorded = law && !law.none ? law : null;
  // 公寓和独栋是两部法、而公寓的数字没读过的州，不把独栋的数字搬过去。
  const r = !own ? null : kind === 'condo' ? own.condo ?? (hasSeparateCondoRule(state) ? null : own.hoa) : own.hoa ?? null;
  return { ...BASE, ...r, law: recorded?.law ?? null, hearing: recorded?.hearing ?? null, whoText: recorded?.who ?? null, read: Boolean(r) };
}
/** 拟议的罚款合不合规则；返回问题（给董事看的英文），没有问题返回空串。 */
export function fineProblem(rule, { amount, per, safety = false }) {
  const n = Number(amount);
  if (!Number.isFinite(n) || n <= 0 || n > 10_000) return 'Enter the amount in your adopted fine schedule.';
  if (safety && rule.safety) return '';
  if (per === 'week' && !rule.weekly) return 'Choose a single fine or a daily fine.';
  if (per === 'day' && !rule.daily) return 'Daily fines are not allowed here. Choose a single fine.';
  if (per === 'day' && rule.dailyMax && n > rule.dailyMax) return `The most here is $${rule.dailyMax} a day.`;
  if (per !== 'day' && rule.perMax && n > rule.perMax) return `The most here is $${rule.perMax} for one violation.`;
  if (rule.totalMax && n > rule.totalMax) return `Fines for one violation stop at $${rule.totalMax} here.`;
  return '';
}

// ---- 小额法庭：协会自己（不请律师）由谁出面 ----
const by = (who, extra = '') => ({ by: 'member', who, extra });
const lawyer = (extra) => ({ by: 'lawyer', who: '', extra });
const limited = (extra) => ({ by: 'limited', who: '', extra });
const unknown = { by: 'unknown', who: '', extra: 'We could not confirm whether an association can appear here without a lawyer. Ask the small claims clerk before you file.' };

export const SMALL_CLAIMS = {
  Alabama: by('an officer or a full-time employee', 'Claims up to $6,000.'),
  Alaska: by('an officer or employee authorized in writing'),
  'American Samoa': unknown,
  Arizona: by('an active member, an officer or a full-time employee', 'Lawyers do not appear in this court unless both sides agree in writing.'),
  Arkansas: limited('Only a closely held corporation may appear without a lawyer in the small claims division, and most associations are not one. Ask the clerk, or use a lawyer in regular district court.'),
  // CCP 116.540、116.220/116.221：1.25 万是自然人的上限，协会是 6,250。
  California: by('an officer, a director, or the manager or bookkeeper you authorize', 'An association can claim up to $6,250. The person who appears files a short declaration that they are authorized. Lawyers do not appear at the hearing.'),
  Colorado: by('an elected officer who is not a lawyer, or an employee'),
  Connecticut: unknown,
  Delaware: by('an officer or employee named on the court’s notarized Form 50', 'The form costs $20 and is renewed each year.'),
  'District of Columbia': lawyer('The court’s small claims rule requires a corporation to appear through a lawyer.'),
  Florida: by('a principal or an employee authorized in writing', 'Not on an appeal.'),
  Georgia: by('a full-time officer or employee'),
  Guam: by('a full-time employee, an officer or a director'),
  Hawaii: limited('Someone who is not a lawyer and is not paid may help only if the court approves. Ask the clerk before you file.'),
  Idaho: by('an authorized employee who is not a lawyer', 'Lawyers do not appear in this court.'),
  Illinois: lawyer('An association that sues must do it through a lawyer (Supreme Court Rule 282(b)). It can only defend itself without one.'),
  Indiana: by('a full-time employee named by a board resolution', 'File the resolution with the claim.'),
  Iowa: by('an officer or employee'),
  Kansas: by('an officer or a full-time employee', 'Lawyers do not appear before judgment.'),
  Kentucky: by('an officer or a managerial employee', 'Claims up to $2,500.'),
  Louisiana: by('an authorized officer or employee, in justice of the peace court'),
  Maine: by('an officer or employee'),
  Maryland: by('an officer or an employee the association names'),
  Massachusetts: limited('The court decides whether an officer or employee may appear for the association. Bring written authorization and ask the clerk first.'),
  Michigan: by('an officer or employee who knows the facts first-hand', 'Lawyers do not appear in this court.'),
  Minnesota: by('an officer, employee or agent', 'Bring written authority from the board. A condominium, cooperative or townhouse association may use an agent.'),
  Mississippi: unknown,
  Missouri: by('an officer or authorized employee'),
  Montana: by('a director, officer or employee, or a member of an unincorporated association', 'A lawyer appears only if every side has one.'),
  Nebraska: by('a member, manager or employee', 'Lawyers do not appear in this court. There is a limit on how many claims one party can file.'),
  Nevada: by('a director, officer or employee', 'Claims up to $10,000.'),
  'New Hampshire': by('a person authorized by a board resolution', 'File the resolution with the claim.'),
  'New Jersey': by('an officer, director, agent or employee', 'Claims up to $5,000.'),
  'New Mexico': limited('Only a closely held company may appear without a lawyer here. Most associations need one.'),
  'New York': limited('Associations and corporations cannot sue in small claims. Some courts have a commercial claims part where an officer, director or employee may appear, but not town or village courts.'),
  'North Carolina': by('an officer or agent of the association'),
  'North Dakota': by('an officer, board member or employee'),
  'Northern Mariana Islands': unknown,
  Ohio: limited('An officer or salaried employee may file and present the claim, but may not question witnesses or argue the case without a lawyer.'),
  Oklahoma: by('an officer or employee', 'Claims up to $10,000. We read this in a court guide, so confirm it with the clerk.'),
  Oregon: by('an officer or employee'),
  Pennsylvania: by('a person with written authorization from the association'),
  'Puerto Rico': unknown,
  'Rhode Island': lawyer('Only a small, closely held corporation may appear without a lawyer, so plan on using one.'),
  'South Carolina': by('a person with written authorization from the association'),
  'South Dakota': by('an officer or manager'),
  Tennessee: lawyer('A county clerk’s office says a corporation that files suit must have a lawyer. Ask your own clerk if the association is not incorporated.'),
  Texas: by('an authorized person who is not a lawyer, in justice court'),
  'U.S. Virgin Islands': by('a personal representative of the association', 'Claims up to $10,000. Lawyers do not appear in this court.'),
  Utah: by('an employee, or an unpaid person the court approves', 'A volunteer director counts as an unpaid person: ask the court to approve them.'),
  Vermont: unknown,
  Virginia: by('an officer, member or employee', 'Lawyers do not appear in this court.'),
  Washington: limited('Lawyers do not appear in this court without the judge’s permission. We could not confirm who may appear for an association, so ask the clerk.'),
  'West Virginia': by('an officer or agent, in magistrate court'),
  Wisconsin: by('an agent or employee the association authorizes'),
  Wyoming: unknown,
};
export const smallClaims = (state) => SMALL_CLAIMS[state] ?? unknown;

/** 一句话说清谁能去小额法庭。 */
export function smallClaimsText(state) {
  const s = smallClaims(state);
  return s.by === 'member' ? `In ${state}, the association can file in small claims itself. It appears through ${s.who}.${s.extra ? ` ${s.extra}` : ''}` : s.extra;
}
