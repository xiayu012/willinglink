/* 协会罚了很多户，可是章程里可能根本没给罚款的权力（2026-12-23，r/fuckHOA 1xll4hi，伊利诺伊八百户、一年会费 128 美元：
 * 董事会两年前从网上抄来一大本规矩，开始按天罚款。发帖人自己没被罚，替全小区查了章程，去会上要求停罚、退钱、问律师）。
 * 原来的罚款异议只管写信人自己的那一笔；问规矩怎么通过的那封，不提退钱。没有一封信是替所有被罚的人一次问清的。
 * 不断言协会没有权力：请它指出是登记文件里的哪一条；拿不出来，就在会上撤规矩、退罚款、逐户通知。
 * 规矩本身也许有道理，想要就按章程交给业主表决，这是给董事会的台阶。
 * 法条（2026-12-23 在法条库里读条文原文，56 个辖区见 law-sweeps/fining-power.mjs）：乔治亚、爱达荷、密歇根公寓、新泽西公寓、弗吉尼亚写明权力要来自小区自己的文件；
 * 其余多数州由法律直接给公寓或小区董事会这个权力，或者法律没提。伊利诺伊法律给了权力，但会费总额小的协会可能不归那部法管，两句一起写。 */
import { human } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';

export const POWER_DAYS = 14;
const t = (/** @type {unknown} */ x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.;,\s]+$/, '');
const signed = (/** @type {string[]} */ ...who) => (who.some(Boolean) ? ['', ...who.filter(Boolean)] : []);

/** @type {Record<string, { hoa?: string, condo?: string }>} */
const POWER = {
  Georgia: {
    hoa: 'If this community is governed by the Georgia Property Owners\' Association Act, O.C.G.A. §44-3-223 lets the association impose fines "if and to the extent provided in the instrument," meaning the recorded declaration.',
    condo: 'Under the Georgia Condominium Act, O.C.G.A. §44-3-76, the association may impose fines "if and to the extent provided in the condominium instruments."',
  },
  Idaho: { hoa: 'Under Idaho Code §55-3206(1), no fine may be imposed "unless the authority to impose a fine is clearly set forth in the covenants and restrictions."' },
  Michigan: { condo: 'Under MCL §559.206(c), fines against co-owners are among the remedies "the condominium documents may provide," after notice and a hearing.' },
  'New Jersey': { condo: 'Under N.J.S.A. §46:8B-15(f), a condominium association may impose reasonable fines "if authorized by the master deed or bylaws."' },
  Virginia: {
    hoa: 'Under Va. Code §55.1-1819(B), the board may assess charges for violations only to the extent the declaration, or rules duly adopted pursuant to it, "expressly so provide."',
    condo: 'Under Va. Code §55.1-1959(B), the association may assess charges for violations only to the extent the condominium instruments or the condominium\'s rules and regulations "expressly provide."',
  },
};
const ILLINOIS = '765 ILCS 160/1-30(g) lets the board of a community covered by the Common Interest Community Association Act levy reasonable fines after notice and an opportunity to be heard. Section 1-75(a) exempts an association that is organized under the General Not for Profit Corporation Act and has annual budgeted assessments of $100,000 or less, unless it elected to be covered. If you rely on the Act, please tell me whether this association is covered by it.';
export const POWER_STATES = Object.keys(POWER);
/** 该州写明罚款的权力要来自小区自己的文件的那一句；没有就是空。 */
export const finingPowerLaw = (/** @type {string} */ state, condo = false) => POWER[state]?.[condo ? 'condo' : 'hoa'] ?? '';

