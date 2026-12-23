// 董事会不开会、不通知、不让业主旁听、不给会议记录（2026-12-17，覆盖地图：语义近邻里这类帖子很多，
// 现有“召开特别会议”解决不了“董事会该公开开会却不开”）。业主写给董事会和物业：请按规则开会、通知、公开、给记录。
// 只写读过原文的条文：加州 Civil Code §§4910(a)、4920(a)(d)、4925、4950(a)（2026-12-17，law-notes.mjs 的 MEETINGS_CA）；
// 佛州 Fla. Stat. §720.303(2)(a)(b)(c)1、(4)(a)6、(5)(a)（2026-12-18 读自 leg.state.fl.us，该页标到 ch. 2026-14；MEETINGS_FL）。佛州公寓适用的是 chapter 718，没读过，信里只说“如果是 chapter 720 的 HOA”。
// 委员会：佛州 §720.303(2)(a) 明文覆盖审批建筑申请或决定花钱的委员会；AZ、VA、WA 的同类条文见 law-notes（2026-12-19）。
// 别的州一律不引条文（没读过）：信只要求书面说明会议安排、通知方式、业主能否旁听发言、最近 12 个月的会议记录。信不留 [方括号]，没填的整句省掉。
import { addDays, fineToday } from './fine-dispute.mjs';
import { human } from './dates.mjs';
import { sayEntries } from './knowledge.mjs';
import { LAW_NOTES } from './law-notes.mjs';

