// 协会自己申请的法拍（警长拍卖）快到了：没人来买怎么办
// （读帖 2026-12-23，r/HOA 1pdd2hi：明尼苏达联排屋，一位业主坐牢两年没交会费，连律师费近 4 万；没有房贷，协会排第一；屋里泡过水没人清理；
//  两周后拍卖，只在图书馆、法院和邻县小报上贴了通知，董事会怕没人来，会长问律师，律师没回）。
// 站两边想：
//  - 董事会缺的不是更多买家，是一个上限和一句授权：多数州写明协会自己可以出价，出到欠款为止多半不用掏现金。没定上限、没给律师书面指示，那天就可能白白散场。
//  - 欠费的人也有份：这套房没有房贷，可能值几十万，欠的是 4 万。拍卖前付清、自己卖掉、授权家人去卖，都比贱卖好，协会也更快拿到钱。所以要律师说清通知过他这几条路没有。
//  - 董事、经理不能自己捡便宜：科罗拉多、内华达、佛州公寓写明不许买；别的州也请董事会自己先说清。
// 证据在律师和警长办公室手里（欠款总数、优先权、公告），房况在董事会手里；邻居手里有想买房的亲友，所以第二封给他们，只写公告里本来就公开的事，不写是谁欠的钱。
// 算完：有人买走，欠款从房款里还清；或协会拿到房子，过了赎回期，修好卖掉，钱回到准备金，多出来的归原业主或别的债权人。
// 各州条文 2026-12-23 逐个读过原句，56 个辖区记在 law-sweeps/association-bid-at-sale.mjs。很多句子出自较老的公寓法，不一定管得到这个小区，所以信里请律师确认适用。
import { human } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';

const t = (/** @type {unknown} */ x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.\s]+$/, '');
const low = (/** @type {string} */ s) => (/^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);
const UNLESS = 'unless the declaration or bylaws say otherwise';
const may = (/** @type {string} */ cite, where = '') => `${cite} says the association may bid at the foreclosure sale and then hold, lease or sell the home, ${UNLESS}${where ? ` (${where})` : ''}.`;

/** 协会能不能自己出价：只收读到原句的。 @type {Record<string, string>} */
export const BID_LAW = {
  Alabama: may('Ala. Code §35-8-17', 'older condominium act'),
  Alaska: may('Alaska Stat. §34.07.240', 'older condominium act'),
  Connecticut: may('Conn. Gen. Stat. §47-77', 'older condominium act'),
  Delaware: '25 Del. C. §2236 (Unit Property Act) lets the council purchase the unit at a sheriff\'s sale when a majority of the council members vote for it.',
  'District of Columbia': 'D.C. Code §42-1903.13(d) lets the executive board purchase the unit for the association at a foreclosure sale, unless the condominium instruments say otherwise.',
  Florida: 'Florida Statutes §718.116(6)(d) (condominiums) and §720.3085(1)(f) (homeowners\' associations) let the association purchase at the foreclosure sale and then hold, lease or sell the home.',
  Georgia: may('O.C.G.A. §44-3-109 (condominiums) and §44-3-232 (property owners\' associations)'),
  Hawaii: 'HRS §514B-146 (condominiums) and §421J-10.5 (planned communities) let the board bid for the association at the foreclosure sale.',
  Idaho: may('Idaho Code §55-1518', 'condominiums'),
  Illinois: may('765 ILCS 605/9', 'condominiums'),
  Indiana: may('Ind. Code §32-25-6-3', 'condominiums'),
  Iowa: may('Iowa Code §499B.17', 'condominiums'),
  Kansas: may('K.S.A. §58-3123 (apartment ownership) and §58-3710 (townhouses)'),
  Kentucky: may('KRS §381.883', 'older condominium act'),
  Maine: may('33 M.R.S. §581', 'older condominium act'),
  Michigan: may('MCL §559.208(4)', 'condominiums'),
  Minnesota: 'Under Minn. Stat. §515B.3-116, an owner has six months from the sale to redeem, or a shorter period the law allows, and the amount of the association\'s lien counts as adequate consideration for the home whatever the home is worth.',
  Mississippi: may('Miss. Code §89-9-21', 'condominiums'),
  Missouri: may('Mo. Rev. Stat. §448.080', 'older condominium act'),
  Montana: may('Mont. Code §70-23-609', 'condominiums'),
  Nevada: 'NRS §116.31164(7) bars directors, the community manager, the collection agency, attorneys in the case and their close relatives from buying at the association\'s sale.',
  'New Hampshire': may('RSA §479-A:22', 'older condominium act'),
  'New Jersey': may('N.J.S.A. §46:8B-22 (condominiums) and §45:22A-44.1'),
  'New Mexico': may('NMSA §47-7-24', 'older condominium act'),
  'New York': may('Real Property Law §339-aa', 'condominiums'),
  'North Carolina': 'N.C.G.S. §47C-3-116 (condominiums) and §47F-3-116 (planned communities) let the association bid unless its documents prohibit it. If it is the high bidder in a sale under that section, it pays the costs of the sale and applies what the owner owes as a credit instead of paying the bid in full.',
  Ohio: 'Ohio Rev. Code §5311.18 (condominiums) and §5312.12 (planned communities) let the association, or an agent the board authorizes, purchase at the foreclosure sale unless its documents prohibit it.',
  Oklahoma: may('60 O.S. §524', 'condominiums'),
  Oregon: may('ORS §100.460', 'condominiums'),
  'Rhode Island': may('R.I. Gen. Laws §34-36-20', 'older condominium act'),
  'South Carolina': 'S.C. Code §27-31-210 (condominiums) lets the board bid at the foreclosure sale and then hold, lease or sell the home.',
  Texas: 'Texas Property Code §209.011 provides for an association that purchases at its own sale: the owner may still redeem, and rent the association collects before that is credited to what the owner owes.',
  Vermont: may('27 V.S.A. §1323', 'older condominium act'),
  Virginia: may('Virginia Code §55.1-1966 (condominiums) and §55.1-1833 (property owners\' associations)'),
  Washington: 'RCW §64.34.364 (condominiums) and §64.90.485 (common interest communities) let the association purchase at the foreclosure sale and then hold, lease or sell the home.',
  Wisconsin: may('Wis. Stat. §703.165', 'condominiums'),
};
/** 谁不许买：只有这几州读到了原句。 @type {Record<string, string>} */
export const NO_INSIDERS = {
  Colorado: 'C.R.S. §38-33.3-316(12) bars directors, employees of the management company or the association\'s law firm, and their immediate family from purchasing the home.',
  Florida: 'In a condominium, §718.111(9) bars a director, manager or management company from purchasing it.',
};

