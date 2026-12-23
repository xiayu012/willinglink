// 公共部分的管线坏了，家里没水、没热、没电、没气（读帖 2026-12-23，r/HOA 1g8rzqc：加州公寓厨房冷水只剩一丝，物业说等整栋换管再说）。
// 56 个辖区的结论在 law-sweeps/utility-restore.mjs，只有两处条文直接管这件事：
//   加州 Civil Code §4775(a)、(b)（2026-12-23 在法条库里读过原句；另在 davis-stirling.com 看过逐款摘要，2027-01-01 起的修订把这几款保留了）：从公共区域开始的中断由协会修，
//   董事会 14 天内要开始；储备金不够可以不经业主投票去贷款，但要先作书面决议。章程另有规定、或者坏的那段归公用事业公司管的除外。
//   波多黎各 2020 年第 129 号法（公寓）：恢复水电这类必要服务的工程算“紧急工程”，储备金可以用，要业主大会过半数同意，大会最快 24 小时后就能开。
// 水小得几乎没有，算不算“中断”条文没说：不替他断定，请对方不同意就书面说明理由。
const SERVICE = '(?:(?:hot|cold|running|kitchen|drinking) )*(?:water|heat|heating|power|electricity|electric|gas)';
// 水压只认“低”的：压力过高（r/HOA 1men94z：减压阀坏了，100 PSI）不是停水，不能引停水的法、也不该问邻居是不是也变小了（2026-12-23）。
export const LOW_PRESSURE = "(?:\\b(?:low|no|weak|poor|reduced|losing|lost|little|not much)|n't (?:have |had |get |got )?(?:much|any)) water pressure\\b|\\bwater pressure\\b[^.!?\\n]{0,60}?\\b(?:low|weak|poor|drop(?:s|ped|ping)?|gone|half|nothing|trickle)\\b";
const OUT = new RegExp([
  `\\b(?:no|without|lost|losing|low|lack of|out of) (?:any |our |my |the |working |full |normal )*${SERVICE}\\b(?! (?:damage|bill|meter|heater|leak))`,
  `\\b${SERVICE}\\b(?! (?:pressure|heater)\\b)[^.!?\\n]{0,60}(?:trickle|dribble|(?:went|is|has been|been|was) (?:out|off)|shut off|cut off|(?:not|n\'t) work(?:ing)?|barely|interrupted|outage)\\b`,
  LOW_PRESSURE,
  '\\b(?:power outage|boiler (?:is |has been )?(?:out|broken|down))\\b',
].join('|'), 'i');

/** 说的是水、暖、电、气停了或几乎没有；漏水、进水不算。 */
export const utilityOut = (/** @type {string[]} */ ...said) => OUT.test(said.filter(Boolean).join('. ').replace(/\u2019/g, "'"));

const LAW = {
  California: () => 'California Civil Code §4775(a) makes the association responsible for the repairs needed to restore interrupted gas, heat, water or electrical service that begins in the common area, even if the problem extends into a home, unless the declaration says otherwise or a utility provider must maintain the part that failed. Under §4775(b), the board must start the process of making those repairs within 14 days of the interruption. If the reserves are not enough, the board may borrow to pay for them without a vote of the members, after a resolution with written findings.',
  'Puerto Rico': (/** @type {boolean} */ condo) => (condo ? 'The Puerto Rico Condominium Act (Act 129-2020) treats work needed to restore essential utility services, such as water and electricity, as urgent works. The reserve fund may pay for urgent works that are not in the annual budget once a majority of the Council of Owners approves at a special meeting, and that meeting can be held on 24 hours\' notice. If the association needs that approval, please call the meeting now.' : ''),
};

/** 信里加的一段；没有这条法的州、说的不是停水停电的，都是空。 */
export function utilityLawLines({ state = '', condo = false, said = /** @type {string[]} */ ([]) }) {
  const law = utilityOut(...said) ? LAW[/** @type {keyof typeof LAW} */ (state)]?.(condo) : '';
  return law ? ['', `${law} If you believe this does not apply here, please tell me why in writing.`] : [];
}

/** 加州：条文给了董事会 14 天，所以直接问哪天开始的。 */
export const utilityStartAsk = (/** @type {{ state?: string, said?: string[] }} */ { state = '', said = [] }) => (state === 'California' && utilityOut(...said)
  ? (/** @type {number} */ n) => `${n}. Tell me the date the board started the process of making this repair. If it has not started, please start now, separately from any larger project.`
  : null);
