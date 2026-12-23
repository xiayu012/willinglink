// 协会的保险赔了，协会那份保单的自付额要业主出（2026-12-23，r/HOA 1imphp6：得州 24 户公寓的房东，租客的蜡烛失火，只烧了自己这一户，约 3 万美元；
// 物业约他第二天通电话，多半要他出协会保单的 5000 美元自付额；他自己的保单自付额 1000 美元；他想知道能不能让租客的保险出）。
//
// 协会不一定在占便宜：火从哪一户起，很多小区文件和有的州法就让那一户出。所以信不说“我不付”，只要三样：凭哪一条、实际扣了多少、写给我的保险公司能用的一张纸。
// 钱多半不必业主自己掏：自己的保单可能赔这一笔（房屋本身或“摊派损失”那一项），租客的租客保险可能两边的自付额都赔。先付了再问，保险公司可能不认。
// 修房子不等这件事：谁出自付额可以边修边谈，这一条放第一。
// 三封信：董事会；业主自己的保险公司（第二封）；租客（页面上选“给租客”）。给租客的只要保单号和报案，不说是他的错，也不碰押金。
// 56 个辖区读过，见 law-sweeps/association-deductible.mjs。law 写进给董事会的信；can 是本州让协会向业主收的那一面，只在步骤里告诉业主本人，不替他写进信里，免得他白争。
import { human, onWhen } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';

export const BASIS_DAYS = 14;
export const TENANT_DAYS = 7;

/** condo：只管公寓的法。 @typedef {{ condo?: boolean, law?: string, can?: string }} DeductibleLaw */
const HEARING_THREE = (/** @type {string} */ cite) => ({
  condo: true,
  law: `Under ${cite}, the board may pay the deductible as a common expense, assess it against the owners who caused the damage or from whose units it originated, but only after notice and an opportunity for a hearing, or require the owners of the affected units to pay it. Please tell me which of these the board chose, when it voted, and why.`,
  can: 'Your state lets the board choose: pay it from shared funds, charge the owner whose unit the damage started in after notice and a hearing, or have the owners of the damaged units pay.',
});

