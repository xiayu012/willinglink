// 坏的这一层墙到底算谁的（2026-12-23，r/HOA 1klj7rx：弗州公寓，附属储物间的外墙胶合板从地烂到顶，还破了洞。文件写“边界是墙的未完工内表面所在的垂直面”，
// 经理说这就是业主的，业主读成“到龙骨那条线为止，外面的板不归我”）。
// 原来的信只会说“请引条款”，可这里双方引的是同一句，吵的是怎么读。所以信改成四步：
//   把那句话原样抄上、各自怎么读写清楚；引州法的默认规则（声明书没写清时才用得上）；请董事会来定，不由经理一个人定；要图纸、要它说清墙的每一层归谁、别家同样的墙怎么办的。
// 来看现场的人只能说哪一层坏了、水从哪来，定不了归谁，所以请他把这两样拍照记下来。洞不能敞着等，先问能不能临时盖上，并说明盖上不等于认账。
// 归谁所有和归谁修不是一回事：有的声明书把公共部分的保养交给业主，所以信里主动问这一条，也不说“所以一定是你们修”。
// 同一句话管着小区里每一间同样的储物间，邻居可以一起要一个对所有人都一样的答复。
// 56 个辖区的结论和原文在 law-sweeps/unit-line.mjs。佛州、路易斯安那、密歇根、威斯康星只说“单元以外都是公共部分”，没说墙的哪一层算单元，不引。肯塔基、纽约、罗德岛、得州、关岛没抓到网页原文，也不引。
import { human } from './dates.mjs';

/** finish：面层归单元，其余归公共；inner：边界就是内表面；main / outer / bearing：法条把地基、主墙（外墙、承重墙）、屋顶列为公共部分。
 * docs：法条说“另有规定除外”指的文件，'' 表示法条没有这句。 @type {Record<string, { kind: 'finish' | 'inner' | 'main' | 'outer' | 'bearing', cite: string, docs?: string, since?: string }>} */
