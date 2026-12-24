// 公寓漏水、火灾之后，协会必须投保的部分由协会尽快修（2026-12-23）。起因两帖：r/HOA 1pcf8kk（乔治亚高层，隔壁墙里漏水泡坏地板，五个月后才发现），
// r/fuckHOA bx25n1（九月漏水、十月被淹，物业两次写“月底前开工”，九个月没动；他自己的保险也在等协会给日期）。
// 56 个辖区逐个读过，结论在 law-sweeps.mjs；这里只收读到原句的，每州照自己的条文写：有的管全部必须投保的部分，有的只管公共部分，有的只说保险金必须拿去修。
// 只在“公寓”加“突然的损坏”（漏水、水淹、火、风暴）时用：独栋小区的房子多半是业主自己投保，慢慢烂掉的也不归这条管。
// 不断言协会违法：条文管不管这栋楼要看建成年份和协会必须投保的范围，所以段末总留一句“不适用请书面说明”。
import { human } from './dates.mjs';
import { fineToday } from './fine-dispute.mjs';

// kind：prompt 必须尽快修；repair 必须修，条文没写快慢；proceeds 只规定保险金要用来修；fire 只在火灾时规定保险金要用来重建。
/** @typedef {{ kind: 'prompt' | 'repair' | 'proceeds' | 'fire', cite: string, law: string }} LossLaw */

const EVERY = '80 percent of the unit owners, including every owner whose unit or limited common element would not be rebuilt, vote not to rebuild';
const COMMON = ' The cost above the insurance money and reserves is a common expense.';
/** 统一公寓法一类：同一句话，各州只有投票比例、尾句和旧法不同。cost 只在读到那一句的州写。 */
const prompt = (cite, { vote = EVERY, cost = '', old = '' } = {}) => ({
  kind: 'prompt', cite,
  law: `Under ${cite}, any part of the condominium that the association is required to insure must, if damaged or destroyed, be repaired or replaced promptly by the association. The only exceptions are that the condominium is terminated, that the repair would be illegal under a health or safety law, or that ${vote}.${cost}${old ? ` For a condominium created under the older act, ${old} also requires prompt repair.` : ''}`,
});
/** 不限“必须投保的部分”，凡是损坏都由协会尽快修的写法。 */
const anyPart = (cite, cost) => ({
  kind: 'prompt', cite,
  law: `Under ${cite}, any part of the condominium that is damaged or destroyed must be repaired or replaced promptly by the association. The only exceptions are that the condominium is terminated, that the repair would be illegal under a health or safety law, or that ${EVERY}.${cost}`,
});

