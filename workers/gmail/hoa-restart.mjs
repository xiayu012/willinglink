/* 多年没人管的协会重新办起来（2026-12-23，r/HOA tilk0u：22 户，一人占 13 户，二十年前被州里注销，现在请律师重办，有一户到处说“新的协会是自愿的”）。
 * 同类帖子两边都有：f6dj9p、1ekpebg 想办起来；1sxckk2、b0m048 是没人告诉他就来要钱、要拆围栏的住户。那几家要的正是这封信里该有的：登记件、州里的确认、谁选的董事、过去的事追不追。
 * 所以不替谁断言“你必须加入”：州里的公司登记和登记在地上的声明是两件事，答案在声明里，把纸寄给每一户。
 * 另一封给正在办手续的律师：恢复旧公司还是另立新公司（另立的怎么接到旧协会的权力）、声明有没有到期、没有董事时谁能召集、一个人占多数怎么计票。不引没读过的法条，只问。
 * 注释不用 // 开头，同 good-standing.ts。 */
import { human } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';
import { standingRule } from './good-standing.mjs';

export const RESTART_DAYS = 14;
export const FILED = {
  unsure: 'I do not know yet',
  back: 'The old association was put back in good standing',
  fresh: 'A new association was formed',
};
const line = (/** @type {unknown} */ x) => String(x ?? '').replace(/\s+/g, ' ').trim().replace(/[.,;\s]+$/, '');

/** @typedef {{ state?: string, status?: string, filed?: string, bigOwner?: string, hoaName?: string, name?: string, home?: string, today?: string }} RestartFacts */
const sign = (/** @type {RestartFacts} */ p) => { const s = [line(p.name), line(p.home)].filter(Boolean); return s.length ? ['', ...s] : []; };
const status = (/** @type {RestartFacts} */ p) => line(p.status).replace(/^(?:it|the (?:hoa|association)|we|has been|was|is)\s+(?:(?:has been|have been|was|were|is|are)\s+)?/i, '');
/** 恢复了旧公司、条文也写明等于没断过的，才引州法。 */
const law = (/** @type {RestartFacts} */ p) => { const r = standingRule(p.state); return p.filed === 'back' && r?.law && !['new', 'gap', 'suspended'].includes(r.kind ?? '') ? r.law : ''; };
/** “one owner holds 13 of the 22 homes”放在句首。 */
const big = (/** @type {RestartFacts} */ p) => { const s = line(p.bigOwner); return s ? s.charAt(0).toUpperCase() + s.slice(1) : ''; };

export function restartLetter(/** @type {RestartFacts} */ p) {
  const due = human(addDays(p.today || fineToday(), RESTART_DAYS));
  const who = line(p.hoaName);
  const proof = p.filed === 'back' ? "The state's confirmation that our original association is active again."
    : p.filed === 'fresh' ? 'The papers of the new association, and the recorded document that gives it the powers the declaration gave to the original one.'
      : "The state's record, and a statement of whether our original association was put back or a new one was formed. If it is a new one, also the recorded document that gives it the original one's powers.";
  return [
    `To every owner${who ? ` in ${who}` : ' in our neighborhood'}`, '',
    `Nobody has run our association for some years${status(p) ? `, and the state's record shows it as ${status(p)}` : ''}. Some of us are putting it back in order. I am writing to every home, including owners who doubt it, so that we all look at the same papers.`, '',
    "The state's business record and the declaration recorded on our lots are two different things. The first says whether the corporation is active. The second says whether each home has to belong and pay. So please do not rely on anyone who says it is voluntary, or that it is not, until you have read the declaration.",
    ...(law(p) ? ['', law(p)] : []), '',
    'With this letter you get:',
    '1. The recorded declaration and its amendments, with the recording number, the page that lists our lots and the page about membership and dues.',
    `2. ${proof}`,
    '3. A short list of what we share, what it costs a year and what the association has in the bank.', '',
    'This is what I will propose at the first owners\' meeting:',
    '1. Every home gets written notice of the meeting, and any owner may stand for the board.',
    `2. Votes are counted the way the declaration says, and the count is shown to everyone.${big(p) ? ` ${big(p)}, so owners should see how those votes were cast.` : ''}`,
    '3. No dues, fines or late fees for the years when nobody ran the association, and no action over what was built or kept at a home in those years.',
    '4. No rule is enforced until the elected board has sent it to every home with the date it starts.', '',
    `Please tell me by ${due}:`,
    '1. The best email and mailing address for you.',
    '2. Which evenings suit you for the meeting, and whether you would serve on the board.',
    '3. If you believe your home is not bound, which paper says so. Please send me a copy. The question goes to the lawyer, and every owner gets the answer.', '',
    'If the declaration makes every home a member, that holds for all of us, whether we like it or not. If it does not, I will tell every owner that too.', '',
    'Please reply to me.', ...sign(p),
  ].join('\n');
}

