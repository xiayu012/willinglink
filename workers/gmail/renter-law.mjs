// 租客手里的两条法律（2026-12-23，r/HOA 9nfkhy 和 ytjx1y：内华达四个租客被协会连罚三笔，罚单在协会和租赁公司之间传，业主是谁没人告诉他们）。
// 一、协会罚租客之前，要不要把通知给到租客本人：写进租客的罚款异议信（fine-dispute 的 renter）。
// 二、房东要不要书面告诉租客业主、管理人是谁：租客在“各方各认各的事”里点一下，加成单子上的一行。
// 56 个辖区逐个查过，结论在 law-sweeps/renter-fine-notice.mjs 和 landlord-disclosure.mjs；这里只收人读到原句的州，读不到原文的（路易斯安那、田纳西等）信里不提。
// 边界照条文写，不夸大：
//   这些条文多数只说“可以在通知之后罚租客”，没有说没通知罚款就无效，所以信里是要那份通知，没给过就请撤回、从通知重新开始，不说罚款已经作废。
//   内华达、佛州、新墨西哥、马里兰写的是“被罚的人”或“住客”，照原话写，不改成“租客”。
//   罚款异议信里已经有本州通用的一段（fine-dispute-states.mjs；内华达“先给过规则”那半条在 rules-recorded.mjs），这里只补“通知也要给被罚的人”这半句，不重复。
//   威斯康星是罚了之后要告诉租客和业主，不是罚之前的听证，所以只要那份通知。
//   很多小区和租约不归这些法管，所以都写“如果适用”。
//   多数州房东给业主本人或能代收通知的人都算合规，所以那一行问的是“业主，或者能替业主收通知的人”；只有内华达、得州要求业主本人的名字。
//   不替租客说谁该付钱，也不说房东违法。

/** @typedef {{ cite: string, says: string, after?: boolean }} RenterFineRule */

const TENANT = 'the association may fine a tenant after giving notice to the tenant and the unit owner and an opportunity to be heard';

/** @type {Record<string, { hoa?: RenterFineRule, condo?: RenterFineRule }>} */
const FINE = {
  Alabama: { hoa: { cite: 'Ala. Code §35-20-11(b)(2)', says: 'the board may penalize a tenant directly after giving notice to the tenant and the member and an opportunity to be heard before the board' } },
  Connecticut: both({ cite: 'Conn. Gen. Stat. §47-244(d)(2)', says: TENANT }),
  Delaware: both({ cite: '25 Del. C. §81-302(c)(2)', says: TENANT }),
  Florida: {
    hoa: { cite: 'Florida Statutes §720.305(2)(b)', says: 'the 14-day written notice of the right to a hearing goes to the parcel owner and, if applicable, to any occupant, licensee, or invitee the association wants to fine' },
    condo: { cite: 'Florida Statutes §718.303(3)(b)', says: 'the 14-day written notice and the opportunity for a hearing go to the unit owner and, if applicable, to any tenant, licensee, or invitee the association wants to fine' },
  },
  Hawaii: { condo: { cite: 'HRS §514B-104(b)(2)', says: TENANT } },
  Maryland: {
    hoa: { cite: 'Maryland Real Property §11B-111.10(b)', says: 'those steps come before a fine on any other occupant as well as on a lot owner, and the written demand goes to the alleged violator' },
    condo: { cite: 'Maryland Real Property §11-113(b)', says: 'those steps come before a fine on any other occupant as well as on a unit owner, and the written demand goes to the alleged violator' },
  },
  Nevada: both({ cite: 'NRS 116.31031(4)(b)', says: 'the written notice of the violation, the proposed action to cure it, the fine, and the hearing goes to the unit\'s owner and, if different, to the person to be fined' }),
  'New Mexico': { hoa: { cite: 'NMSA §47-16-18(F)', says: 'the notice and the opportunity to give a written statement or have a hearing go to the person the association wants to fine' } },
  Vermont: both({ cite: '27A V.S.A. §3-102(d)(2)', says: TENANT }),
  Washington: both({ cite: 'RCW 64.90.405(5)(b)', says: 'the association may fine a tenant and the unit owner after giving notice to both and an opportunity to be heard' }),
  Wisconsin: { condo: { cite: 'Wis. Stat. §703.24(4)', says: 'an association that fines for a tenant\'s violation must give notice of the fine to the tenant and to the unit owner', after: true } },
};
/** @param {RenterFineRule} r */
function both(r) { return { hoa: r, condo: r }; }

export const renterFineRule = (/** @type {string} */ state, condo = false) => (Object.hasOwn(FINE, state) ? FINE[state][condo ? 'condo' : 'hoa'] ?? null : null);

/** 租客罚款异议信里的一段；本州没读到就是空数组。noticeOnly：只有通知，还没罚。 */
export function renterFineLines(/** @type {string} */ state, condo = false, noticeOnly = false) {
  const r = renterFineRule(state, condo);
  if (!r) return [];
  const ask = r.after
    ? (noticeOnly ? 'If a fine follows, please send that notice to me as well as to the owner.' : 'Please send me the notice that was given to me and the one given to the owner, with their dates.')
    : noticeOnly
      ? 'Before anything is charged to me, please send that notice to me as well as to the owner.'
      : 'If a fine was charged to me, please send me the notice addressed to me and its date. If none was sent, please withdraw that fine and start with the notice.';
  return ['', `If ${r.cite} applies to this association, ${r.says}. ${ask}`];
}

