// 小区自己的私家路坏了（读帖 2026-12-23，u2sr8w 宾州：五英里私家路 75 个坑，都在看不见对面的急弯上；收了几次特别摊派，
// 协会每次只拿冷补料和碎石填，几周就冲掉；镇里说路不达标不接管；业主各自找律师、扣着会费）。
// 照普通报修写不对：催“哪天修好”只会再来一车冷补料。要的是四样：看路基和排水的书面评估、弯道上先做一次修得住的、
// 把整条路分段排期并写明钱从哪来、以前收的钱花在哪。镇里接不接管取决于标准，所以另写一封去要那张书面清单，协会和业主都能用。
// 不引法条：章程已经写明归协会，这里争的不是责任。也不教他扣会费，扣了修路的钱更少。

const ROAD = /\b(pot ?holes?|roads?|roadways?|streets?|pavement|asphalt|blacktop|re-?pav\w*|parking lots?)\b/i;
const HOLE = /\b(pot ?holes?|holes?|crack\w*|crumbl\w*|wash(?:ed|es|ing)? ?out|rut(?:s|ted)?|pav\w*|repav\w*|resurfac\w*|asphalt|blacktop|gravel|patch\w*|sink\w*|sunk\w*|sink ?holes?|uneven|rough|condition|deteriorat\w*|fall\w* apart|bump(?:s|y)|broken|repairs?)\b/i;
// 路灯、路牌、扫雪、倒在路上的树，不是路面坏。
const OTHER = /\b(street ?lights?|lights?|lamps?|signs?|snow|ice|plow\w*|trees?|gates?|fences?|sewer|sewage|water main|hydrants?|noise|speeding|speed bumps?|roof\w*|ceilings?|walls?|sprinklers?)\b/i;

/** 要修的是不是路面。地点里有路名（“123 Oak Road”）不算，只看问题那一句；问题只说了坑，再看地点。 */
export const isRoad = (/** @type {string} */ problem, /** @type {string} */ where = '') => {
  const p = String(problem || '');
  if (OTHER.test(p)) return false;
  return /\bpot ?holes?\b/i.test(p) || (ROAD.test(p) && HOLE.test(p)) || (/\b(community|private|shared|common|our|access|association)\b[^.]{0,20}\b(roads?|streets?|parking lots?)\b/i.test(String(where || '')) && HOLE.test(p));
};

// 损害写的是人还是车：自己的房屋险不管这两样，不能照抄“会报给我的房屋保险”。
const BODY = /\b(pain|injur\w*|hurts?|fell|fallen|tripp?ed|doctors?|hospital|sprain\w*|fractur\w*|concussion|surgery|physical therapy)\b/i;
const CAR = /\b(cars?|tires?|wheels?|rims?|suspension|alignment|axles?|vehicles?|trucks?|windshield|bumper)\b/i;
export const harmKind = (/** @type {string} */ damage) => (BODY.test(String(damage || '')) ? 'body' : CAR.test(String(damage || '')) ? 'car' : '');

/** “on the community roads”，不是 “at the community roads”。 */
export const onRoad = (/** @type {string} */ where) => /^[^,;.]*\b(roads?|streets?|lanes?|drives?|parking lots?)\b\s*(?:[,;.]|$)/i.test(where);

const t = (/** @type {unknown} */ x) => String(x || '').trim().replace(/\s+/g, ' ').replace(/[.\s]+$/, '');

/**
 * 接在报修信固定四条后面的几条；each 是函数，拿到编号写成一行。
 * @param {{redo?: boolean, damage?: string, due: string}} a
 */
export function roadAsks({ redo = false, damage = '', due }) {
  const harm = harmKind(damage);
  return [
    (/** @type {number} */ n) => `${n}. ${redo ? 'Earlier patches did not last, so another round of the same material will not either. ' : ''}Have an engineer or a paving contractor with no stake in the work look at the road base and the drainage, not only the surface, and tell the owners in writing which sections can be patched and which must be rebuilt.`,
    (/** @type {number} */ n) => `${n}. Do not wait for that report to make the worst places safe. By ${due}, please tell me the date when the holes on curves, on hills and wherever a driver cannot see ahead will be repaired with hot asphalt or another repair that the contractor guarantees in writing, and put warning signs there until then.`,
    (/** @type {number} */ n) => `${n}. Then give every owner one road plan: which section is done first and why, at least two written bids, the cost and date of each section, and how it will be paid for (reserves, a loan, or an assessment the owners can vote on where our documents require it).`,
    ...(harm === 'body' ? [(/** @type {number} */ n) => `${n}. I am giving notice that the condition of the road is affecting my health. Please send this letter to the association's liability insurer and tell me the date it was sent.`] : []),
    ...(harm === 'car' ? [(/** @type {number} */ n) => `${n}. Tell me how to submit a claim for the damage to my vehicle, and send this letter to the association's liability insurer.`] : []),
  ];
}

