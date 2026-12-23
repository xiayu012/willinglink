// 董事替另一户说话（2026-12-23，r/HOA 1swwc65，亚利桑那：94 岁、临终关怀、出不了门的住户收到“少一棵树”的通知；会长一封邮件就定了，又说大不了他自己去种）。
// 网站原来写出三封都不对：备忘录只说“这件事”，没说是什么事；改建申请写成董事“我家的一处改动”；利益冲突信把种树的事搅进去，还说要发给全体业主。
// 这件事什么时候算完：董事会对这一户书面定一次，通知书面结掉。最省事的路常常是有人去把活干了，会长自己已经开口，先接住。
// 会长没有错在“要两棵树”，规矩确实写着；缺的是全体董事定一次、给这一户一个做得到的办法。所以备忘录不指责谁，不提他拿协会的钱管湖。
// “以后人人都要例外”：请董事会把凭什么这样定写下来，下一户拿同样的事实来比。
// 她的病情不进备忘录：那是她和家人的事，由他们自己说。家人那一封用现成的公平住房法便利申请（change-request.mjs）。
import { callersNeeded, callStep } from './board-call.mjs';
import { changeRequestLetter } from './change-request.mjs';
import { human } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';

export const RESIDENT_DAYS = 10;
const t = (/** @type {unknown} */ x) => String(x ?? '').trim().replace(/\s+/g, ' ');
const HEALTH = /\b(hospice|cancer|dement\w*|alzheimer\w*|disab\w*|ill(?:ness)?|sick|dying|terminal\w*|walker|wheelchair|housebound|homebound|bedridden|frail|surgery|stroke|hospital\w*|medical\w*|diagnos\w*|mental\w*|widow\w*|lost (?:her|his|their) (?:husband|wife|spouse)|(?:[6-9]\d|1\d\d)[- ]years?[- ]old)\b/i;
const parts = (/** @type {string} */ x) => x.split(/(?<=[.!?])\s+/).filter(Boolean);
/** 去掉说病情、年纪、家里丧事的那几句。 */
export const withoutHealth = (/** @type {unknown} */ x) => parts(t(x)).filter((y) => !HEALTH.test(y)).join(' ');

