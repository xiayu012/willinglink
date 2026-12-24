// 对方回了、事没办成之后接哪一步（2026-12-24 读 20 帖：几乎每帖都停在“对方拒绝、说没钱、还没表决、说不归我们管”这里）。
// 只认这四种常见回法，认不出就不给步子（原来那封通知照发）。全是代码写的固定文字，不经模型。
// 规矩：不引法条，不威胁，不写后果；每一步都是业主本来就能做的事（问依据、问日期、问别的住户），信由业主自己发。
// 也说一句“他们理由站得住就回 DONE”：不替业主认定对方错了。
import { escalationTag, groupTag, newEscalationRef, newGroupRef } from './thread-tags.mjs';

/** 自动回复不算回话。 */
export const isAutoReply = (body) => /\bout of (the )?office\b|\bauto(matic)?[- ]?(reply|response)\b|\bthis (mailbox|inbox) is not monitored\b/i.test(String(body || '').slice(0, 600));

/** 只留对方这次新写的话：引用的原信里有我们自己写的句子，不能拿来认。 */
export function ownWords(body) {
  const lines = String(body || '').replace(/\r\n?/g, '\n').split('\n');
  const cut = lines.findIndex((l, i) => /^\s*>|^-{2,}\s*(Forwarded|Original) message|^From:\s.+@/i.test(l)
    || /^On .+wrote:\s*$/i.test(l) || (/^On .+/i.test(l) && /wrote:\s*$/i.test(lines[i + 1] || '')));
  return (cut >= 0 ? lines.slice(0, cut) : lines).join(' ').replace(/[’]/g, "'").replace(/\s+/g, ' ').trim();
}

// 顺序有讲究：“没钱所以不批”按没钱接；“还没表决”不能当成拒绝。
const KINDS = [
  ['no_money', /\b(no|not enough|insufficient|don't have (the )?|do not have (the )?|lack(s|ing)? (of )?(the )?)(money|funds?|funding)\b|\b(can't|cannot|can not) afford\b|\b(not|isn't|is not) (in|within) (the|this year's) budget\b|\bno (room|money) in the budget\b|\breserves? (is|are) (depleted|empty|too low)\b/i],
  ['pending', /\b(has not|hasn't|have not|haven't|not yet) (yet )?(been )?(voted|decided|discussed|reviewed|approved|met)\b|\b(will|to) (discuss|review|consider|vote on|take up)\b|\b(under|in) (review|consideration)\b|\bnext (board )?meeting\b|\bstill (looking into|reviewing|considering)\b|\bwe('ll| will) get back to you\b/i],
  ['hands_off', /\b(remain|stay)(s|ing)? neutral\b|\b(is|are) neutral\b|\bcivil (matter|issue)\b|\bbetween (the )?(neighbors|owners|homeowners|you)\b|\bnot (the |our )?(association|hoa|board|management)('s)? (responsibility|issue|matter|problem)\b|\bnot (our|the association's) (responsibility|job)\b|\b(we|the (board|association|hoa)) (does not|do not|don't|doesn't|will not|won't|cannot|can't) (get )?involved?\b/i],
  ['refused', /\b(is|are|was|were|has been|have been) (denied|rejected|declined|not approved)\b|\bdenial (stands|is final|remains)\b|\bwe (must )?(deny|decline|reject)\b|\b(we|the (board|association|hoa|committee)) (will not|won't|cannot|can't|can not|is unable to|are unable to|has denied|have denied)\b|\brequest (is )?(denied|declined)\b|\b(they|the board|the manager|the hoa|the committee) (refused|denied|rejected|declined|said no)\b/i],
];

export const replyKind = (body) => {
  const said = ownWords(body).slice(0, 4000);
  return said ? KINDS.find(([, re]) => re.test(said))?.[0] ?? '' : '';
};

const STEPS = {
  refused: {
    read: 'It reads like a no.',
    ask: 'Ask what the no rests on',
    lines: ['Please send me in writing the rule or document section this decision rests on, who decided it and on what date, and what change to my request would be approved.'],
  },
  no_money: {
    read: 'It reads like they say there is no money for it.',
    ask: 'Ask what can be done now',
    lines: ['I understand funds are limited. Please tell me in writing what can be done now and by what date, what the full fix is expected to cost, how and when the association plans to pay for it, and whether it can be done in stages.'],
  },
  pending: {
    read: 'It reads like nothing has been decided yet.',
    ask: 'Ask for the date of the decision',
    lines: ['Please tell me in writing the date of the meeting where this will be decided, put it on that agenda, and send me the wording to be voted on before the meeting.'],
  },
  hands_off: {
    read: 'It reads like they say this is not the association\'s to handle.',
    ask: 'Ask where that comes from',
    lines: ['Please tell me in writing which part of our documents puts this outside the association\'s responsibility, and who you say is responsible for it.'],
  },
};

const oneTap = (to, subject, body) => `mailto:${to.join(',')}?cc=${encodeURIComponent('contact@fretgone.com')}&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

/** 认出回法时给业主的那一段；认不出返回空数组。every 是“问问每一户”的链接（有就用它）。 */
export function stepsAfterReply(kind, { to = /** @type {string[]} */ ([]), subject = '', every = '', ref = newEscalationRef(), groupRef = newGroupRef() } = {}) {
  const s = STEPS[kind];
  if (!s) return [];
  const about = subject ? ` about "${subject}"` : ' about the matter I raised';
  const letter = [`Thank you for your reply${about}.`, '', ...s.lines, '', 'Please answer within 7 days.'].join('\n');
  const others = `I wrote to our board${about} and got a reply. If the same thing matters to you, please press Reply all with your home address and say what you think.`;
  return [
    `${s.read} If we read it wrong, or their reason is sound, reply with the single word DONE.`,
    '',
    `1. ${s.ask}. One tap, sent by you, and we watch for the answer: ${oneTap(to, `${s.ask}: ${subject || 'my earlier letter'} ${escalationTag(ref)}`, letter)}`,
    every
      ? `2. See who else it matters to. Each home answers on its own page and you see the count. Nothing goes out until you send it: ${every}`
      : `2. See who else it matters to. Add your neighbors' addresses; we count the replies and send you the total in 7 days: ${oneTap([], `Does this matter to you too? ${groupTag(groupRef)}`, others)}`,
    ...(kind === 'pending' ? [] : ['3. If enough owners want it decided by the owners, they can ask for a special meeting. We collect the signatures: https://fretgone.com/#special-meeting-preview']),
  ];
}