/** @type {Record<string, DeductibleLaw>} */
export const DEDUCTIBLE_LAW = {
  Alabama: { condo: true, law: 'Under Ala. Code §35-8A-313(j), unless the declaration provides otherwise, the association pays any cost above the insurance money, including any deductible, as a common expense.' },
  Arizona: { condo: true, law: "Under A.R.S. §33-1253(K), the association must inform each unit owner every year in writing of the owner's responsibility for the association's insurance deductibles and of the amount of each deductible. Please send me the notices for this year and last year." },
  Colorado: { can: 'Colorado lets an association that settles a property claim charge the deductible to an owner who negligently caused the loss, or who benefits from the repair (C.R.S. 38-33.3-313(6)).' },
  Connecticut: {
    law: "Under Conn. Gen. Stat. §47-255(h)(1), the cost of repair above the insurance money is a common expense, including when it comes from a deductible. Under §47-257(e), the association may charge it to one unit only for willful misconduct, gross negligence, or failure to follow a written maintenance standard, and only after notice and hearing.",
    can: 'In Connecticut the association can charge one unit only for willful misconduct, gross negligence or ignoring a written maintenance standard, after a hearing. That includes what a tenant or guest did.',
  },
  'District of Columbia': {
    condo: true,
    law: 'Under D.C. Code §42-1904.01(j), where the bylaws are silent and the cause started in a unit, that owner can be charged no more than $5,000, and only if the association gave owners notice of this responsibility before the damage happened. Please send me that notice and its date.',
    can: 'In D.C. the bylaws decide first. If they are silent and it started in your unit, you can owe up to $5,000, but only if owners were told of this before the damage.',
  },
  Florida: {
    condo: true,
    law: "Under Fla. Stat. §718.111(11)(j), deductibles under the association's property insurance are a common expense of the condominium. The exception covers damage caused by intentional conduct, negligence, or failure to follow the declaration or rules. If the board relies on that exception, please state the facts and who found them.",
    can: 'In Florida the deductible is a shared cost unless you, your family, tenant or guest caused the damage on purpose, by negligence or by breaking the rules. Then the cost can be yours.',
  },
  Georgia: {
    condo: true,
    law: 'Under O.C.G.A. §44-3-94, the association may divide a reasonable deductible with the affected owners only to the extent the condominium instruments provide for it, and no single owner can be charged more than $5,000 per loss.',
    can: 'In Georgia your share cannot be more than $5,000 per loss, and only if the condominium documents allow it.',
  },
  Hawaii: HEARING_THREE('HRS §514B-143(d)'),
  Illinois: HEARING_THREE('765 ILCS 605/12(c)'),
  Louisiana: { condo: true, can: "Louisiana law does not stop an association from asking a negligent owner for its deductible (R.S. 9:1123.112(C))." },
  Maryland: {
    condo: true,
    law: 'Under Md. Code, Real Prop. §11-114(g)(2), an owner can be responsible for the deductible only when the cause of the damage originated in that unit, and for no more than $10,000. Anything above that is a common expense. The council of unit owners must also inform each owner every year in writing of this responsibility and of the amount of the deductible. Please send me the latest notice.',
    can: 'In Maryland, if the cause started in your unit, you can owe up to $10,000 of the deductible. If it started in the common elements, it is a shared cost.',
  },
  Minnesota: {
    law: 'Under Minn. Stat. §515B.3-113(b), the association may pay the deductible as a common expense, assess it against the affected units in any reasonable manner, or have their owners pay it directly. Please tell me which of these the board chose, when it voted, and why.',
    can: 'In Minnesota the board chooses: a shared cost, or the owners of the affected units.',
  },
  Oregon: {
    law: "In Oregon the declaration or bylaws must say who pays the deductible, or allow the board to decide it by resolution (ORS §100.435(6) for older condominiums, §94.676(1) for older planned communities). A resolution under those sections must say when an owner is charged and how the amount is divided. Please send me the resolution and its date.",
  },
  Pennsylvania: {
    law: 'Under Pennsylvania law, a loss that falls within the deductible is levied by the executive board under the section on assessments for common expenses (68 Pa.C.S. §3312(i) for condominiums, §5312(j) for planned communities). Please tell me which paragraph of that section the board relies on to charge one owner.',
  },
  Texas: {
    condo: true,
    law: 'Under Tex. Prop. Code §82.111(k), if the dedicatory instruments are silent, the board must determine by resolution who pays the deductible, and if it does not approve a resolution the cost is a common expense. If the board relies on another part of §82.111, please quote it and state the facts.',
    can: 'In Texas a condo association may charge the deductible to an owner when the damage was due wholly or partly to that owner or a guest or invitee of the owner (Property Code 82.111(l)). If it started with you or your tenant, expect to owe it, and put your effort into getting insurance to pay.',
  },
  Utah: {
    law: "In Utah an owner's share of the deductible is limited to that home's percentage of the total damage (Utah Code §57-8-43(9)(g) for condominiums, §57-8a-405(7) for other associations). The association must also give each owner notice of this obligation and of any change in the deductible. Please send me that notice and show how my percentage was worked out.",
    can: "In Utah the owner of a damaged home does owe a share of the association's deductible, by its percentage of the damage, whoever was at fault. Your own policy's building coverage (coverage A) applies to it, so claim there.",
  },
  Washington: {
    law: 'Under RCW §64.90.480(6) and (7), the association may charge its uninsured expense, including a deductible, to one unit for willful misconduct or gross negligence, or for ordinary negligence if the declaration says so, and only after notice and an opportunity for a hearing. Under §64.90.480(8), a loss smaller than the deductible can be charged to the damaged unit only if the declaration says so.',
    can: 'In Washington the declaration matters most: it decides whether ordinary carelessness, or a loss smaller than the deductible, can be charged to one unit.',
  },
};

const t = (/** @type {unknown} */ x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.\s]+$/, '');
const cap = (/** @type {string} */ x) => x.charAt(0).toUpperCase() + x.slice(1);
const mid = (/** @type {unknown} */ x) => t(x).replace(/^(Our|My|The|An?|Their|It|They|He|She|We)\b/, (w) => w.toLowerCase());
const sign = (/** @type {string[]} */ ...xs) => { const s = xs.map(t).filter(Boolean); return s.length ? ['', ...s] : []; };
/** 说了日期就放在后面；事情本身照他的话。 */
const event = (/** @type {any} */ { happened, when }) => (t(happened) ? `${cap(t(happened))}${onWhen(when)}.` : `My home was damaged${onWhen(when)}.`);

/** 写进信里的本州一段；只管公寓的法，又没说是公寓时，前面加“如果是公寓”。 */
export function deductibleLawLine(state = '', condo = false) {
  const s = DEDUCTIBLE_LAW[state];
  if (!s?.law) return '';
  return s.condo && !condo ? `If our community is a condominium: ${s.law}` : s.law;
}

