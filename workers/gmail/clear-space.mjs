/* 协会要施工，叫每户先把自己的东西搬走（2026-12-23，r/fuckHOA q89jtk：公寓地下车库换消防喷淋，约五十户要搬空储物笼，
 * 让大家自己堆到阳台，或者各自花几百元租个箱子；发帖的是租客，一只手臂受伤，物业站在协会那边）。
 * 协会没有错，消防系统必须修，租客也愿意让出地方。站上原来写成“残疾住户申请通融”，末尾还说要向联邦住房部投诉：
 * 手臂养几周会好，算不算法律上的残疾没有依据这样断言，也和一件搬东西的事不相称。
 * 真正能省事的是先问施工的人到底要腾出多少（很多时候只要管子周围），再由协会替这几十户统一找一队人、一个上锁的地方，比各家各找便宜。
 * 不断言钱一定归协会出：请它说出是哪一条把这笔钱算到住户头上。不引法条。 */
import { human } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';

const DAYS = 7;
const t = (/** @type {unknown} */ x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.\s]+$/, '');
const sentence = (/** @type {unknown} */ x) => (t(x) ? `${t(x)}.` : '');
const signed = (/** @type {string[]} */ ...who) => (who.some(Boolean) ? ['', ...who.filter(Boolean)] : []);
const SPACE = '(storage|lockers?|cages?|closets?|garages?|carports?|balcon(y|ies)|patios?|decks?|bins?)';

/** 说的是“施工前要我把储物间、阳台的东西搬走”。被罚东西太多、太乱不算，那是违规通知。 */
export const mustClearSpace = (/** @type {string} */ said) => new RegExp(`\\b(empty|clear( out)?|remove|move|vacate)\\b[^.!?]{0,80}\\b${SPACE}\\b`, 'i').test(said)
  && /\b(sprinklers?|pipes?|plumbing|repairs?|replac\w+|updat\w+|upgrad\w+|repaint\w*|painting|resurfac\w+|construction|contractors?|project|maintenance|renovat\w+)\b/i.test(said)
  && !/\b(violation|fined?|clutter|hoard\w*)\b/i.test(said);
/** 会好的伤：不写成残疾通融。说了残疾或长期的，照原来的走。 */
export const healing = (/** @type {string} */ said) => /\b(until (it|he|she|i|my \w+) (heals?|recovers?)|heal(s|ing)?|recover(ing|y)?|surgery|broken|broke my|sprain\w*|injur(y|ed))\b/i.test(said)
  && !/\b(disabled|disabilit(y|ies)|wheelchair|permanent(ly)?|chronic)\b/i.test(said.replace(/\btemporarily disabled\b/gi, ''));

/** @typedef {{ where?: string, purpose?: string, when?: string, times?: string, help?: string, rents?: boolean, hoaName?: string, name?: string, home?: string, today?: string }} Clear */

export function clearSpaceLetter({ where = '', purpose = '', when = '', times = '', help = '', hoaName = '', name = '', home = '', today = fineToday() } = /** @type {Clear} */ ({})) {
  const asks = [
    'Ask the contractor what really has to be clear: the whole space, or only the part around the work. Tell us what may stay where it is.',
    'Give us three dates: when the space must be ready, when the work there is done, and when our things can go back. If the work can go a few spaces at a time, the spaces already finished can hold the next homes\' things.',
    'Get one price for a crew and one locked place to store things, for all the homes affected. That should cost less than each home renting its own.',
    'Tell us who pays for that. If the answer is each home, send the section of the governing documents that says so.',
    ...(help ? ['Tell me who will move my things and on what day. I will be there, or send someone, to open the space.'] : []),
    'If things go on balconies meanwhile, confirm that this is allowed until the work is done, and how much weight is safe.',
    'Tell us who answers for things that are lost or damaged while they are moved or stored for this work.',
  ];
  return [
    `To the Board of Directors and the manager${hoaName ? `, ${t(hoaName)}` : ''}`,
    '',
    `I have been asked to move my things out of ${t(where) || 'my storage space'}${when ? ` (${t(when)})` : ''}. I want the work done, and I will make the space available.`,
    ...(t(purpose) ? [`The work, as I understand it: ${sentence(purpose)}`] : []),
    ...(t(help) ? [`I cannot move them myself: ${sentence(help)}`] : []),
    '',
    `Please, by ${human(addDays(today, DAYS))}:`,
    ...asks.map((x, i) => `${i + 1}. ${x}`),
    ...(t(times) ? ['', `Times that work for me: ${sentence(times)}`] : []),
    '',
    'One plan for every home also protects the schedule: the contractor will not arrive to find some spaces still full. Please reply to this email.',
    ...signed(t(name), t(home)),
  ].join('\n');
}

/** 租客另写一封给房东或租赁公司：协会只认业主，这几句话要由业主去说。 */
export function clearSpaceLandlordLetter({ where = '', purpose = '', when = '', help = '', name = '', home = '', today = fineToday() } = /** @type {Clear} */ ({})) {
  return [
    'Hello,',
    '',
    `The association has asked me to empty ${t(where) || 'my storage space'}${when ? ` (${t(when)})` : ''}.${t(purpose) ? ` The work: ${sentence(purpose)}` : ''} I will give the access the lease asks for.${t(help) ? ` I cannot move the things myself: ${sentence(help)}` : ''}`,
    '',
    `Please tell me, by ${human(addDays(today, DAYS))}:`,
    '1. Whether you or the owner will send someone to help, or pay for it. If you read the lease as putting this on me, tell me which section.',
    '2. That the owner has asked the association for one crew and one storage place for all the homes affected. The association answers to owners, so the request carries more weight from the owner.',
    '3. What happens with the rent for the weeks I cannot use the space, if it is part of what I rent.',
    '4. Who I should call on the day if the crew needs to reach the space and I am not there.',
    '',
    'I have written to the association as well. Please reply to this email.',
    ...signed(t(name), t(home)),
  ].join('\n');
}
/** 每一户都在搬同样的东西：一起签，协会才有理由统一办。 */
export const clearSpaceJointItems = [
  'Ask the contractor what really has to be clear, and tell every home affected what may stay.',
  'Send every home affected the dates: when to be ready, when the work is done, and when things can go back.',
  'Get one price for a crew and one locked storage place for all of these homes, and say who pays and under which section.',
  'Say who answers for things lost or damaged while they are moved or stored for this work.',
];
export const CLEAR_STEPS = [
  { title: 'Say yes to the work, and ask how much must move', text: 'The letter says you will make the space available. It first asks what the contractor really needs clear, because sometimes that is only the part around the work.' },
  { title: 'Let the other homes sign', text: 'Everyone on the list is about to look for boxes and a place to put them. Use the button under the letter: many homes asking for one crew and one storage place is an easy thing for a board to say yes to.' },
  { title: 'If you rent, send the second letter too', text: 'It goes to your landlord or leasing company, and asks who helps, who pays, and that the owner asks the association as well.' },
  { title: 'If each side points at another', text: 'Use Get everyone to say who handles what: one list, a private link for each side, and every line is taken with a date or answered.' },
];