export const UNIT_LINE = {
  Alabama: { kind: 'finish', cite: 'Alabama Code §35-8A-202(1)' },
  Alaska: { kind: 'finish', cite: 'Alaska Statutes §34.08.100(1)' },
  Arizona: { kind: 'finish', cite: 'A.R.S. §33-1212(1)' },
  Arkansas: { kind: 'finish', cite: 'Arkansas Code §18-13-102(1)(B)', docs: 'the master deed or plans say' },
  California: { kind: 'finish', cite: 'California Civil Code §4185(b)', docs: 'the declaration or condominium plan says' },
  Colorado: { kind: 'finish', cite: 'C.R.S. §38-33.3-202(1)(a)' },
  Connecticut: { kind: 'finish', cite: 'Connecticut General Statutes §47-221(1)' },
  Delaware: { kind: 'finish', cite: '25 Del. C. §81-202(a)' },
  'District of Columbia': { kind: 'finish', cite: 'D.C. Code §42-1902.06(2)', docs: 'the condominium instruments say' },
  Georgia: { kind: 'finish', cite: 'O.C.G.A. §44-3-75(a)(2)', docs: 'the condominium instruments say' },
  Hawaii: { kind: 'finish', cite: 'Hawaii Revised Statutes §514B-35(1)' },
  Idaho: { kind: 'inner', cite: 'Idaho Code §55-1509(a)', docs: 'the declaration, deeds or plats say' },
  Illinois: { kind: 'finish', cite: '765 ILCS 605/4.1(a)(2)', docs: 'the condominium instruments say' },
  Indiana: { kind: 'main', cite: 'IC 32-25-2-4' },
  Iowa: { kind: 'outer', cite: 'Iowa Code §499B.2(5)' },
  Kansas: { kind: 'finish', cite: 'K.S.A. §58-3102(a)' },
  Maine: { kind: 'finish', cite: '33 M.R.S. §1602-102(1)' },
  Maryland: { kind: 'finish', cite: 'Md. Code, Real Prop. §11-103', docs: 'the declaration or plat says', since: 'for condominiums created on or after July 1, 1981' },
  Massachusetts: { kind: 'main', cite: 'G.L. c. 183A, §1', docs: 'the master deed says' },
  Minnesota: { kind: 'finish', cite: 'Minnesota Statutes §515B.2-102(b)(1)' },
  Mississippi: { kind: 'inner', cite: 'Mississippi Code §89-9-13(1)', docs: 'the deeds, declaration or plan say' },
  Missouri: { kind: 'finish', cite: 'RSMo §448.2-102(1)' },
  Montana: { kind: 'main', cite: 'MCA §70-23-102' },
  Nebraska: { kind: 'finish', cite: 'Nebraska Revised Statutes §76-839(1)' },
  Nevada: { kind: 'finish', cite: 'NRS §116.2102(1)' },
  'New Hampshire': { kind: 'finish', cite: 'RSA §356-B:12(II)', docs: 'the condominium instruments say' },
  'New Jersey': { kind: 'main', cite: 'N.J.S.A. §46:8B-3(d)', docs: '' },
  'New Mexico': { kind: 'finish', cite: 'NMSA §47-7B-2(A)' },
  'North Carolina': { kind: 'finish', cite: 'N.C.G.S. §47C-2-102(1)' },
  'North Dakota': { kind: 'inner', cite: 'N.D.C.C. §47-04.1-06(1)', docs: 'the deeds, declaration or plan say' },
  Ohio: { kind: 'inner', cite: 'Ohio Revised Code §5311.03(D)(1)', docs: 'the declaration or drawings say' },
  Oklahoma: { kind: 'main', cite: '60 O.S. §503(i)' },
  Oregon: { kind: 'finish', cite: 'ORS §100.510(2)' },
  Pennsylvania: { kind: 'finish', cite: '68 Pa.C.S. §3202(1)' },
  'South Carolina': { kind: 'main', cite: 'S.C. Code §27-31-20', docs: '' },
  'South Dakota': { kind: 'main', cite: 'SDCL §43-15A-5', docs: 'the master deed or lease says' },
  Tennessee: { kind: 'finish', cite: 'Tenn. Code §66-27-302(1)' },
  Utah: { kind: 'finish', cite: 'Utah Code §57-8-7.2(2)' },
  Vermont: { kind: 'finish', cite: '27A V.S.A. §2-102(1)' },
  Virginia: { kind: 'finish', cite: 'Virginia Code §55.1-1912(2)', docs: 'the condominium instruments say' },
  Washington: { kind: 'finish', cite: 'RCW §64.90.210(1)(a)' },
  'West Virginia': { kind: 'finish', cite: 'W. Va. Code §36B-2-102(1)' },
  Wyoming: { kind: 'main', cite: 'Wyoming Statutes §34-20-103(a)(ii)' },
  'Puerto Rico': { kind: 'bearing', cite: 'Section 17(a)(2) of the Condominium Act (Act 129-2020)', docs: '' },
  'U.S. Virgin Islands': { kind: 'main', cite: '28 V.I.C. §901(f)' },
  'Northern Mariana Islands': { kind: 'finish', cite: 'Public Law 3-86 §2-102(1)' },
};

