// 业主书面要求开特别会议、董事会不开、本州又没读到自己召集的条文：请法院下令开这个会的申请（草稿，本人签字递交）。2026-12-27。
// 只收管“特别会议”的条文。court-meeting.mjs 里那几条管的是逾期年会，拿来说特别会议会说错（新泽西要用 15A:5-3，不是 5-2）。
// 都是非营利公司法（关岛是公司法里管股东和会员的一条）：协会得是这类公司。原句和来源（2026-12-27 读）：
//  AZ §10-3703(A)(3) https://www.azleg.gov/ars/10/03703.htm
//  DC §29-405.03(a)(2) https://code.dccouncil.gov/us/dc/council/code/sections/29-405.03
//  NC §55A-7-03(a)(2)、(c)；§55A-7-02(a)(2) 10%、30 天 https://www.ncleg.gov/EnactedLegislation/Statutes/HTML/ByChapter/Chapter_55A.html
//  MA c.180 §6A、NJ §15A:5-3：hopb.co 转载的整部法（州议会官网云端打不开）
//  GU 18 GCA §2210：法条库里的 GCA 原文
// 读过、管不到这件事的：OK 18 O.S. §1062 只管逾期的理事选举；VA §55.1-1952(C) 只管公寓连续三年不足法定人数的年会。
import { addDays } from './fine-dispute.mjs';

const COSTS_AZ = 'Order the association to pay my costs of obtaining the order, including reasonable attorney fees.';
const RULES = {
  Arizona: { cite: 'A.R.S. §10-3703(A)(3)', court: "the court in the county of the association's principal office (if it has none in Arizona, of its known place of business)", who: 'A member who signed a valid demand', when: 'notice of the meeting was not given within 30 days after the demand was delivered to a corporate officer, or the meeting was not held as noticed', days: 30, can: ['Summarily order the meeting and set its time and place, the record date and the notice.'], costs: COSTS_AZ },
  'District of Columbia': { cite: 'D.C. Code §29-405.03(a)(2)', court: 'the Superior Court', who: 'A member who signed a demand', when: "notice of the meeting was not given within 30 days after the demand was delivered to the corporation's secretary, or the meeting was not held as noticed", days: 30, pct: 10, can: ['Summarily order the meeting and set its time and place, the record date, the notice and the quorum.'] },
  'North Carolina': { cite: 'N.C. Gen. Stat. §55A-7-03(a)(2)', court: "the superior court of the county of the association's principal office (if none in North Carolina, of its registered office)", who: 'A member who signed a valid demand', when: "the meeting was not held within 30 days after demands from at least 10% of the votes were delivered to the corporation's secretary (§55A-7-02)", days: 30, pct: 10, can: ['After notice to the corporation, summarily order the meeting and set its time and place, the record date, the notice and the quorum.'], costs: "Order the corporation to pay all or part of my costs of obtaining the order, including reasonable attorneys' fees." },
  Massachusetts: { cite: 'M.G.L. c. 180, §6A', court: 'the Supreme Judicial Court or the Superior Court', who: 'Members holding at least 10% of the smallest quorum needed for a vote at the annual meeting', when: 'none of the officers is able and willing to call the meeting they asked for in writing (the clerk calls it first)', can: ['Authorize one or more of the applicants to call the meeting by giving the notice the law requires.'] },
  'New Jersey': { cite: 'N.J.S.A. §15A:5-3', court: 'the Superior Court', who: 'At least 10% of all members entitled to vote', when: 'there is good cause, whatever the bylaws say', pct: 10, can: ['Order the special meeting to be called and held, and set its time, place, notice and business.', 'Under the statute, the members present in person or by proxy at that meeting are a quorum.'] },
  Guam: { cite: '18 GCA §2210', court: 'the Superior Court', who: 'A member', when: 'the officer who may call the meeting refuses, fails or neglects to call it, on a showing of good cause', can: ['Order a member to call the meeting with proper notice, and say who presides.'] },
};
const NOT_THIS = {
  Oklahoma: 'The court section we read (18 O.S. §1062) covers only an overdue election of the governing body, not a special meeting that owners asked for.',
  Virginia: 'The court section we read (Va. Code §55.1-1952(C)) covers only a condominium that has had no annual meeting for lack of a quorum in three successive years, not a special meeting that owners asked for.',
};

/** @returns {any} 这个州能请法院开特别会议的条文；没有返回 null。 */
export const specialCourtRule = (state) => /** @type {Record<string, any>} */ (RULES)[state] || null;
export const specialCourtNot = (state) => /** @type {Record<string, any>} */ (NOT_THIS)[state] || null;

export const courtSentence = (rule) => `${rule.who} can ask ${rule.court} to order the meeting (${rule.cite}) when ${rule.when}. This is the corporation law for nonprofits and their members, so check that your association is incorporated that way.`;

/** 能不能交；不能返回一句话。 */
export function courtPetitionProblem(rule, { delivered, signed, homes }, today) {
  if (rule.days && /^\d{4}-\d{2}-\d{2}$/.test(delivered || '')) {
    const free = addDays(delivered, rule.days);
    if (today <= free) return `Not yet: ${rule.cite} gives ${rule.days} days from delivery, so this can be filed after ${free}.`;
  }
  if (rule.pct && homes && signed * 100 < homes * rule.pct) return `${signed} of ${homes} homes is under the ${rule.pct}% of votes ${rule.cite} needs; more owners have to sign first.`;
  return null;
}

/** 申请草稿。缺的事实用空格标出来，不编。 */
export function courtPetition(rule, state, { community = '', county = '', name = '', home = '', delivered = '', signed = 0, homes = 0, items = /** @type {string[]} */ ([]), events = /** @type {string[]} */ ([]) }) {
  const list = (xs) => xs.map((x, i) => `${i + 1}. ${x}`).join('\n');
  return [
    'APPLICATION TO ORDER A SPECIAL MEETING OF THE MEMBERS (draft)',
    `Court: ${rule.court}\nState: ${state}${county ? `, ${county}` : ''}`,
    `Applicant: ${name || '[your name]'}, ${home || '[your address]'}\nAssociation: ${community || "[association's legal name]"}`,
    `I apply under ${rule.cite}.`,
    'Facts:',
    list([
      `On ${delivered || '[date delivered]'}, a written request for a special meeting, signed by owners of ${signed || '[number]'}${homes ? ` of ${homes}` : ''} homes, was delivered to the association.`,
      `I am a member and I signed that request.`,
      ...(events.length ? events : ['[what the board or officers have done since, with dates]']),
    ]),
    `The meeting was requested to consider:\n${list(items.length ? items : ['[the matter]'])}`,
    `The statute allows this order when ${rule.when}.`,
    `I ask the court to:\n${list([...rule.can, ...(rule.costs ? [rule.costs] : [])])}`,
    'I attach the signed request, proof of when and to whom it was delivered, and the bylaws.',
    'The facts above are true as far as I know.\n\nSignature: ______________   Date: ______________',
  ].join('\n\n');
}