const BOARD = /\bI(?:['’]m| am|['’]ve been| serve| sit)?\s*(?:currently |also |now )?(?:on|a member of|a director (?:on|of)|the (?:secretary|treasurer|vice president) (?:on|of)|one of the directors on)\s+(?:the|my|our)\s+(?:(?:hoa|condo|association)(?:['’]s)?\s+)?board\b|\bas a (?:board member|director),? I\b/i;
export const sitsOnBoard = (/** @type {string} */ said) => BOARD.test(said);
/** 他是董事，说的是别人家收到的通知。自己家也收到了就不算。 */
export function forAnotherHome(/** @type {string} */ said) {
  return sitsOnBoard(said)
    && /\b(?:resident|homeowner|owner|neighbor|widow|widower|lady|woman|man|she|he)\b[^.!?\n]{0,120}\b(?:got|gets|received|was sent|has|was given|was fined|is being fined)\b[^.!?\n]{0,60}\b(?:violation|notice|fined?|warning)\b/i.test(said)
    && !/\bI (?:got|received|was sent|was given|was fined)\b[^.!?\n]{0,60}\b(?:violation|notice|fined?|warning)\b/i.test(said);
}
export const residentFrail = (/** @type {string} */ said) => /\b(?:hospice|housebound|homebound|bedridden|disab\w*|wheelchair|walker|dementia|alzheimer\w*|terminally ill|stroke|cancer)\b/i.test(said);
/** 有人说过愿意自己动手（“he'll plant it himself”）。 */
export const helpOffered = (/** @type {string} */ said) => /\b(?:he|she|they|I|we|president|neighbors?|volunteers?)(?:['’]ll|['’]d| will| would| can| could| offered to| is willing to| are willing to)\s+(?:gladly |happily |just )?(?:plant|fix|do|mow|paint|repair|clean|trim|pay for|buy)\b[^.!?\n]{0,40}\b(?:himself|herself|themselves|myself|ourselves|for (?:her|him|them|free))\b/i.test(said);
/** 家人自己写时怎么称呼她：她女儿来找我 → “my mother”。 */
export function familyCalls(/** @type {string} */ said) {
  const m = said.match(/\b(her|his) (?:[a-z-]+ ){0,2}(?:daughter|son)\b/i);
  return m ? (/her/i.test(m[1]) ? 'my mother' : 'my father') : '';
}
/** 模型没填时，拿他自己说通知的那几句。 */
export const noticeSaid = (/** @type {string} */ said) => parts(t(said)).filter((x) => !HEALTH.test(x) && !/\bI\b|\?$/.test(x) && /\b(?:violation|notice|require[sd]?|requirement|guidelines?|CC&Rs?|has \d+)\b/i.test(x)).slice(0, 4).join(' ');

export function residentNoticeMemo({ issue = '', helper = false, position = '', state = '', seats = '', joined = '', hoaName = '', name = '', role = '', today = fineToday() }) {
  const due = human(addDays(today, RESIDENT_DAYS));
  const [i, p] = [withoutHealth(issue), withoutHealth(position)];
  const end = (/** @type {string} */ x) => (/[.!?]$/.test(x) ? x : `${x}.`);
  const who = { state, role, seats, joined };
  return [
    hoaName ? `To every member of the Board of Directors, ${hoaName}` : 'To every member of the Board of Directors', '',
    'I am writing as a director, to all of us, about a notice sent to one home.',
    ...(i ? [end(i)] : []),
    'As far as I know, the board has not reviewed or voted on it. I am not asking us to ignore the rule. I am asking us to decide this once, together, and to close it.',
    ...(p ? [`My position: ${end(p)}`] : []),
    '',
    `I ask the board, by ${due}, to:`,
    '1. Put this notice on the agenda of the next board meeting and vote on one written answer. Until then, add no fine and send no further notice about it.',
    '2. Choose the answer that settles it with the least burden on the owner:',
    helper
      ? '   - The work is done for the owner at no charge. One of us has already offered to do it, and I suggest we accept. We need the written permission of the owner or the family first, and we should agree on the place, the kind, and who looks after it afterwards.'
      : '   - The work is done for the owner at no charge, by volunteers or by the association\'s contractor, with the written permission of the owner or the family. We should agree on the place, the kind, and who looks after it afterwards.',
    '   - What is there now is accepted, if our documents or guidelines allow an alternative or a case by case approval.',
    '   - More time is given, to a date we set.',
    '3. Write down what the answer rests on: the rule, what is there now, and the part of our documents that allows it. The next request is then measured the same way, so one answer does not bind us for every home.',
    '4. Tell the owner, or the person the owner names, in writing that the notice is closed, or what is left to do and by when.',
    '5. Record the vote and each director\'s position in the minutes.',
    ...(callersNeeded(who) !== undefined ? ['', ...callStep(who, due)] : []),
    '',
    'I have left the owner\'s personal circumstances out of this memo. The owner or the family will write about them if they wish, and we should keep what they send private.',
    '',
    'Please keep this memo with the board\'s records and reply to all.',
    '', ...[name, role || 'Director', hoaName].filter(Boolean),
  ].join('\n');
}

/** 给住户或家人、用他们自己名义寄的那一封。 */
export function residentFamilyLetter({ person = '', helper = false, state = '', hoaName = '', today = fineToday() }) {
  return {
    title: 'For the owner or the family: their own request, in their own name',
    recipient: 'The board and the manager, sent by the owner or the family',
    subject: 'Request for a reasonable accommodation about a notice',
    body: changeRequestLetter({
      change: 'service', disability: true, person, state, hoaName, today,
      details: `one of these about the notice we received, whichever the board can do soonest: accept what is there now; ${helper ? 'let the person who offered do the work, with our written permission and at no charge' : 'let someone do the work for us, with our written permission and at no charge'}; or give us more time. Please add no fine while you decide`,
    }),
  };
}