/** @type {Record<string, LossLaw>} */
const STATES = /** @type {any} */ ({
  Alabama: prompt('Ala. Code §35-8A-313(h)', { cost: COMMON }),
  Alaska: prompt('AS §34.08.440(h)'),
  Arizona: prompt('A.R.S. §33-1253(I)', { cost: COMMON }),
  Colorado: prompt('C.R.S. §38-33.3-313(9)', { vote: '67 percent of the unit owners, including every owner whose unit or limited common element would not be rebuilt, vote not to rebuild (one more applies only before the developer sells the first unit)' }),
  Connecticut: prompt('Conn. Gen. Stat. §47-255(h)', { cost: COMMON, old: '§47-84(a)' }),
  Delaware: prompt('25 Del. C. §81-313(h)', { old: '25 Del. C. §2239' }),
  'District of Columbia': prompt('D.C. Code §42-1904.01(i)', { cost: COMMON }),
  Kentucky: prompt('KRS §381.9187(6)(a)', { cost: COMMON }),
  Louisiana: prompt('La. R.S. §9:1123.112(G)', { vote: '80 percent of the unit owners, or another percentage set in the declaration, vote not to rebuild', cost: COMMON }),
  Maine: prompt('33 M.R.S. §1603-113', { cost: COMMON }),
  Missouri: prompt('Mo. Rev. Stat. §448.3-113(8)', { cost: COMMON }),
  Nebraska: prompt('Neb. Rev. Stat. §76-871(h)', { cost: COMMON }),
  Nevada: prompt('NRS §116.31135'),
  'New Mexico': prompt('N.M. Stat. §47-7C-13(H)', { cost: COMMON }),
  'North Carolina': prompt('N.C. Gen. Stat. §47C-3-113(h)', { cost: COMMON, old: '§47A-25' }),
  'Rhode Island': prompt('R.I. Gen. Laws §34-36.1-3.13(h)', { vote: '80 percent of the unit owners, including every owner whose unit or limited common element would not be rebuilt, vote not to rebuild', cost: ' The cost above the insurance money is a common expense unless the declaration or bylaws say otherwise.' }),
  Tennessee: prompt('Tenn. Code §66-27-413(h)', { vote: '80 percent of the unit owners, together with 80 percent of the owners whose limited common elements would not be rebuilt, vote not to rebuild', cost: COMMON }),
  Texas: prompt('Tex. Prop. Code §82.111(i)', { vote: 'at least 80 percent of the unit owners vote not to rebuild' }),
  Vermont: prompt('27A V.S.A. §3-113(h)', { vote: '80 percent or more of the unit owners, including the owners affected, vote not to rebuild' }),
  Washington: prompt('RCW §64.90.470(8)', { cost: ' The cost above the insurance money is a common expense.', old: 'RCW §64.34.352(7)' }),
  'West Virginia': prompt('W. Va. Code §36B-3-113(h)', { cost: COMMON, old: '§36A-8-2' }),
  Pennsylvania: anyPart('68 Pa.C.S. §3312(g)', ''),
  'Northern Mariana Islands': anyPart('Public Law 3-86, §3-112(g)', COMMON),
  Maryland: {
    kind: 'prompt', cite: 'Md. Code, Real Prop. §11-114(g)',
    law: `Under Md. Code, Real Prop. §11-114(g), within the coverage the association must carry, any part of the common elements and of the units that is damaged or destroyed must be repaired or replaced promptly by the council of unit owners. Improvements added by owners are not included. The only exceptions are that the condominium is terminated, that the repair would be illegal under a health or safety law, or that ${EVERY}.`,
  },
  Minnesota: {
    kind: 'prompt', cite: 'Minn. Stat. §515B.3-113(h)',
    law: 'Under Minn. Stat. §515B.3-113(h), any part of the community damaged by a loss that the association\'s insurance covers must be promptly repaired or replaced by the association. The exceptions are termination with a vote not to repair, a repair that would be illegal under a health or safety law, or a vote not to rebuild by 80 percent of the unit owners that includes every owner and first mortgage holder of a unit that would not be rebuilt. For a condominium created under the older act, §515A.3-112(g) also requires prompt repair.',
  },
  'South Carolina': {
    kind: 'prompt', cite: 'S.C. Code §27-31-250(A)',
    law: 'Under S.C. Code §27-31-250(A), any part of the property that must be insured under §27-31-240 and is damaged or destroyed must be repaired or replaced promptly by the council of co-owners. The only exceptions are that the repair is illegal, or that 80 percent of the co-owners (or more, if the bylaws say so), including the owner of a unit that would not be rebuilt, vote not to rebuild. The cost above the insurance money and reserves is a common expense.',
  },
  'New York': {
    kind: 'prompt', cite: 'N.Y. Real Prop. Law §339-cc(1)',
    law: 'Under N.Y. Real Prop. Law §339-cc(1), damage to the building must be promptly repaired by the board of managers, using the insurance money, and any shortfall is a common expense. The exception is a building that is three-fourths or more destroyed or substantially damaged, when 75 percent of the unit owners do not resolve to rebuild.',
  },
  Oklahoma: {
    kind: 'prompt', cite: '60 O.S. §527',
    law: 'Under 60 O.S. §527, except as that section provides, damage to the building must be promptly repaired and restored by the manager or board of managers, using the insurance money on the building, and the unit owners are assessed for any shortfall.',
  },
  Ohio: {
    kind: 'prompt', cite: 'Ohio Rev. Code §5311.14(A)',
    law: 'Under Ohio Rev. Code §5311.14(A), unless the declaration provides otherwise, damage to any part of the common elements must be promptly repaired and restored by the board of directors. It is paid from the insurance money, and the balance is a common expense.',
  },
  Wisconsin: {
    kind: 'prompt', cite: 'Wis. Stat. §703.18(2)(a)',
    law: 'Under Wis. Stat. §703.18(2)(a), unless the declaration provides otherwise, when common elements are damaged the association must promptly undertake to repair or reconstruct them. The cost above the available insurance money is a common expense.',
  },
  Utah: {
    kind: 'prompt', cite: 'Utah Code §57-8-31',
    law: 'Under Utah Code §57-8-30, after a fire or other disaster, insurance money that is enough to reconstruct the building must be used for that. Under §57-8-31, unless the declaration or bylaws provide otherwise, if it is not enough, the damage must still be promptly repaired by the manager or management committee, and the unit owners are assessed for the shortfall. A different rule applies when three-fourths or more of the building is destroyed or substantially damaged.',
  },
  Florida: {
    kind: 'repair', cite: 'Fla. Stat. §718.111(11)(j)',
    law: 'Under Fla. Stat. §718.111(11)(j), any part of the condominium property that the association must insure and that is damaged by an insurable event must be reconstructed, repaired or replaced as necessary by the association as a common expense. The association\'s insurance does not cover floor, wall and ceiling coverings, appliances, cabinets or personal property inside the unit (§718.111(11)(f)).',
  },
  Georgia: {
    kind: 'repair', cite: 'O.C.G.A. §44-3-94',
    law: 'Under O.C.G.A. §44-3-94, unless the condominium instruments provide otherwise, when a unit is damaged by a casualty covered by the insurance the association must maintain, the association shall cause the unit to be restored. Under §44-3-107(a)(1), that insurance must cover, inside each unit, the drywall, floors and subfloors, wall, ceiling and floor coverings, plumbing and electrical lines, and built-in cabinets, of the type and quality first installed, regardless of who maintains them. If the instruments let the association pass on part of the deductible, §44-3-94 caps the share of any one owner at $5,000 per loss.',
  },
  Indiana: {
    kind: 'repair', cite: 'Ind. Code §32-25-8-10(a)',
    law: 'Under Ind. Code §32-25-8-10(a), after a fire or any other casualty or disaster, other than the complete destruction of all the buildings, the improvements shall be reconstructed and the insurance money shall be applied to that.',
  },
  'New Jersey': {
    kind: 'repair', cite: 'N.J.S.A. §46:8B-24(a)',
    law: 'Under N.J.S.A. §46:8B-24(a), damage to improvements on the condominium property or to the common elements that is covered by the insurance the association must maintain shall be repaired and restored by the association using the insurance money. The owners directly affected share any shortfall on an equitable basis. Other rules apply to a very large shortfall, to near-total destruction, or when 75 percent of the owners directly affected vote not to repair.',
  },
  Oregon: {
    kind: 'repair', cite: 'ORS §100.605(2)',
    law: 'Under ORS §100.605(2), unless the declaration or bylaws provide to the contrary, if all or part of the property is damaged or destroyed, the association of unit owners shall repair, reconstruct or rebuild it, unless 60 percent of the unit owners agree that it shall not.',
  },
  Massachusetts: {
    kind: 'repair', cite: 'M.G.L. c. 183A, §17(a)',
    law: 'Under M.G.L. c. 183A, §17(a), when a casualty loss is not more than ten percent of the value of the condominium, rebuilding of the common areas shall be carried out as the bylaws provide for repairs, using common funds, including the insurance money.',
  },
  Arkansas: {
    kind: 'proceeds', cite: 'Ark. Code §18-13-118(a)',
    law: 'Under Ark. Code §18-13-118(a), in case of fire or any other disaster, the insurance money shall be applied to reconstruct the building, unless more than two-thirds of it has to be rebuilt.',
  },
  Illinois: {
    kind: 'proceeds', cite: '765 ILCS 605/13',
    law: 'Under section 13 of the Illinois Condominium Property Act (765 ILCS 605/13), in case of fire or any other disaster, insurance money that is enough to reconstruct the building shall be applied to that reconstruction, which means restoring it to substantially the same condition as before.',
  },
  'New Hampshire': {
    kind: 'proceeds', cite: 'RSA §356-B:43, III',
    law: 'Under RSA §356-B:43, III, unless the unit owners vote to terminate the condominium, the money from the master casualty policy shall be used to repair, replace or restore the structure or common area damaged by casualty.',
  },
  'Puerto Rico': {
    kind: 'fire', cite: 'Act 129-2020, §63',
    law: 'Under section 63 of the Puerto Rico Condominium Act (Act 129-2020), in case of fire, the insurance indemnity shall be applied to reconstruct the building, unless more than three quarters of it has to be rebuilt.',
  },
});
export const LOSS_STATES = Object.keys(STATES);
/** @returns {LossLaw | null} */
export const lossLaw = (/** @type {string} */ state) => (Object.hasOwn(STATES, state) ? STATES[state] : null);