/** @typedef {{ saleDate?: string, salePlace?: string, unit?: string, owed?: string, condition?: string, asked?: string, noMortgage?: boolean, maxBid?: string, attends?: string, state?: string, hoaName?: string, name?: string, role?: string, contact?: string, today?: string }} Sale */
const sign = (/** @type {Sale} */ { name = '', role = '', hoaName = '' }) => { const x = [[t(name), t(role)].filter(Boolean).join(', '), t(hoaName)].filter(Boolean); return x.length ? ['', ...x] : []; };
const sale = (/** @type {Sale} */ { unit = '', saleDate = '' }) => `the foreclosure sale${t(unit) ? ` of ${t(unit)}` : ''}${t(saleDate) ? ` on ${t(saleDate)}` : ''}`;

/** 给协会自己的律师：拍卖前必须有书面答复的几件事。 @param {Sale} a */
export function saleLawyerLetter(a) {
  const due = human(addDays(a.today || fineToday(), 3));
  const law = [BID_LAW[a.state ?? ''], NO_INSIDERS[a.state ?? '']].filter(Boolean).join(' ');
  return [
    `To the association's attorney${t(a.hoaName) ? `, ${t(a.hoaName)}` : ''}`,
    '',
    `The board needs written answers before ${sale(a)}, so it can vote on a bid.${t(a.asked) ? ` We asked before: ${low(t(a.asked))}.` : ''}`,
    ...(t(a.owed) ? [`Our figure for what is owed, with interest and legal fees, is ${t(a.owed)}.`] : []),
    ...(a.noMortgage ? ['We understand there is no mortgage on the home.'] : []),
    ...(t(a.condition) ? [`Condition of the home: ${low(t(a.condition))}.`] : []),
    '',
    `Please reply by ${due}, or before the sale if that is sooner:`,
    '1. Can the association bid what it is owed as a credit, without paying that amount in cash? What would it have to pay in cash that day, and to whom?',
    '2. What is the exact total through the sale date, which part of it can count toward our bid, and what goes above it?',
    '3. Who bids for us, and what signed authorization do you or the officer holding the sale need from the board, and by when?',
    '4. What happens if nobody bids, us included? Can the sale be moved to a later date, and what would that cost?',
    '5. If someone else wins for less than we are owed, what is left of our claim, and against whom?',
    '6. Which taxes, liens or other claims stay on the home after the sale? Please send the title search.',
    '7. How long can the owner redeem? Until then, who may enter, insure, heat and repair the home, and who pays the monthly assessments?',
    '8. Has the owner been told, at the address where they can actually be reached, that they can still pay, or sell the home themselves or through someone holding their power of attorney? If not, please send that now. Who receives any money left after the debts are paid?',
    '9. May the board pass on the official sale notice to all owners and to people who buy homes? We have a one-page draft and will send it to you to correct first.',
    ...(law ? ['', `${law} Please confirm whether this applies to our community.`] : []),
    '',
    'No director, manager or relative of theirs should buy this home. If you see any conflict, please tell the board now.',
    '',
    'If you cannot answer in time, please tell us today, so that the board can ask for a later date or for another attorney to cover the sale.',
    ...sign(a),
  ].join('\n');
}