/** 说的是协会罚了好多户，而章程没给这个权力。 */
export const finesWithoutPower = (/** @type {string} */ said) => /\bfin(es?|ed|ing)\b/i.test(said)
  && /\b((no|without|not have( the| any)?|lacks?( the)?|(doesn'?t|does not|don'?t|do not) (give|have|allow|mention|include)|can(not|'?t)|never (had|gave))\b[^.!?]{0,60}\b(ability|power|authority|right|provision|mention|fin(e|es|ing)))\b/i.test(said.replace(/\u2019/g, "'"))
  && /\b(others|neighbou?rs|(other|several|many|most|some|multiple) (homes?|owners|homeowners|people|residents|members)|everyone|every home|all (of us|owners|homeowners))\b/i.test(said);

/** @typedef {{ rules?: string, since?: string, found?: string, budget?: string, meeting?: string, state?: string, condo?: boolean, hoaName?: string, name?: string, home?: string, today?: string }} Fines */

export function finesForAllLetter({ rules = '', since = '', found = '', budget = '', meeting = '', state = '', condo = false, hoaName = '', name = '', home = '', today = fineToday() } = /** @type {Fines} */ ({})) {
  const due = human(addDays(today, POWER_DAYS));
  const law = state === 'Illinois' && !condo ? `${ILLINOIS}${t(budget) ? ` As I understand it, the yearly total is ${t(budget)}.` : ''}` : finingPowerLaw(state, condo);
  return [
    `To the Board of Directors${t(hoaName) ? `, ${t(hoaName)}` : ''}`,
    '',
    `The association has been fining owners${t(rules) ? ` under ${t(rules)}` : ''}${t(since) ? ` since ${t(since)}` : ''}. I ask the board to settle this once for every home, instead of one fine at a time.`,
    ...(t(found) ? [`What I found in our documents: ${t(found)}.`] : []),
    '',
    `Please tell me in writing, by ${due}:`,
    '1. The section of the recorded declaration or the bylaws that lets the association fine an owner, with its wording. If you rely on rules the board adopted, also the section that lets the board adopt them. If you rely on a state law, name it.',
    '2. When those rules were adopted, by what vote, and what notice owners were given.',
    '3. How many homes have been fined, the total charged and the total collected. Please leave out names.',
    ...(law ? ['', law] : []),
    '',
    `Until the board has answered, please send no new fines, and add no late fee, lien or collection cost to the ones already sent.`,
    '',
    `If neither our documents nor the law gives that power, please do this ${t(meeting) ? `at the meeting ${/^(on|in|this|next)\b/i.test(t(meeting)) ? '' : 'on '}${t(meeting)}` : 'at the next open board meeting'}:`,
    '- Vote to withdraw the fines and the rules that depend on them.',
    '- Cancel what is unpaid, and return what was paid or credit it to each home.',
    '- Write to every home that was fined and say that this was done.',
    'Some of the rules may be good ideas. The board can still propose them to all owners, in the way our documents require for a change.',
    '',
    'Before that meeting, please ask the association\'s lawyer this one question: does our recorded declaration let us fine? Please tell owners that you have asked. Please reply to this email.',
    ...signed(t(name), t(home)),
  ].join('\n');
}

/** 给被罚过的邻居：各人把自己的数字报来，也别错过自己的期限。 */
export function finedNeighborsNote({ hoaName = '', name = '', home = '' } = /** @type {Fines} */ ({})) {
  return [
    `To my neighbors${t(hoaName) ? ` in ${t(hoaName)}` : ''}`,
    '',
    'Several homes here have been fined. I have asked the board to show the section of our documents that allows fines and, if there is none, to cancel and return them for everyone.',
    '',
    'If you were fined, please reply with:',
    '1. The date of each notice, the reason it gave, and the amount.',
    '2. Whether you paid, and when.',
    '3. Whether you were offered a hearing.',
    '4. Whether I may show your notice to the board, with or without your name.',
    '',
    'Please do not ignore a notice while we wait. Answer it in writing before its own deadline and say that you dispute it. My letter does not stop the clock on yours.',
    '',
    'If you were not fined, you can still help: come to the next board meeting, and sign the request to the board.',
    ...signed(t(name), t(home)),
  ].join('\n');
}

export const finesForAllJointItems = [
  'Show every owner the section of the recorded declaration or bylaws, or the law, that lets the association fine.',
  'Until then, send no new fines, and add no late fee, lien or collection cost to the ones already sent.',
  'If neither the documents nor the law gives that power, vote at an open meeting to withdraw the fines, and return or credit what each home paid.',
  'Take any rule the board still wants to all owners, in the way the documents require for a change.',
];
export const FINES_STEPS = [
  { title: 'Ask one question for every home', text: 'The letter asks for the section that lets the association fine. If the board has it, you will know. If not, it says what to do: stop, cancel, return, and tell each home.' },
  { title: 'Collect the numbers', text: 'Send the second letter to neighbors. A list of dates and amounts, without names, shows the board how much it may have to give back.' },
  { title: 'Fined owners still answer their own notice', text: 'Each one has a deadline of their own. “Dispute an HOA fine” writes that letter.' },
  { title: 'If the board will not decide', text: 'Use the button under the letter to let neighbors sign. With enough signatures owners can call a meeting: “Remove directors or call a vote” collects them. You do not have to want a board seat to do that.' },
];