const WALL = /\b(walls?|floors?|ceilings?|siding|sheath\w*|plywood|studs?|drywall|joists?|subfloor|slab|foundations?|cinder ?blocks?|roofs?|boundar\w*|plane|plain|surfaces?)\b/i;
const MAIN = /\b(walls?|siding|sheath\w*|plywood|studs?|foundations?|cinder ?blocks?|roofs?)\b/i;
// 坏的是管子、电线，不是哪一层墙（2026-12-23，r/HOA 1lfokxn：加州公寓，人行道底下的进水管漏了，对方引的是“完全在单元边界以内、只供一户的管线”）。
// 那条“面层归单元、其余归公共”的法说的是墙、地、顶，管不到管子；信里也不该问“哪几层算我的”、不该问能不能盖上。先说到的是管子才算，“墙烂了，旁边有根水管”仍按墙。
const PIPE = /\b(pip(?:e|es|ing)|plumbing|(?:water|supply|sewer|drain|gas|service|electrical|power|waste) (?:supply )?(?:lines?|stacks?)|drains?|sewers?|stacks?|wir(?:e|es|ing)|conduits?|ducts?|ductwork|valves?)\b/i;
const isPipe = (/** @type {string} */ problem) => { const p = problem.search(PIPE), w = problem.search(WALL); return p >= 0 && (w < 0 || p < w); };
const t = (/** @type {unknown} */ x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/^["“”'\s]+|["“”'.\s]+$/g, '');

/** 州法的一段；不是公寓、没读到条文、或坏的不是墙地顶这类就返回 []。 @param {string} state @param {string} about */
export function unitLineLaw(state, about) {
  const r = Object.hasOwn(UNIT_LINE, state) ? UNIT_LINE[state] : null;
  if (!r || !(r.kind === 'finish' || r.kind === 'inner' ? WALL : MAIN).test(about)) return [];
  const docs = r.docs ?? 'the declaration says';
  const says = {
    finish: 'where walls, floors or ceilings are the boundary of a condominium unit, the finished surface belongs to the unit and the rest of the wall, floor or ceiling is part of the common elements',
    inner: 'the boundaries of a condominium unit are the interior surfaces of its perimeter walls, floors and ceilings',
    main: "the building's foundations, main walls and roofs are common elements",
    outer: "the building's foundations, the exterior walls of each apartment and the roofs are common elements",
    bearing: "the building's foundations, load-bearing walls and roofs are common elements",
  }[r.kind];
  return [`Under ${r.cite}, ${r.since ? `${r.since}, ` : ''}${says}${docs ? `, unless ${docs} otherwise` : ''}. If you believe this law does not cover our community or this part, please tell me why.`];
}

/** 替掉信里“请引条款”那一段。没填双方争的那句话就返回 null，照旧。
 * @param {{ state?: string, condo?: boolean, theirWords?: unknown, readIt?: unknown, ourWords?: unknown, problem?: unknown, where?: unknown, due: string }} a */
export function whoseLines({ state = '', condo = false, theirWords, readIt, ourWords, problem, where, due }) {
  const [said, read, ours] = [t(theirWords), t(readIt), t(ourWords)];
  if (!said && !ours) return null;
  const about = [said, read, ours, t(problem), t(where)].join(' ');
  const pipe = isPipe(t(problem));
  const law = condo && !pipe ? unitLineLaw(state, about) : [];
  if (!said) return [`Our documents say: "${ours}." I read this to mean that the association takes care of this part.`, ...law, 'If the association disagrees, please quote the provision it relies on, in writing.'];
  return [
    `Who is responsible: I was told that this is mine, because our documents say: "${said}."`,
    ...(read ? [`I read those words differently. ${/^i\b/i.test(read) ? read[0].toUpperCase() + read.slice(1) : `My reading: ${read}`}.`] : ['I am not sure those words mean that.']),
    ...(ours ? [`Our documents also say: "${ours}."`] : []),
    ...law,
    `I ask the board itself to decide this, and to send me by ${human(due)}:`,
    `- the full section those words come from, and the plat or plan that shows this part`,
    ...(pipe ? ['- which length of the pipe or line it counts as mine and which as the association\'s, and which homes that length serves'] : WALL.test(about) ? ['- which layers it counts as mine and which as the association\'s, from the inside surface to the outside'] : ['- exactly which parts it counts as mine and which as the association\'s']),
    '- any section that gives the upkeep of this part to someone other than its owner',
    '- how it has handled the same part at other homes here',
    `If someone comes to inspect, please have them record with photos ${pipe ? 'exactly where the pipe or line is damaged and which side of my shutoff valve or meter that is' : 'which layer is damaged and where the water or other cause comes from'}. The inspection can show what is damaged. Who repairs it depends on the documents.`,
    ...(pipe ? [] : ['Until this is decided, may I put on a temporary cover that can be removed? Please answer yes or no. Covering it does not mean that I accept the repair as mine.']),
  ];
}

/** 同一句话管着每一家：请邻居一起要一个书面的、对谁都一样的答复。 */
export const whoseJointItems = () => [
  'Tell all owners in writing which parts of the homes the owner repairs and which the association repairs, with the section and the plat or plan it relies on',
  'Apply the same answer to every home, and tell us how the same repair was handled before',
  'Put this on the agenda of the next board meeting and tell the owners the date',
];

export const WHOSE_STEPS = [
  { title: 'Send the letter to the board, not only the manager', text: 'The manager gives an opinion. The board decides, and it can ask its lawyer to read the same words.' },
  { title: 'Get the recorded pages yourself', text: 'Ask the association or the county land records office for the declaration and the plat. Read the maintenance section too. Some documents give the association a repair inside a home, and some give owners the upkeep of a part they do not own.' },
  { title: 'Ask owners who have the same part', text: 'The same words cover every home like yours. Use the button under the letter so they can ask for one answer that applies to all.' },
  { title: 'If you just bought the home', text: 'Tell your home inspector in writing now, and send photos. Many inspection contracts set a short time to report a problem. Keep water out, but let them look before anything permanent is done.' },
  { title: 'If you still disagree', text: 'Ask the board to share the cost of a neutral mediator, or have a lawyer read the two sections before you pay for the repair. If the documents clearly give this part to you, get your own bids.' },
];