/** 给业主和买房的人的一页：只写公告里公开的事，不写是谁、为什么。 @param {Sale} a */
export function saleNoticePage(a) {
  return [
    `A home${t(a.hoaName) ? ` in ${t(a.hoaName)}` : ' in our community'} will be sold at a public foreclosure sale. If you know someone who buys homes, please pass this on.`,
    '',
    ...(t(a.unit) ? [`Home: ${t(a.unit)}`] : []),
    ...(t(a.saleDate) ? [`Date: ${t(a.saleDate)}`] : []),
    ...(t(a.salePlace) ? [`Place: ${t(a.salePlace)}`] : []),
    ...(t(a.saleDate) && t(a.salePlace) ? [] : [`${t(a.saleDate) ? 'Place' : t(a.salePlace) ? 'Date' : 'Date and place'}: see the official notice of sale.`]),
    ...(t(a.condition) ? [`Condition, as far as the board knows: ${low(t(a.condition))}. It is sold as it is.`] : []),
    '',
    'Before you bid:',
    '1. Read the official notice of sale. If it differs from this page, the notice is right. Ask the office holding the sale how to pay, and whether the date still stands.',
    '2. Check the title, unpaid taxes and other claims yourself, or with a lawyer.',
    '3. Ask how long the owner can redeem the home after the sale, and when a buyer may enter.',
    '4. The buyer becomes a member of the association, with monthly assessments and community rules.',
    '',
    'The board does not run the sale, cannot show the home, and cannot advise bidders. Please do not contact the owner or go onto the property.',
    ...(t(a.contact) ? ['', `Questions about the community itself: ${t(a.contact)}`] : []),
    ...sign(a),
  ].join('\n');
}

/** 给各位董事：一次表决，出价上限、谁去、花哪笔钱、之后卖掉。 @param {Sale} a */
export function saleBidMotion(a) {
  return [
    'To the directors:',
    '',
    `Please vote before ${sale(a)}. If nobody has authority to bid for the association, the sale can end with no buyer.`,
    '',
    'Motion:',
    `1. The association may bid up to ${t(a.maxBid) || 'the amount it is owed on the sale date, as confirmed by its attorney'}, as a credit against what it is owed where the attorney confirms that is allowed. No bid that needs more cash than the costs of the sale without another vote.`,
    `2. ${t(a.attends) || 'The association\'s attorney'} bids for the association, with this signed motion as authorization.`,
    '3. If another bidder goes higher, we stop. What the association receives goes back to the account that covered the unpaid assessments.',
    '4. If the association wins, the board insures the home from that day, stops any leak or damage that threatens the homes next door as far as the attorney says we may enter, and gets two repair prices and a broker\'s estimate, as is and repaired.',
    '5. When the redemption period is over and the title is clear, the board votes on selling the home at market price. Repairs, taxes and assessments are paid first, the rest returns to reserves, and owners receive the figures.',
    '6. No director, manager or relative of theirs bids or buys, now or in the resale. Anyone with a connection says so and does not vote.',
    '',
    ...(t(a.owed) ? [`Owed, with interest and legal fees: ${t(a.owed)}.`] : []),
    ...(a.noMortgage ? ['Mortgage: none that we know of; the attorney is to confirm with a title search.'] : []),
    ...(t(a.condition) ? [`Condition: ${low(t(a.condition))}.`] : []),
    'Compare the bid with what the home would bring as it stands, less repairs, unpaid taxes and the months until it can be sold.',
    '',
    'Please answer yes or no to the motion, and record the vote in the minutes. Discuss the owner\'s account only where your state and documents allow it to be private.',
    ...sign(a),
  ].join('\n');
}