/** 到期没回音会怎样：把别的业主和消防拉进来，都是他自己就能做的事。 */
export const roadConsequence = (/** @type {string} */ due) => `If I have no dates by ${due}, I will take this request to the other owners for their signatures, ask that it be put on the agenda of the next board meeting, and ask the local fire marshal whether fire trucks and ambulances can still use the road safely.`;

/** 全小区都走这条路，所以不用等他说“别家也有”。 */
export function roadJointItems({ problem = '', paidFor = '' }) {
  if (!t(problem)) return [];
  return [
    'Have an engineer or an independent paving contractor assess the road base and drainage, and send every owner the report',
    'Repair the holes on curves, hills and blind spots now, with a repair the contractor guarantees in writing, and give us the date',
    `Tell the owners in writing how much was collected for the roads${t(paidFor) ? ` (${t(paidFor)})` : ''}, what it was spent on, and what is left`,
    'Give the owners one road plan, section by section, with at least two bids, the cost, the dates and how it will be paid for',
    'Put this on the agenda of the next board meeting and tell the owners the date',
  ];
}

/**
 * 写给镇、市或县管路的部门。只问标准和办法，不告状：接管要多少钱、差哪几样，要有这张清单董事会才好找人报价。
 * takeover 是业主说的“镇里怎么答的”；没说过就不出这封。
 */
export function townshipLetter({ takeover = '', where = '', name = '', home = '', hoaName = '' }) {
  if (!t(takeover)) return null;
  return [
    'To the public works or road department',
    '',
    `I own a home in ${t(hoaName) || 'a community'} whose private roads are maintained by its homeowners association.${t(where) ? ` The roads: ${t(where)}.` : ''}`,
    '',
    `What I have been told about a public takeover of these roads: ${t(takeover)}.`,
    '',
    'I am writing as an owner, not for the association. I would like the owners and the board to have the facts before they decide how to repair the roads. Please tell me:',
    '1. The written standards a private road must meet before you will accept it (width, base, drainage, grade, surface), or where I can read them.',
    '2. Whether anyone from your office has already looked at our roads, and if so, please send me the findings or the letter to the association.',
    '3. Whether you can accept the roads one section at a time as each is brought up to standard.',
    '4. Who must apply (the association, or a number of owners), and the form, fee and steps.',
    '5. Whether any public program helps pay to bring private roads up to standard.',
    '',
    'If a short visit is needed to answer, please tell me who from the association should be there.',
    '',
    'Please reply to this email.',
    ...([name, home].some(Boolean) ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}

/** 他说过镇里、县里不接管：把那一句原样放进给镇里的信，不用他再填一遍。 */
export const takeoverSaid = (/** @type {string} */ said) => {
  const hit = String(said || '').split(/(?<=[.!?])\s+|\n+/).find((x) => !/\?\s*$/.test(x) && x.length < 300 && /\b(town|township|county|city|village|municipality|borough)\b/i.test(x) && /\b(take|takes|took|taking|taken)\b[^.]{0,30}\bover\b|\btakeover\b|\b(accept\w*|adopt\w*|refus\w*|won'?t|will not)\b[^.]{0,60}\b(roads?|streets?)\b|\b(roads?|streets?)\b[^.]{0,60}\b(up to|meet)\b[^.]{0,15}\b(code|standards?)\b/i.test(x));
  return hit ? hit.trim() : '';
};

export const ROAD_STEPS = [
  { title: 'Send the request to the board', text: 'It asks for a proper assessment, a lasting repair at the dangerous spots first, and a plan with costs and dates.' },
  { title: 'Get the other owners to sign', text: 'Everyone drives this road. One link collects their names on the same request.' },
  { title: 'When the plan arrives', text: 'Compare the bids line by line. If owners must approve the money, the board can send the plan and the vote to every home from our special assessment page.' },
  { title: 'Keep paying your dues', text: 'Holding them back brings late fees and collection, and leaves less money for the road.' },
];

/** 到期第二封。 */
export function roadDueLines(/** @type {string} */ sentOn) {
  return [
    `On ${sentOn} I asked in writing for a lasting road repair and have had no answer. Within 7 days, please send me three dates: when the holes at curves and blind spots will be repaired, when the road base and drainage will be assessed, and when the owners will get a plan with bids and costs. Please also put the roads on the agenda of the next board meeting and tell me the date.`,
  ];
}
/** 消防只看大车过不过得去，不管谁欠谁。 */
export function fireAccessLines() {
  return [
    'Then ask the people who must be able to use the road in an emergency. Your local fire department or fire marshal can say whether trucks and ambulances can still get through. You can send this with dated photos:',
    '',
    '---',
    'To the fire marshal',
    '',
    'I live in a community with private roads that have many potholes. The worst places are shown in the photos. Please tell me whether fire trucks and ambulances can use these roads safely, and if not, what the association must fix first. I would like to share your answer with the board and the other owners.',
    '---',
  ];
}
