/* 轮椅放在楼下公用角落，和替邻居开口（2026-12-23，r/HOA 1la2iwr：伊利诺伊公寓，快七十岁的女儿每天把百岁母亲的轮椅搬上搬下二楼；
   楼梯边有个空角落，可有人投诉过公用地方放东西；她不想得罪人，是同楼的邻居来问）。
   这件事什么时候算完：董事会书面同意轮椅放在一个说得清的位置，打扫和管理的人都知道不去动它。
   董事会真正会拿来拒绝的是消防：走道、楼梯口不许放东西。这个担心是有道理的，所以不争，请它让消防部门看一眼，
   那个角落不行就在同一层另指一处。要什么条件（折起来、写上门牌）也请它一次说清，我们不替住户许诺。
   坐轮椅的人残疾和需要都看得见：联邦住房部和司法部 2004 年联合声明第 17 问写明这种时候不得再要材料，所以信里不主动说可以交医生证明。
   替人开口：同一份声明第 12 问写明可以由家人或替他出面的人提；42 U.S.C. §3617 也护着帮忙的人（原文“aided or encouraged any other person”）。
   两处都读过原文。残疾是人家的私事，所以先给邻居一张条子，她点头才寄；没点头不寄。 */
const t = (/** @type {unknown} */ x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.\s]+$/, '');
const AID = /\b(wheel ?chairs?|walkers?|rollators?|mobility scooters?|scooters?)\b/i;
const SPOT = /\b(alcove|hall(way)?|lobby|entry(way)?|entrance|foyer|vestibule|landing|stairs?|stairwell|staircase|downstairs|ground floor|first floor|common (area|element|space)s?|corridor|shared (area|space)|garage)\b/i;
/** 走路用的东西要留在公用地方。 */
export const keepsAidDownstairs = (/** @type {string} */ details) => AID.test(details) && SPOT.test(details) && /\b(leave|leaving|left|keep\w*|kept|store\w*|storing|park\w*|stay|spot|place)\b/i.test(details);

export const SPOT_ASKS = [
  'If fire safety or a clear way out is the concern, please ask the fire department to look at the spot and tell me what it says. If that spot does not work, name another one on the same floor.',
  'Tell me any condition you need, such as keeping it folded, marked with the unit number, and clear of doors and stairs.',
  'Once it is approved, tell the manager and whoever cleans the building, so that no one moves it or throws it away. If someone complains, it is enough to say that the board approved it.',
];
const PLAIN_TO_SEE = 'The need is plain to see. The joint statement of HUD and the Department of Justice on reasonable accommodations (May 2004, question 17) says that when the disability and the need are both readily apparent, a housing provider may not require more information about them.';
const JOINT = 'joint statement of HUD and the Department of Justice on reasonable accommodations (May 2004, question 12)';
const MAY_ASK = 'says a request can be made by a family member or someone else acting for the person.';
/** 信里讲“凭什么不用再交证明、凭什么由我来提”的那几句。 */
export const needLines = (/** @type {{ aid: boolean, helps: boolean, who: string }} */ { aid, helps, who }) => [
  ...(aid ? [PLAIN_TO_SEE] : helps ? ['If you need confirmation of the need, tell me and I will pass that on.'] : [`I can give you a letter from ${who ? 'a' : 'my'} health care provider that confirms the need.`]),
  ...(helps ? [`The ${aid ? 'same joint statement (question 12)' : JOINT} ${MAY_ASK}`] : []),
].join(' ');

/** 给邻居的条子：先问她愿不愿意。不说她可怜，也不替她决定。 */
export function askNeighborNote({ details = '', name = '', home = '' }) {
  const d = t(details).replace(/\b(her|his|their) (?=wheel ?chair|walker|rollator|scooter|mobility)/gi, 'the ');
  return [
    'Hello,',
    '',
    `I would like to help with something, if you want it: asking the board for permission to ${d ? d.replace(/^(to|permission to)\s+/i, '').replace(/^[A-Z](?=[a-z])/, (m) => m.toLowerCase()) : 'make an exception to a rule for you'}.`,
    '',
    'I wrote a short letter to the board. It asks politely for one exception and accuses no one. The federal Fair Housing Act covers this kind of request, and it forbids the board to hold it against you or against me.',
    '',
    'I will not send anything unless you say yes. Which do you prefer?',
    '1. Yes, please send it for me.',
    '2. Give me the letter and I will send it myself.',
    '3. No, please leave it.',
    '',
    'If yes, tell me whether anything in it should change. The letter does not name an illness.',
    '',
    ...[t(name), t(home)].filter(Boolean),
  ].join('\n').trim();
}

/** 他说的是邻居（不是自己、不是自己家人）因为残疾有一条规矩过不去。 */
export function neighborNeeds(/** @type {string} */ said) {
  const s = String(said);
  if (!/\b(a|my|our|an?other|elderly|disabled|older) (?:[a-z-]+ ){0,3}neighbou?r\b/i.test(s)) return false;
  if (!/\b(wheel ?chairs?|walker|mobility scooter|disabled|disability)\b/i.test(s)) return false;
  // 自己或自己家人要用的，走原来那条路。
  if (/\b(I|we) (?:am|are|use|need|have|['’]m)\b[^.!?\n]{0,30}\b(wheel ?chair|walker|scooter|disabled|disability)\b|\bmy (?:own )?(?:(?:[a-z]+['’]s )?(?:wheel ?chair|walker|scooter|disability)|disabled (?!neighbou?r))|\bmy (?:mother|father|mom|dad|son|daughter|wife|husband|parents?|child)\b[^.!?\n]{0,60}\b(wheel ?chair|walker|scooter|disabled|disability)\b/i.test(s)) return false;
  // 是在抱怨邻居的东西挡路，不是替她开口。
  return !/\b(blocks?|blocking|in (?:my|our|the) way of|trip(?:ped|ping)? over|report (?:her|him|them))\b/i.test(s.replace(/\b(?:out of|not (?:be )?(?:more )?(?:in|out of)) the way\b[^.!?\n]*/gi, ''));
}