const t = (x) => String(x || '').trim().replace(/[.\s]+$/, '');
// 先去掉只是名字里带“火”“烟”“水”的东西（消防门、烟雾报警器、热水器坏了），再看有没有真的漏水、水淹、着火、风暴。
const NOT_LOSS = /\b(fire|smoke)[- ]?(alarms?|detectors?|doors?|lanes?|extinguishers?|escapes?|hydrants?|places?|pits?|codes?|marshal|department|dept|inspections?|stops?|panels?|pumps?|ants?)\b|\b(cigarette|cigar|marijuana|weed|cannabis|tobacco|second-?hand) smoke\b|\b(gas|oil|air|noise|light) leak\w*/gi;
const FIRE = /\bfires?\b|\bburn(ed|t)\b|\bsmoke\b|\bsoot\b/i;
const WATER = /\bleak\w*|\bflood\w*|\bburst\b|\bsoak\w*|\bwater[- ]?(damage\w*|stain\w*|intrusion|came|comes|coming|got|gets|is|was|has|pour\w*|ran|runs|running|drip\w*|seep\w*)\b|\brain (came|comes|coming|gets|got)\b|\bsprinkler (head|pipe|went|burst|discharg\w*)|\bsewage\b|\bbacked up\b|\bfrozen pipes?\b/i;
const STORM = /\b(storm|hurricane|tornado|hail|lightning|explosion)\w*/i;
/** 火灾、漏水或风暴造成的损坏；都不是就是空。 */
export function lossKind(...said) {
  const s = said.filter(Boolean).join(' ').replace(NOT_LOSS, ' ');
  // 填缝胶、勾缝、砂浆老化渗进来的水是维修没做好，不是保险承保的突发损失（2026-12-24 二十帖 1li6f3n：信里引了只管承保损失的 515B.3-113(h)）。
  return FIRE.test(s) ? 'fire' : WATER.test(s) && !/\b(caulk\w*|sealant|grout|mortar)\b/i.test(s) ? 'water' : STORM.test(s) ? 'storm' : '';
}

