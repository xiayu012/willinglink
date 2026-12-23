// 业主欠会费，协会转律师、转催收或主张费用之前，必须先寄给他的那封书面通知（2026-12-23，读帖 r/HOA 14shrmz：
// 波士顿三户公寓，一户不付屋顶摊派和两个月会费，不回任何消息；原来网站只会写一封客气的提醒，写完就没有下文）。
// 56 个辖区的结论在 law-sweeps/dues-notice-before-collection.mjs。这里只收“寄给业主本人、我们这封信写得出来”的：
// 寄法、几天、信里必须有什么。只在上留置权或止赎前才要寄的那种通知（加州、华州、弗吉尼亚等）各有固定格式，
// 不拿这封信顶替，页面上照直说 later 那一句。
import { human } from './dates.mjs';

const CERT = 'certified mail with a return receipt';
const FIRST = 'first-class mail';

const florida = (cite, later) => ({
  cite, days: 30, mail: FIRST,
  says: () => ['NOTICE OF LATE ASSESSMENT', 'This letter is the association\'s notice that it intends to take further collection action no sooner than 30 days after the date of this letter, unless you pay the amount above in full. No attorney fees are being charged for it now.'],
  board: 'Send it to the owner\'s last address in your records and also to the unit or parcel if that is different. Without this notice the association may not make the owner pay attorney fees. Show late fees and interest on their own lines.',
  later,
});
const arizona = (cite) => ({
  cite, days: 30, mail: CERT,
  // 条文规定的原句，要大写或加粗。
  says: () => ['YOUR ACCOUNT IS DELINQUENT. IF YOU DO NOT BRING YOUR ACCOUNT CURRENT OR MAKE ARRANGEMENTS THAT ARE APPROVED BY THE ASSOCIATION TO BRING YOUR ACCOUNT CURRENT WITHIN THIRTY DAYS AFTER THE DATE OF THIS NOTICE, YOUR ACCOUNT WILL BE TURNED OVER FOR FURTHER COLLECTION PROCEEDINGS. SUCH COLLECTION PROCEEDINGS COULD INCLUDE BRINGING A FORECLOSURE ACTION AGAINST YOUR PROPERTY.'],
  board: 'It must go out at least 30 days before you turn the account over to an attorney or an outside collection agency. Give the name and phone or email of the person to contact about payment.',
});
const carolina = (cite) => ({
  cite, days: 15, mail: FIRST,
  says: (by) => [`If you pay the full balance by ${by}, you will owe no attorney fees or court costs. You may also contact the person named below to discuss a payment schedule.`],
  board: 'The association can ask for its attorney fees only after this notice. Send it to the home and, if different, to the owner\'s address in your records and in the county tax records. Give the contact person\'s name and phone number.',
});
const colorado = {
  cite: 'C.R.S. §38-33.3-209.5', days: 30, mail: CERT,
  says: (by) => [
    `You may be able to pay under a payment plan (C.R.S. §38-33.3-316.3). To set one up, or to get a copy of your ledger, contact the person named below. The ledger is sent within seven business days after you ask.`,
    `Action is needed to cure this. If it is not cured by ${by}, the account may be turned over to a collection agency, a lawsuit may be filed against you, a lien may be filed and foreclosed, and your home could be sold at auction to pay the debt, which could cost you some or all of your equity.`,
    'Free information about collections and foreclosure by associations is online at the Colorado HOA Information and Resource Center. The website of the Colorado Department of Local Affairs links to federal information about credit counseling before foreclosure.',
  ],
  board: 'It must go out before the account goes to a collection agency or an attorney. Attach the ledger that shows how the total was reached.',
};
const nevada = {
  cite: 'NRS §116.31162(4)', days: 30, mail: '',
  says: (by) => [`You have the right to contest this at a hearing before the board. To ask for one, write to us by ${by}. A proposed repayment plan and a schedule of the fees that may be charged if this is not paid are attached.`],
  board: 'Send it no earlier than 60 days after the amount became past due. Attach a proposed repayment plan and the schedule of collection fees, and add how a hearing works. Take no other collection step for 30 days. NRS 116.311625 and 116.311627 add steps to complete first, so read them before you send this.',
};
const minnesota = {
  cite: 'Minnesota Statutes §515B.3-115(k)', days: 30, mail: '',
  says: () => [],
  board: 'For communities created before August 1, 2010: your collection policy must give the owner three separate notices before the account goes to a law firm or a collection agency, and at least one must go by certified mail. Count this as one of them. Read your own policy first.',
};
const sixty = (cite, lender) => ({
  cite, days: 30, mail: `${lender === 'recorded' ? CERT : 'certified mail'} and ${FIRST}`, lender,
  says: () => ['Part of this amount has been unpaid for at least sixty days.'],
  board: `Once any part is 60 days late, the law tells the association to send the owner a notice of the amount by both kinds of mail. If that day has not come yet, send this now and send it again then.`,
});