const AT_START = 'the landlord discloses in writing, by the start of the tenancy, the name and address of the person who manages the home and of an owner or someone who can receive notices for the owner';
const KEPT = `${AT_START}, and keeps that current`;

/** 房东要告诉租客的。每句都能接在“If our lease is covered by X,”后面。
 * @type {Record<string, [cite: string, says: string]>} */
const LANDLORD = {
  Arizona: ['A.R.S. §33-1322', `${KEPT} and gives it again when the tenant asks`],
  California: ['Civil Code §1962(a)(1)', 'the lease gives the name, phone number, and street address of the person who manages the home and of an owner or someone who can receive notices for the owner'],
  Colorado: ['C.R.S. §38-12-801(2)', 'a written lease states the name and address of the landlord or the landlord\'s authorized agent'],
  Connecticut: ['Conn. Gen. Stat. §47a-6(a)', 'the tenant is told in writing, by the start of the tenancy, the name and address of the person who manages the home and of the person who receives notices, and that is kept current'],
  Delaware: ['25 Del. C. §5105(a)', 'a written lease shows the names and business addresses of the owners or their resident agents, or of any person treated as the landlord'],
  Florida: ['Florida Statutes §83.50', 'the tenant is told in writing, by the start of the tenancy, the name and address of the landlord or of someone who can receive notices for the landlord'],
  Indiana: ['Indiana Code §32-31-3-18(a)', 'the tenant is told in writing, by the start of the lease, the names and addresses of a person in Indiana who manages the home and of one who can receive notices for the owner'],
  Iowa: ['Iowa Code §562A.13(1)', KEPT],
  Kansas: ['K.S.A. §58-2551', KEPT],
  Maryland: ['Maryland Real Property §8-210(a)', 'the lease or a posted sign lists the name, address, and phone number of the landlord or of the person who can accept notices for the landlord'],
  Massachusetts: ['M.G.L. c. 143, §3S', 'an owner who does not live in the building and has no manager living there posts a notice in it with the owner\'s name, address, and phone number'],
  Minnesota: ['Minn. Stat. §504B.181', 'the tenant is told in writing, before the tenancy starts, the name and address of the person who manages the home and of the landlord or an agent who can receive notices'],
  Missouri: ['Mo. Rev. Stat. §535.185(1)', AT_START],
  Nebraska: ['Neb. Rev. Stat. §76-1417', KEPT],
  Nevada: ['NRS 118A.260', 'the landlord discloses in writing, by the start of the tenancy, the names and addresses of the people who manage the home, of someone in Nevada who can receive notices, and of the principal or corporate owner, and keeps that current'],
  Ohio: ['Ohio Rev. Code §5321.18(A)', 'a written lease contains the name and address of the owner and of the owner\'s agent, if any'],
  Oklahoma: ['41 O.S. §41-116', 'the tenant is told in writing, by the start of the tenancy, who manages the home, who owns it, or who can receive notices for the owner, with a name and address, and that is kept current'],
  Oregon: ['ORS 90.305', KEPT],
  'Rhode Island': ['R.I. Gen. Laws §34-18-20', KEPT],
  'South Carolina': ['S.C. Code §27-40-420', 'the tenant is told in writing, by the start of the tenancy, the name and address of an owner or of someone who can receive notices for the owner, and that is kept current'],
  Texas: ['Texas Property Code §92.201', 'the landlord gives a tenant who asks the name and address of the owner shown in the deed records and of any off-site management company, within seven days unless that is already posted or in the lease'],
  Virginia: ['Virginia Code §55.1-1216(A)', AT_START],
  Washington: ['RCW 59.18.060(16)', 'the lease or a notice posted at the home gives the name and address of the landlord, and the tenant is told of any change in writing'],
  Wisconsin: ['Wis. Admin. Code ATCP §134.04(1)', 'the tenant is told in writing, before the lease is made, the name and address of the person who collects rent and manages the home and of the owner or someone who can receive notices for the owner'],
};
export const LANDLORD_STATES = Object.keys(LANDLORD);
export const RENTER_FINE_STATES = Object.keys(FINE);
export const landlordRule = (/** @type {string} */ state) => (Object.hasOwn(LANDLORD, state) ? { cite: LANDLORD[state][0], says: LANDLORD[state][1] } : null);

export const OWNER_ASK = 'Tell me in writing who owns this home, or who can act and receive notices for the owner, with a name and address.';
/** “各方各认各的事”单子上的一行；本州没读到法条就只问，不引法。 */
export function ownerLine(/** @type {string} */ state = '') {
  const r = landlordRule(state);
  return r ? `${OWNER_ASK} If our lease is covered by ${r.cite}, ${r.says}.` : OWNER_ASK;
}
