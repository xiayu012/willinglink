/* 邻居一投诉协会就发通知，从不核实；同一个邻居还翻进他的后院（2026-12-23，r/fuckHOA wynsao，堪萨斯独栋：物业自己也承认去年那张是错的，今年照样发，
 * 要听证说“已经结案，没必要”，再问说过了十天不能争；警察说要先明确告诉过对方不许进来，下一次才能追究）。
 * 协会不肯说是谁投诉的，多半有正当理由（怕报复），逼问名字没有结果。真正有用的是另一个问题：发通知之前，协会自己谁去看过，站在哪里看的。
 *   站在街上看得到，那就拿照片出来；只有翻墙、探头才看得到，就不该算违规，也不必争是谁说的。
 * 什么时候算完：以后先核实、拍照再发通知；没核实过的几张在档案里注明不算前科；一起在外面走一圈，记下现在合格的样子；邻居收到书面的“不许进来”。
 * 进院子的事归警察，不归协会。信里不点那个邻居的名字，也不说投诉的就是他：业主只是猜。各州擅闯的法没有逐州读，不引。 */
import { greeting } from './dates.mjs';
import { noiseMatter } from './noise-accused.mjs';

const t = (/** @type {unknown} */ x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.;,\s]+$/, '');

const SOMEONE = String.raw`(?:neighbou?rs?|he|she|they|someone|somebody|(?:a|the) man|(?:a|the) woman)`;
const LAND = String.raw`(?:our|my) (?:\w+ ){0,2}(?:yard|backyard|property|lot|garden|patio|deck|porch|driveway|gate|fence)`;
/** 他说的是：通知一张接一张，都是别人投诉来的，协会拿不出证据。 */
export function unprovenNotices(/** @type {unknown} */ said) {
  const s = String(said ?? '').replace(/\u2019/g, "'");
  return /\b(?:complaints?|complain(?:s|ed|ing)?|report(?:s|ed|ing)? (?:me|us))\b/i.test(s)
    && /\b(?:violations|notices|letters|warnings|(?:another|second|third|every|each|keeps? (?:sending|issuing|getting)) [^.!?]{0,30}(?:violation|notice|letter|warning))\b/i.test(s)
    && /\b(?:without|no|not? (?:any|provided?|sent?|shown?)|never (?:any|provided?|sent|showed|shown)|refus\w+ to (?:show|send|provide|give)|won't (?:show|send|provide|give)|asked (?:\w+ ){0,5}for|can't (?:show|provide)|failed to (?:validate|verify|show|provide)) (?:\w+ ){0,3}(?:proof|evidence|photos?|pictures?|such claims|verification)\b/i.test(s);
}
/** 说过期了、或者说不用听证。 */
export const doorClosed = (/** @type {unknown} */ said) => /\b(?:hearing (?:was|is) (?:"|“|')?(?:unnecessary|not (?:needed|necessary|required))|(?:no longer|not) (?:be )?(?:eligible|able|allowed) (?:for|to) (?:a )?(?:dispute|contest|appeal)|too late to (?:dispute|contest|appeal)|(?:deadline|window|time) to (?:dispute|contest|appeal) (?:has |had )?(?:passed|expired|is over))/i.test(String(said ?? ''));
/** 有人进了他的院子（协会和它的工人不算，那是 entry-notice）。 */
export function neighborCameIn(/** @type {unknown} */ said) {
  const s = String(said ?? '').replace(/\u2019/g, "'");
  return /\bneighbou?rs?\b/i.test(s) && s.split(/(?<=[.!?])\s+|\n+/).some((x) => !/\b(?:accus\w+|claims?|says?) (?:\w+ ){0,3}(?:I|we)\b/i.test(x) && (
    /\bneighbou?rs? (?:\w+ ){0,4}trespass(?:ing|ed|es)\b/i.test(x)
    || new RegExp(String.raw`\b${SOMEONE} (?:\w+ ){0,3}(?:came|comes|coming|going|goes|went|gets?|got|walk(?:s|ed|ing)|climb(?:s|ed|ing)|jump(?:s|ed|ing)|enter(?:s|ed|ing)?|sneak(?:s|ed|ing)|broke) (?:back )?(?:into|onto|in|over|through)? ?${LAND}\b`, 'i').test(x)));
}

/** 回应违规那封信里换掉第 2 条的写法，和多出来的几条。 */
export function unprovenParts({ about = '', closedOff = false, entered = false }) {
  const noise = noiseMatter(about);
  return {
    evidence: `2. For each notice you sent me in the last 12 months: its date, who from the association checked the complaint before the notice went out, where that person was standing${noise ? ' and what was heard' : ''}, and the ${noise ? 'recording or note' : 'dated photo'}. I am not asking who complained.`,
    asks: [
      ...(noise ? [] : ['Whether what each notice describes can be seen from the street or a common area. If it could only be seen by coming into my yard or looking over my fence, please withdraw that notice, or show me the section that covers it.']),
      'For each notice nobody checked, a note in my file that it was not confirmed and does not count as an earlier violation.',
      closedOff ? 'The section that sets a deadline to dispute a notice, or that lets the board refuse a hearing. If there is none, please hear me at the next board meeting.' : 'What happens next under the association\'s enforcement policy, including any hearing I am entitled to before a fine.',
      `Your agreement that from now on someone from the association checks a complaint${noise ? '' : ' from the street'} before a notice goes out, and that the ${noise ? 'note of what was heard' : 'dated photo'} comes with it.`,
      ...(noise ? ['Exactly what I am expected to change, if anything.'] : ['A time to walk the outside of my home together once. If something needs work, show me then and I will fix it. If not, please write down that it complied on that date, so that the next complaint can be compared with it.']),
      ...(entered ? ['Confirmation that no photo or description behind these notices was taken inside my fence. Someone has come into my yard without permission, and I am dealing with that separately. Please keep whatever was sent to you.', 'Whether I may put one small "no trespassing" sign on my gate, and where.'] : []),
    ],
  };
}

/** 给进院子的那一位：清楚、平静，日后能证明告诉过他。不说投诉的事，留一条能走的路。 */
export function stayOutNotice({ neighbor = '', enteredWhen = '', name = '', home = '' }) {
  const when = t(enteredWhen);
  return [
    t(neighbor) ? greeting(t(neighbor)) : 'To my neighbor,',
    '',
    `You have come onto my property${home ? ` at ${t(home)}` : ''} without my permission${when ? ` (${when})` : ''}.`,
    '',
    'Please do not come onto my property again, including the yard behind my fence and gate. You do not have permission to enter for any reason unless I have agreed in writing first. Please do not send anyone else in either.',
    '',
    'If something at my home worries you, or a ball or a pet ends up on my side, write to me and I will answer or bring it to you.',
    '',
    'I am keeping a dated copy of this letter. If it happens again, I will report it to the police and give them this copy.',
    ...([name, home].some((x) => t(x)) ? ['', ...[t(name), t(home)].filter(Boolean)] : []),
  ].join('\n');
}

export const STAY_OUT_STEPS = [
  { title: "Tell the neighbor in writing to stay out", text: "Police often need proof that the person was told. Send the second letter by certified mail or hand it over with a witness, and keep a copy. Do not go into their yard or argue at the door." },
  { title: "Get the police report number", text: "Ask the officer to write down the warning, and keep the camera clip with its date. If it happens again, call while they are there and show the letter." },
];