/** @type {Record<string, { hoa?: any, condo?: any }>} */
export const DUES_RULES = {
  Arizona: { hoa: arizona('A.R.S. §33-1807(L)'), condo: arizona('A.R.S. §33-1256(L)') },
  Colorado: { hoa: colorado, condo: colorado },
  Florida: {
    hoa: florida('Fla. Stat. §720.3085(3)(d)', 'A lien needs its own demand first, with 45 days to pay (Fla. Stat. §720.3085(4)).'),
    condo: florida('Fla. Stat. §718.121(5)', 'A lien needs its own notice of intent first, 45 days before (Fla. Stat. §718.121(6)).'),
  },
  Georgia: { hoa: {
    cite: 'O.C.G.A. §44-3-235(d)', days: 35, mail: 'certified mail or statutory overnight delivery',
    says: () => ['You have 30 days from the day you receive this notice to pay before the association may seek attorney fees.'],
    board: 'The association can collect attorney fees only after this notice. This law covers communities that chose the Georgia Property Owners\' Association Act: check your declaration.',
  } },
  Louisiana: { hoa: {
    cite: 'La. R.S. 9:1146', days: 30, mail: '',
    says: () => ['This is the association\'s written demand for the past due amount. You have thirty days after it to pay.'],
    board: 'Mail it to the address the owner gave you. After the 30 days the association may file a sworn statement of privilege (a lien) in the parish records.',
  } },
  Massachusetts: { condo: sixty('M.G.L. c. 183A, §6(c)', 'told') },
  Minnesota: { hoa: minnesota, condo: minnesota },
  Nevada: { hoa: nevada, condo: nevada },
  'North Carolina': { hoa: carolina('N.C. Gen. Stat. §47F-3-116'), condo: carolina('N.C. Gen. Stat. §47C-3-116') },
  'Rhode Island': { condo: sixty('R.I. Gen. Laws §34-36.1-3.16(b)(4)', 'recorded') },
  Texas: { hoa: {
    cite: 'Texas Property Code §209.0064', days: 45, mail: 'certified mail',
    says: (by) => [`You have until ${by} to cure this before any further collection step. You can avoid having the account turned over to a collection agent by paying the total above or by asking us for a payment plan.`],
    board: 'The owner cannot be charged a collection agent\'s fees without this notice. List each unpaid amount and the total. Say which payment plan your guidelines offer (§209.0062).',
  } },
};

/** @param {string} state @param {string} [kind] */
export const duesRule = (state, kind = 'hoa') => DUES_RULES[state]?.[kind === 'condo' ? 'condo' : 'hoa'] ?? null;

/** 只在上留置权或止赎之前要的另一封通知：照直说这封信不是那一封。 */
const LATER = {
  Alabama: ['hoa'], California: ['hoa', 'condo'], Connecticut: ['hoa', 'condo'], 'District of Columbia': ['condo'], Hawaii: ['hoa', 'condo'], Illinois: ['condo'], Michigan: ['condo'],
  Utah: ['hoa', 'condo'], Virginia: ['hoa', 'condo'], Washington: ['hoa', 'condo'], 'West Virginia': ['hoa', 'condo'], Wisconsin: ['condo'],
};

/** 寄之前董事会要知道的几句。 @param {string} state @param {string} [kind] @returns {string[]} */
export function duesNotes(state, kind = 'hoa') {
  const r = duesRule(state, kind);
  if (r) return [`${r.cite}${r.mail ? `: send it by ${r.mail}` : ''}.`, r.board, ...(r.later ? [r.later] : [])];
  if (LATER[state]?.includes(kind)) return [`${state} requires a separate notice in its own form before a lien, a foreclosure or an action for possession. This letter does not replace it, so have a lawyer prepare that one.`];
  return [];
}

/** @param {string} state @param {string} kind @param {string} byYmd @param {boolean} [late60] */
export const duesLawLines = (state, kind, byYmd, late60 = false) => {
  const r = duesRule(state, kind);
  // 麻州、罗德岛的通知从欠满 60 天算起：没勾满 60 天就不写那句，也不引那条。
  if (!r || (r.lender && !late60)) return [];
  const lines = r.says(human(byYmd));
  return lines.length ? [...lines, `This notice is given under ${r.cite}.`] : [];
};
