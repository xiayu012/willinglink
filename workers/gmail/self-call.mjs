// 联名交上去、董事会到期不动：本州准不准业主自己召集，要几成、隔几天、通知怎么写（2026-12-27）。
// 条文原句和来源在 law-sweeps/owners-call-meeting.mjs；只收读过原文的州，别的州请法院或如实说没读到。
// after = 交给董事会、到期没发通知后，签名的人自己发；direct = 章程没另行规定时，够比例的会员本来就能自己召集。
// 多数是非营利公司法：协会得是非营利公司，章程或协会专门法可以另定。通知天数只写读到的；没读到的写进通知前让发起人查章程。
// 佛州 §617.0701(3)(f)；加州 Corp. Code §7511(c)；其余条号见下表。
import { addDays } from './fine-dispute.mjs';
import { NONPROFIT_MEETING } from './court-meeting.mjs';
import { meetingRule } from './special-meeting-states.mjs';
import { courtSentence, specialCourtNot, specialCourtRule } from './meeting-court.mjs';

const after = (cite, pct, days, more = {}) => ({ type: 'after', cite, pct, days, who: 'nonprofit', ...more });
const direct = (cite, pct, more = {}) => ({ type: 'direct', cite, pct, days: null, who: 'nonprofit', ...more });
const act = (cite, pct, days, more = {}) => after(cite, pct, days, { who: 'act', ...more });

const RULES = {
  Alabama: direct('Ala. Code § 10A-3A-7.02(c)', 5, { notice: [10, 60] }),
  Alaska: direct('AS § 10.20.061', 5, { notice: [10, 50] }),
  Arkansas: after('Ark. Code §4-33-702(c)', 5, 30),
  California: after('Cal. Corp. Code §7511(c)', 5, 20, { afterRequest: [35, 150] }),
  Colorado: after('C.R.S. §7-127-102(3)', 10, 30),
  Connecticut: act('Conn. Gen. Stat. §47-250(a)(2)', 20, 15),
  Delaware: act('25 Del. C. §81-308', 20, 30),
  Florida: after('Fla. Stat. §617.0701(3)(f)', 5, 30, { hoaOnly: true }),
  Georgia: after('O.C.G.A. §14-3-702(c)', 5, 30),
  Hawaii: { hoa: after('Haw. Rev. Stat. §414D-102(c)', 5, 30), condo: act('Haw. Rev. Stat. §514B-121(c)', 25, 14, { notice: [14, 60] }) },
  Idaho: after('Idaho Code §30-30-502(3)', 10, 30),
  Illinois: direct('805 ILCS 105/ §107.05(c)', 5, { notice: [5, 60] }),
  Indiana: after('Ind. Code §23-17-10-2(c)', 10, 30),
  Iowa: after('Iowa Code §504.702(3)', 5, 30),
  Kansas: act('K.S.A. §58-4611(b)', 10, 30, { notice: [10, 60] }),
  Kentucky: direct('KRS §273.193(3)', 5),
  Louisiana: direct('La. R.S. §12:229', 5, { notice: [10, 60] }),
  Maine: direct('13-B M.R.S. §602(3)', 5),
  Michigan: direct('MCL 450.2401', 10),
  Minnesota: after('Minn. Stat. §317A.433', 10, 30, { most: 50 }),
  Mississippi: after('Miss. Code §79-11-199(3)', 5, 30),
  Missouri: after('Mo. Rev. Stat. §355.236', 5, 30),
  Montana: after('Mont. Code §35-2-527(3)', 5, 30),
  Nebraska: after('Neb. Rev. Stat. §21-1952(c)', 5, 30),
  'New Hampshire': { condo: act('RSA §356-B:37', 33, 30) },
  'New Mexico': direct('NMSA §53-8-12', 5, { notice: [10, 50] }),
  'North Dakota': after('N.D.C.C. §10-33-66(2)', 10, 30, { most: 50 }),
  Ohio: direct('Ohio Rev. Code §1702.17(A)(3)', 10, { most: 25 }),
  Oregon: {
    hoa: act('ORS §94.650(3)', 30, 30, { notice: [10, 50], pctFrom: 'Your bylaws may set 10% to 50%.' }),
    condo: after('ORS §65.204(3)', 5, 30),
  },
  Pennsylvania: direct('15 Pa.C.S. §5755(b)', 10),
  'Rhode Island': direct('R.I. Gen. Laws §7-6-18(c)', 5),
  'South Carolina': after('S.C. Code §33-31-702(c)', 5, 30),
  'South Dakota': direct('SDCL §47-23-7', 5, { notice: [10, 50] }),
  Tennessee: after('Tenn. Code §48-57-102(c)', 10, 30),
  Texas: direct('Tex. Bus. Orgs. Code §22.155', 10),
  Utah: after('Utah Code §16-6a-702(3)', 10, 30),
  Vermont: act('27A V.S.A. § 3-108', 20, 30),
  Washington: act('RCW §64.90.445(1)(b)', 20, 30),
  'West Virginia': after('W. Va. Code §31E-7-702(a)', 5, 15),
  Wisconsin: after('Wis. Stat. §181.0702(3)', 5, 30),
  Wyoming: after('Wyo. Stat. §17-19-702(c)', 5, 30),
};