export const MEETING_DAYS = 14;
export const MEETING_PROBLEMS = {
  none: 'The board is not holding meetings',
  notice: 'The board does not give notice of its meetings',
  closed: 'Owners are not allowed to attend or speak',
  removed: 'I was removed, muted or locked out of a meeting',
  muted: 'Owners can listen but are muted or cannot ask questions',
  minutes: 'The board does not share minutes',
  nominutes: 'A meeting was held but no minutes were taken',
  outside: 'The board decides things without a meeting',
  results: 'An election was held, but owners were not told who is on the board',
  annual: 'There is no yearly owners\' meeting or election',
  penalties: 'The board fines owners or records liens, and I found no provision for it',
  committee: 'A design review or spending committee meets without owners',
};
// 2026-12-23（r/HOA s4nbwy：1974 年的老小区，二十来年没有年会和选举，董事会却在罚款、为 25 美元登记留置，开会只在董事家里、不让人去）。
// 这种多半是几位老邻居一直没人接手，不是存心夺权：信里请它定年会日期，也写明我愿意帮忙；章程写了什么由业主自己摘，我们不替他断定。
// 罚款和留置只问“依据哪一条”，不说无效：章程里没有罚款条款，州法也可能给了权力，留置权更常常来自法律。
// 2026-12-23（r/HOA 12ektno：选举办过了，谁当选没人公布，社区网站上也没有名单，三年只开过两次会；物业说“去找董事会”，可谁是董事都不知道）。
// 只勾“没有年会或选举”会写成“没有选举”，与事实相反，所以另列一种。信只能先到物业手里，所以请物业转给每位董事，并回一句已经转了。
const RESULTS_UNTOLD = /\b(?:never|not|didn['’]t|nobody|no one)\b[^.!?\n]{0,50}\b(?:announced?|told|informed?|posted|published|said|know)\b[^.!?\n]{0,50}\b(?:who (?:won|was elected|is on the board)|winners?|(?:election )?results)\b/i;
/** 他没勾、原话里却说了的毛病。只认说得很明白的。 */
export const meetingProblemsSaid = (/** @type {string} */ said) => [
  /\b(?:never|no|not|hasn['’]t|haven['’]t|without)\b[^.!?\n]{0,60}\b(?:annual (?:owners['’]? )?meetings?|elections?)\b/i.test(said.replace(RESULTS_UNTOLD, '')) && 'annual',
  RESULTS_UNTOLD.test(said) && 'results',
  /\b(?:CC&?Rs?|bylaws|covenants|documents|declaration)\b[^.!?\n]{0,40}\b(?:say nothing|nothing|no (?:language|provision|mention|word)|(?:do|does) not (?:say|mention|allow))\b[^.!?\n]{0,40}\b(?:fin(?:es?|ing)|penalt\w+|liens?)\b/i.test(said) && 'penalties',
  // 没发通知，或只叫了几个人。
  /\b(?:no|without|never) (?:send(?:s|ing)? )?(?:a )?notice\b|\bsends? no notice\b|\b(?:(?:does|do)(?: not|n['’]t)) (?:send (?:out )?|give )(?:a )?notice\b|\b(?:only invit\w+|invit\w+ (?:just |only )(?:one|two|a few|some|certain))\b|\bselectively (?:notif|notic|invit)\w+/i.test(said) && 'notice',
  /\b(?:asked|wanted|tried)\b[^.!?\n]{0,40}\b(?:attend|come to|go to|sit in on)\b[^.!?\n]{0,40}\b(?:board )?meetings?\b[^.!?\n]{0,40}\b(?:said no|told (?:me|us) no|refused|could not|couldn['’]t|cannot|can['’]t)\b/i.test(said) && 'closed',
].filter(Boolean);

const t = (x) => String(x || '').trim().replace(/[.\s]+$/, '');

// 董事会关门多半不是要藏东西，是怕会开成吵架（1dcktqp：两任主席都说“不想让闹事的人搞乱”）。光要求开放，它照样说不；
// 所以把它担心的事当真，直接给一套能点头的开法：先收问题、限时、同一套规矩管所有人、该关门谈的照旧关门谈。只请它试一次。
// 有法条要求开放的州，不说“试一次再决定”：那是把业主已有的权利让出去。
const FORMAT = (/** @type {string} */ reason, /** @type {boolean} */ law) => [
  reason ? `The reason given for keeping meetings closed is this: ${reason}. That concern can be met without closing the meeting. I propose this format:` : 'If the worry is that an open meeting would get out of hand, I propose this format:',
  // 在董事家里开会，不想让人进门，是人之常情：换个地方就行。
  ...(/\b(home|house|living room|kitchen)s?\b/i.test(reason) ? ['- The board meets somewhere other than a director\'s home, such as a library or school room, or by phone or video.'] : []),
  '- Owners send questions a few days ahead, and the board answers them first.',
  '- Then there is a 30-minute question period, two minutes for each owner, with the same limit for everyone.',
  '- One person who is not in the argument runs the clock. After one warning, someone who keeps interrupting can be muted or asked to leave.',
  '- Legal advice, staff matters and one owner\'s fine or account stay in a closed session.',
  law ? 'This is only about how the question period runs. It does not replace what the law above requires.' : 'Please try it at the next meeting, in person or online, and then decide whether to keep it.',
];

/** 每一户的事：请邻居一起签。只写大家共有的请求，不写谁的不是。 */
export const openMeetingsJointItems = (/** @type {string[]} */ problems = []) => [
  'Hold board meetings that owners may attend, and send every owner the date and the agenda ahead of time',
  'Give owners a question period with a time limit that is the same for everyone, starting with questions sent in ahead',
  ...(problems.includes('muted') || problems.includes('removed') ? ['At online meetings, let owners unmute to speak in turn'] : []),
  'Share the minutes of each meeting with all owners',
  ...(problems.includes('results') ? ['Tell every owner the result of the last election and who is on the board, with each role and term, and keep that list on the community website'] : []),
  ...(problems.includes('annual') ? ['Set the date of the next annual owners\' meeting, with an election of directors and the budget on the agenda, and mail the notice to every owner'] : []),
  ...(problems.includes('penalties') ? ['Show all owners the provision that allows fines and liens, and the written steps the board follows before it uses them', 'Until then, add no new fines and record no new liens'] : []),
];

/** 知识条目：开会出了哪种毛病（problems）→ 信里怎么说（raised）、要对方答什么（ask）。没有 when 的每封都要。
 * @type {import('./knowledge.mjs').Entry[]} */
export const MEETING_ENTRIES = [
  { slot: 'raised', when: { problems: ['none'] }, say: 'I do not know of any board meeting held recently' },
  { slot: 'raised', when: { problems: ['notice'] }, say: 'owners are not given notice of board meetings' },
  { slot: 'raised', when: { problems: ['closed'] }, say: 'owners are not allowed to attend or speak' },
  { slot: 'raised', when: { problems: ['removed'], when: true }, say: 'I was removed, muted or locked out of the meeting on {when}' },
  { slot: 'raised', when: { problems: ['removed'], when: false }, say: 'I was removed, muted or locked out of the meeting' },
  { slot: 'raised', when: { problems: ['muted'] }, say: 'owners can listen but are muted or cannot ask questions' },
  { slot: 'raised', when: { problems: ['minutes'] }, say: 'minutes are not shared' },
  { slot: 'raised', when: { problems: ['nominutes'], since: true }, say: 'a meeting was held ({since}) and I understand no minutes were taken' },
  { slot: 'raised', when: { problems: ['nominutes'], since: false }, say: 'a meeting was held and I understand no minutes were taken' },
  { slot: 'raised', when: { problems: ['outside'] }, say: 'decisions seem to be made without a meeting' },
  { slot: 'raised', when: { problems: ['results'] }, say: 'an election was held and owners were not told who is on the board' },
  // 选举办过了，就不能再说“没有选举”。
  { slot: 'raised', when: [{ problems: ['annual'] }, { problems: ['results'] }], say: 'I do not know when the next annual owners\' meeting is' },
  { slot: 'raised', when: { problems: ['annual'] }, not: { problems: ['results'] }, say: 'I do not know of any recent annual owners\' meeting or election of directors' },
  { slot: 'raised', when: { problems: ['penalties'] }, say: 'owners are being fined or have liens recorded, and I did not find the provision for it in the documents I read' },
  { slot: 'raised', when: { problems: ['committee'] }, say: 'a committee that decides requests or spending meets without owners' },

  { slot: 'ask', when: { problems: ['results'] }, say: 'The result of the last election: its date, the candidates, the votes for each one, and who was elected.' },
  { slot: 'ask', when: { problems: ['results'] }, say: 'The name, role and end of term of every current director and officer, sent to all owners and kept on the community website, with one address that reaches the whole board.' },
  { slot: 'ask', when: { problems: ['annual'] }, say: 'The date of the next annual owners\' meeting, with an election of directors and the budget on the agenda, and the date the notice will be mailed to every owner.' },
  { slot: 'ask', when: { problems: ['annual'] }, not: { problems: ['results'] }, say: 'The names of the current directors, and when and how each was last elected or appointed.' },
  { slot: 'ask', when: { problems: ['annual'] }, say: 'The minutes of the last annual meeting and the last budget that was approved.' },
  { slot: 'ask', when: { problems: ['penalties'] }, say: 'The provision, with its wording, that allows the association to fine owners, and the one it relies on to record liens, with the written steps it follows first. If there is no such provision, please say so. Until this is answered, please add no new fines and record no new liens.' },
  { slot: 'ask', when: { problems: ['removed'] }, say: 'The reason I was removed or kept out, who decided it, and the rule it rests on. Please keep any recording, chat and attendance log of that meeting, and confirm in writing that I will be admitted to the next one and how to join.' },
  { slot: 'ask', say: 'The date, time and place of the next board meeting, with its agenda, and how owners will be notified of it.' },
  // 只通知几个人、要自己猜时间的（2026-12-23，113veng 北卡 50 户）：要的是每一户同时收到。
  { slot: 'ask', when: { problems: ['notice'] }, say: 'From now on, notice of every board meeting, with the time and any online link, sent to every owner at the same time, not only to some.' },
  { slot: 'ask', say: 'Confirmation, in writing, that owners may attend the open part of board meetings and speak at them.' },
  { slot: 'ask', when: { problems: ['muted'] }, say: 'Confirmation that at the next owners\' meeting owners can ask questions and be heard by everyone, and that questions sent in ahead will be read out and answered.' },
  { slot: 'ask', when: { problems: ['nominutes'] }, say: 'Written confirmation of whether minutes were kept for that meeting, and, if none were, copies of every other record of it: the notice, the sign-in or attendance list, the ballots or vote count, any recording and any presentation shown.' },
  { slot: 'ask', when: { from: true }, not: { problems: ['nominutes'] }, say: 'The minutes of the board meetings held in the last 12 months (I understand this has been going on since {from}), or a statement that no meetings were held.' },
  { slot: 'ask', when: { from: false }, not: { problems: ['nominutes'] }, say: 'The minutes of the board meetings held in the last 12 months, or a statement that no meetings were held.' },
  { slot: 'ask', say: 'The schedule of regular board meetings for the coming year.' },
  { slot: 'ask', when: { problems: ['committee'] }, say: 'The meeting dates and minutes of the architectural or other committee that decides owners\' requests or spends association money, and how owners can attend.' },
  { slot: 'ask', when: { problems: ['outside'] }, say: 'A list of the decisions the board made since then, and the date of the meeting at which each was made.' },
];

export function openMeetingsLetter({ problems = /** @type {string[]} */ ([]), since = '', when = '', reason = '', bylaws = '', help = false, state = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = addDays(today, MEETING_DAYS);
  const law = /** @type {Record<string, string>} */ (LAW_NOTES.open_meetings)[state] || '';
  const has = (k) => problems.includes(k);
  // 说得长的（“一年只剩一次网上会”）是一件事，不是一个时间：单独成句，别塞进 since 后面的括号（2026-12-23，1dcktqp）。
  const story = t(since).split(/\s+/).length > 6 && !has('nominutes') ? t(since) : '';
  const from = story ? '' : t(since);
  const facts = { problems, when: t(when).replace(/^on /i, ''), since: t(since), from };
  const raised = sayEntries(MEETING_ENTRIES, 'raised', facts);
  const asks = sayEntries(MEETING_ENTRIES, 'ask', facts);
  return [
    hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager',
    '',
    `I am asking the board to hold its meetings, tell owners about them and open them to owners${law ? ', as the rules require' : ''}${raised.length ? `: ${raised.join('; ')}` : ''}.`,
    ...(has('results') ? ['To the manager: owners have not been told who the directors are, so please forward this letter to each of them and tell me the day you did.'] : []),
    ...(story ? [`${/^(i|my|we|our|the|they|it|board|owners?|all|there|since|for|in|at|now|after|this|these|only|a|an|one)\b/i.test(story) ? '' : 'What has happened: '}${story.charAt(0).toUpperCase()}${story.slice(1)}.`] : []),
    ...(t(bylaws) ? [`What our governing documents say: ${t(bylaws)}.`] : []),
    ...(law ? ['', law] : []),
    '',
    `Please send me, by ${human(due)}:`,
    ...asks.map((a, i) => `${i + 1}. ${a}`),
    ...(t(reason) || has('closed') || has('muted') ? ['', ...FORMAT(t(reason), Boolean(law))] : []),
    '',
    ...(help ? ['Running an association is unpaid work, and it is easy for a yearly meeting to slip. I am willing to help set this one up: finding a room, mailing the notice and checking owners in.', ''] : []),
    // 2026-12-18 jimmy：信里写明后果。开会的事全体业主都有份：不答复就发给所有业主、征集召开特别会议的签名。
    `If I have no answer by ${human(due)}, I will send this letter to the other owners and start collecting signatures to call a special meeting of the owners.`,
    '',
    'Please reply to this email.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}

/** 第二封：给每一户（2026-12-23，s4nbwy）。多年没有年会的小区，光写给那几位董事走不到头：年会要全体业主到场、要有人愿意接手才开得成。
 *  不怪现在的董事；只说自己问了什么，请每一户说来不来、愿不愿意帮忙。罚款和留置的信只请他们留着，不问缘由。 */
export function ownersMeetingNote({ problems = /** @type {string[]} */ ([]), bylaws = '', hoaName = '', name = '', home = '' }) {
  if (!problems.includes('annual')) return null;
  return [
    hoaName ? `To every owner in ${hoaName}` : 'To every owner in our community',
    '',
    'As far as I know, we have not had an annual owners\' meeting or an election of directors in a long time. I have asked the board in writing to set a date. This is not about blaming the people who kept things going. It is about all of us having a say in who runs the association and how our money is spent.',
    ...(t(bylaws) ? ['', `What our governing documents say: ${t(bylaws)}.`] : []),
    '',
    'Please reply to me with:',
    '1. Whether you would come, or send a proxy if our documents allow it, and which evenings or weekends suit you. A meeting usually counts only if enough homes take part.',
    '2. Whether you would serve as a director, or help for one evening with the notices, the sign-in table or the vote count.',
    '3. Whether you have received any notice of an owners\' meeting in recent years, and when. If I am wrong about this, please tell me.',
    ...(problems.includes('penalties') ? ['4. Whether you have received a letter about a fine or a lien, and its date. You do not need to tell me what it was about. Please keep the letter.'] : []),
    '',
    'If you rent out your home, please give me the address or email where a notice will reach you.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}