/** 给办手续的律师：回答要能转给每一户。 */
export function restartLawyer(/** @type {RestartFacts} */ p) {
  const r = standingRule(p.state);
  const who = line(p.hoaName) || 'our association';
  const seen = p.filed === 'back' ? 'I understand the original corporation was put back in good standing.' : p.filed === 'fresh' ? 'I understand a new corporation was formed.' : '';
  return [
    'To the lawyer handling the filing', '',
    `I own a home in the community. ${who.charAt(0).toUpperCase() + who.slice(1)} was not run for years${status(p) ? ` (state record: ${status(p)})` : ''} and is being started again.${seen ? ` ${seen}` : ''} Some owners say it is now voluntary. Please answer these in writing, in a form we can send to every owner:`, '',
    `1. Was the original corporation put back, or is this a new one?${r?.cite ? ` Is ${r.cite} the right law for putting it back, and is there still time?` : ''}`,
    '2. If it is a new one, which recorded document or owners\' vote gives it the powers the declaration gave to the original association?',
    '3. Is the recorded declaration still in force on every lot, or did it expire or need a renewal? Please name the provision and the law.',
    '4. Which provision makes each home a member and obliges it to pay?',
    '5. With no elected board in place, who may call the first owners\' meeting, with how much notice, and how many owners must take part?',
    `6. How are votes counted when one owner holds several homes?${big(p) ? ` ${big(p)}.` : ''}`,
    '7. Which rules can still be enforced after years without enforcement, and from what date? What about things that were already there?', '',
    'Until owners have these answers and an elected board, I ask that no demand for dues, fine or lien goes out in the association\'s name.', '',
    'If you do not act for the association but for one owner, please tell me that first.', ...sign(p),
  ].join('\n');
}

/** 说话的人这一边在把协会重新办起来，不是被重办的协会找上门的住户。 */
export function restartingHoa(/** @type {string} */ said) {
  const s = String(said ?? '').replace(/[\u2018\u2019]/g, "'");
  const verb = '(?:re-?start|reviv|resurrect|re-?activat|re-?form|reinstat|re-?establish)\\w*|(?:start|bring|get|set)\\w* (?:it |(?:our|the|an|a|this) (?:old |former )?(?:hoa|association) )?(?:back|up|going)? ?again|bring\\w* (?:our|the) (?:hoa|association) back';
  const org = '(?:hoa|association)';
  const about = new RegExp(`(?:${verb})[^.!?\\n]{0,40}\\b${org}\\b|\\b${org}\\b[^.!?\\n]{0,40}(?:${verb})`, 'i');
  if (!about.test(s) || !/\b(?:dissolved|defunct|inactive|dormant|not (?:been )?(?:active|run)|nobody (?:ran|has run)|lapsed|died)\b/i.test(s)) return false;
  const against = /\b(?:demanding|threaten\w*|forc(?:e|ing) (?:me|us|everyone)|we (?:were|are) (?:livid|terrified)|(?:can|could) they|remove (?:all|the) .{0,30}requirements|want(?:s|ed)? (?:me|us) to (?:pay|take|remove))\b|\bmy fence\b/i;
  const mine = new RegExp(`\\b(?:i|we)(?:'re| are|'m| am|'ve| have|'d like| would like| want)?(?: been)?(?: trying| working| hoping| planning| looking)?(?: to)? (?:${verb})`, 'i');
  const doubter = /\b(?:homeowners?|owners?|guy|man|woman|neighbou?rs?|people|they|he|she)\b[^.!?\n]{0,160}\b(?:(?:totally |completely |just )?voluntary|do(?:es)?(?:n't| not) (?:think it )?appl(?:y|ies)|has no powers?|no authority)\b/i;
  return (mine.test(s) || doubter.test(s)) && !against.test(s);
}