/** 给董事会和物业。 @param {any} a */
export function deductibleToBoard({ state = '', condo = false, happened = '', when = '', amount = '', said = '', waiting = false, shared = false, billed = false, noPolicy = false, hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = human(addDays(today, BASIS_DAYS));
  const law = deductibleLawLine(state, condo);
  const sum = t(amount);
  let n = 0;
  const ask = (/** @type {string} */ x) => `${++n}. ${x}`;
  return [
    `To the Board of Directors and the manager${t(hoaName) ? `, ${t(hoaName)}` : ''}`, '',
    event({ happened, when }),
    `${billed ? "I have been charged for" : "I understand I may be asked to pay"} the deductible on the association's insurance policy${sum ? `, ${sum}` : ''}.${t(said) ? ` What I have been told: ${mid(said)}.` : ''}`,
    'I want this settled quickly and paid by the right party. For that I need the basis in writing.',
    '', 'Repairs first:',
    ask(`${waiting ? 'The repairs are waiting. Please start' : 'Please go ahead with'} the repairs the association is responsible for now. Who pays the deductible can be settled while the work goes on. Send me the claim number, the adjuster's name and the date work starts.`),
    '', `Then, by ${due}:`,
    ask('Quote the section of the declaration or bylaws, or send the dated board resolution, that says who pays this deductible. If there is none, confirm that the association will pay it as a shared cost.'),
    ask("Send me the policy page that shows the deductible, and the insurer's statement of loss that shows the amount it actually subtracted for this claim."),
    ...(shared ? [ask('More than one home or area was damaged. Show how the deductible was divided among them.')] : []),
    ask(noPolicy
      ? 'If the board decides that I owe it, send me a dated letter with the amount and the basis, and the payment plan it can offer.'
      : 'If the board decides that I owe it, send me a dated letter with the amount, the basis and the date of the loss. My own insurer may pay this, and it needs that letter to decide.'),
    ask(`${billed ? 'Put the charge on hold, without late fees or collection steps,' : 'Do not add the amount to my account'} until I have these papers and any notice and hearing that our documents or state law require.`),
    ...(law ? ['', law] : []),
    '', `I will keep paying my regular assessments. If the deductible is ${billed ? 'collected' : 'charged'} without these papers, I will dispute the charge in writing and ask for a hearing and for the claim records.`,
    '', 'Please reply to this email.', ...sign(name, home),
  ].join('\n');
}

/** 第二封：业主自己的保险公司。没有自己保险的不出。 @param {any} a */
export function deductibleToOwnInsurer({ happened = '', when = '', amount = '', claim = '', ownDeductible = '', tenant = false, noPolicy = false, hoaName = '', name = '', home = '' }) {
  if (noPolicy) return null;
  let n = 0;
  const ask = (/** @type {string} */ x) => `${++n}. ${x}`;
  return [
    'To the claims department', '',
    `${t(claim) ? `This is about my claim ${t(claim)}. ` : ''}${event({ happened, when })}`,
    `${t(hoaName) || 'The homeowners association'} has its own insurance policy on the building, and I may have to pay that policy's deductible${t(amount) ? `, ${t(amount)}` : ''}. ${t(claim) ? 'Please add this to my claim.' : 'Please add this to my claim, or open one if none is open.'}`,
    '', 'Please tell me in writing:',
    ask("Whether my policy pays the association's deductible, and under which part: the building coverage, the loss assessment coverage, or another. Include the limit of that part."),
    ask(`Whether my own deductible${t(ownDeductible) ? ` of ${t(ownDeductible)}` : ''} applies once to the whole event, and not again to this amount.`),
    ask('What you need from the association. I have asked it for the section or resolution it relies on, the policy page and a dated letter with the amount. Please also contact its insurer directly about which policy pays first.'),
    ...(tenant ? [ask("Whether you will ask my tenant or the tenant's renters insurer to pay this back, and whether you will include both deductibles. If you will not, tell me that I am free to ask for them myself.")] : []),
    ask('Whether I should wait for your answer before I pay or sign anything. I do not want a payment to hurt this claim.'),
    ...sign(name, home),
  ].join('\n');
}

/** 给租客：只要保险公司、保单号和报案，不说谁的错。 @param {any} a */
export function deductibleToTenant({ happened = '', when = '', amount = '', ownDeductible = '', tenantName = '', name = '', home = '', today = fineToday() }) {
  const costs = [t(amount) ? `the deductible on the association's policy, ${t(amount)}` : "the deductible on the association's policy", t(ownDeductible) ? `the deductible on my policy, ${t(ownDeductible)}` : ''].filter(Boolean);
  return [
    `Hello${t(tenantName) ? ` ${t(tenantName)}` : ''},`, '',
    `This is about what happened at the home you rent from me. ${event({ happened, when })}`,
    `Several insurance companies are sorting out who pays. Part of the cost may not be covered by mine: ${costs.join(', and ')}. If you have renters insurance, its liability coverage may pay this so that neither of us has to.`,
    '', `Please do two things by ${human(addDays(today, TENANT_DAYS))}:`,
    '1. Report what happened to your renters insurance company now, even if you are not sure it is covered. A late report can cost you the coverage. Forward this email to them.',
    '2. Send me the company name, your policy number and the claim number. If you have no renters insurance, tell me that.',
    '', 'You do not have to say who was at fault. The insurance companies look at that. Please keep any photos, receipts and messages about it.',
    'This email is only about the insurance. It does not change your rent or your deposit.',
    ...sign(name, home),
  ].join('\n');
}