/** 信里的法律一段；这个州没有可引的条文、或条文只管火灾而这次不是，就是空数组。 */
export function lossLawLines(/** @type {string} */ state, /** @type {string} */ kind) {
  const f = lossLaw(state);
  if (!f || (f.kind === 'fire' && kind !== 'fire')) return [];
  return ['', `${f.law} If you believe this does not cover our condominium or this damage, please tell me why in writing.`];
}

/** 向总保单报案、给保险证明。不要保单全文：查全部保单另有专门的信（insurance-request）。 */
export const masterPolicyAsk = (/** @type {string} */ state, /** @type {string} */ kind) => (/** @type {number} */ n) => [
  `${n}. If this damage has not been reported to the insurer of the association's master policy, report it now. Send me the date it was reported and the claim number. If the association decides not to report it, tell me why in writing.`,
  // 44-3-107(c)：只管水造成的损坏；请求里要写明送到哪、怎么送，所以这里写“发到我写信用的这个邮箱”。理赔员的联系方式是报案之后才有的义务。
  state === 'Georgia' && kind === 'water'
    ? `${n + 1}. Send me a copy of the association's certificate of insurance for every policy that may apply. Because this involves water damage, O.C.G.A. §44-3-107(c) gives the association five business days from this written request. Once a claim has been submitted, the same deadline applies to the name, address and telephone number of the insurance adjuster, if one has been identified, and I am asking for those too. Please send all of it electronically, to the email address this request comes from.`
    : `${n + 1}. Send me proof of that insurance: a certificate of insurance with the insurer, the policy number and the deductible, and the name and contact details of the adjuster once there is one. If the policy or deductible has changed since the damage, send the one that was in force on the date of the damage.`,
];

// 不整封附上给协会的信：发信按钮把正文放进网址，太长 Gmail 打不开；理赔员要的是哪天要求过、协会依法该做什么。
/** 给业主自己保险公司的一份。bx25n1：他的保险公司等协会给开工日期才继续付，他已经垫了约 8000 住宿。 */
export function ownInsurerLetter({ problem = '', where = '', damage = '', cannot = '', state = '', name = '', home = '', loss = '', today = fineToday() }) {
  return [
    'To the claims department',
    '',
    `I am giving notice of damage to my condominium unit${home ? `, ${t(home)}` : ''}.`,
    ...(problem ? [`What happened: ${t(problem)}.`] : []),
    ...(where ? [`Where: ${t(where)}.`] : []),
    ...(damage ? [`Damage so far: ${t(damage)}.`] : []),
    ...(cannot ? [`What I cannot do because of it: ${t(cannot)}.`] : []),
    '',
    'Please:',
    '1. Open a claim, or add this to my claim if one is open, and send me the claim number and the adjuster\'s name.',
    '2. Tell me in writing what my policy covers here: the inside of my unit, my belongings, any part of the association\'s deductible charged to me, and living costs if I cannot stay in the unit.',
    '3. Decide the parts that do not depend on the association now, without waiting for its repair date. If you need something from the association, tell me what it is and ask for it directly as well.',
    '4. If the association, its insurer or someone else is responsible, seek recovery from them.',
    '',
    `On ${human(today)} I asked the association in writing to repair this and to report it to the insurer of its master policy. I can send you that letter.`,
    ...(lossLaw(state) && !(lossLaw(state)?.kind === 'fire' && loss !== 'fire') ? ['', lossLaw(state)?.law] : []),
    ...[name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : [],
  ].join('\n');
}