/** @returns {any} 这个州、这类房子读到过的自召条文；没有返回 null。 */
export function selfCallRule(state, kind = 'hoa') {
  const r = /** @type {Record<string, any>} */ (RULES)[state];
  if (!r) return null;
  if (r.hoa || r.condo) return r[kind === 'condo' ? 'condo' : 'hoa'] || null;
  return r.hoaOnly && kind === 'condo' ? null : r;
}

/** 自己召集要几户签名。章程比例优先；非营利法的比例低于本州协会法时按高的算。不知道户数返回 null。 */
export function selfCallNeed(p, rule) {
  if (!p.homes) return null;
  const own = Number(p.bylaws_pct ?? p.bylawsPct) || 0;
  const assoc = meetingRule(p.state, p.kind)?.pct || 0;
  const n = Math.max(1, Math.ceil((p.homes * (own || Math.max(rule.pct, assoc))) / 100 - 1e-9));
  return !own && rule.most && assoc <= rule.pct ? Math.min(n, rule.most) : n;
}

const share = (r) => `${r.pct}% of the votes${r.most ? ` (or ${r.most} members, whichever is less)` : ''}`;
const scope = (r) => (r.who === 'act'
  ? 'This is in the association law itself; it covers communities that law applies to, and your documents may lower the share.'
  : 'This is the nonprofit corporation law, so it applies if your association is a nonprofit corporation, as most are. Your articles, bylaws or association law may set a different share or time.');

/** 给发起人和网站 AI 的一段话；没有条文时指向法院，连法院条都没读到就照实说。 */
export function selfCallText(state, kind = 'hoa') {
  const r = selfCallRule(state, kind);
  if (r) {
    const what = r.type === 'after'
      ? `If the board has not given notice of the meeting within ${r.days} days of receiving the request, the owners who signed may set the time and place and send the notice themselves (${r.cite}).`
      : `Owners holding ${share(r)} may call a meeting themselves (${r.cite}).`;
    return `${what} ${scope(r)}${r.pctFrom ? ` ${r.pctFrom}` : ''}`;
  }
  const special = specialCourtRule(state);
  if (special) return `We have read no ${state} law that lets owners send the notice themselves. ${courtSentence(special)}`;
  const not = specialCourtNot(state);
  if (not) return `We have read no ${state} law that lets owners send the notice themselves or has a court order this meeting. ${not} Check the "special meetings" section of your bylaws.`;
  const court = /** @type {Record<string, any>} */ (NONPROFIT_MEETING)[state];
  return court
    ? `We have read no ${state} law that lets owners send the notice themselves. A member can ask a court to order the meeting (${court.cite}). ${court.mechanism.trigger} ${court.scope}`
    : `We have not read a ${state} law that lets owners call this meeting themselves or that has a court order it. Check the "special meetings" section of your bylaws.`;
}

/** 会期行不行；不行返回一句话。delivered = 请求交给董事会那天。 */
export function callDateProblem(rule, date, today, delivered) {
  const [min, max] = rule.notice || [10, 60];
  if (rule.afterRequest && delivered) {
    const [from, to] = rule.afterRequest.map((d) => addDays(delivered, d));
    if (date < from || date > to) return `The meeting must be between ${from} and ${to}: ${rule.afterRequest[0]} to ${rule.afterRequest[1]} days after the board received the request.`;
  }
  if (date < addDays(today, min)) return `That is too soon to send notice. Pick ${addDays(today, min)} or later (30 days ahead is safer).`;
  if (!rule.afterRequest && date > addDays(today, max)) return `That is too far out. Pick ${addDays(today, max)} or earlier.`;
  return null;
}

export function noticeTiming(rule, state) {
  if (rule.afterRequest) return `The meeting must be ${rule.afterRequest[0]} to ${rule.afterRequest[1]} days after the board received the request. Send the notice as early as you can, at least 30 days ahead.`;
  if (rule.notice) return `Notice must go out ${rule.notice[0]} to ${rule.notice[1]} days before the meeting. Your bylaws may be stricter.`;
  return `We have not read ${state}'s notice period. Check your bylaws, and send it at least 30 days ahead if you can.`;
}

/** 业主自己召集的会议通知。 */
export function calledNotice(p, rule, signers, { date, place }) {
  return [
    `NOTICE OF SPECIAL MEETING OF THE OWNERS OF ${(p.community || 'our association').toUpperCase()}`,
    '',
    'To every owner:',
    '',
    `A special meeting of the owners will be held on ${date}${place ? `, ${place}` : ''}.`,
    '',
    'Purpose. Only these matters will be acted on:',
    ...(p.items?.length ? p.items.map((x, i) => `${i + 1}. ${x}`) : ['1. [the matter]']),
    '',
    rule.type === 'after'
      ? `This meeting is called by the owners who signed a written request delivered to the board on ${p.board_sent_on}. No notice was given within ${rule.days} days, so under ${rule.cite} the signers give it themselves.`
      : `This meeting is called by owners holding the votes needed to call it (${rule.cite}).`,
    '',
    'Every owner entitled to vote may attend and vote. If you cannot come, you may send a proxy or ballot as our documents and state law allow.',
    '',
    'Signed by:',
    ...signers.map((s) => `- ${s.name}, ${s.home}`),
  ].join('\n');
}
