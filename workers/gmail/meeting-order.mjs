// 董事会这一侧：开放的董事会会议被一两位业主搅乱（2026-12-23，r/HOA t517g1：发言限时三分钟，两位业主照样打断、骂人，董事会想强制开摄像头，甚至不想再开线上会）。
// 摄像头不是问题所在，强制它会赶走守规矩的人，有的州还必须让人用电话参加。管用的是写清楚、对每个人一样的发言规矩，加上主席照着念、照着做。
// 所以出两份：给全体业主的一页发言规矩（随议程寄出），给主席的表决动议和开场词。规矩里不点名，也写明批评董事会没有问题。
// 只有华盛顿州和明尼苏达州的条文准许警告后把人请出去；别的州只写结束这次发言、关麦，不写赶出会场。不罚款。
import { commentRule } from './owner-comment-law.mjs';

const t = (x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.;,\s]+$/, '');
const number = (x, fallback, max) => {
  const n = Number(String(x ?? '').match(/\d+/)?.[0] ?? 0);
  return n >= 1 && n <= max ? n : fallback;
};
const minutes = (n) => `${n} minute${n === 1 ? '' : 's'}`;

export function meetingOrder({ state = '', condo = false, each = '', total = '', answer = '' } = {}) {
  return { rule: commentRule(state, condo), each: number(each, 3, 30), total: number(total, 30, 240), answer: number(answer, 14, 90) };
}

/** 给董事会看的提醒，不进信。 */
export function meetingOrderNote(a = {}) {
  if (!a.state) return null;
  const { rule } = meetingOrder(a);
  return [
    rule ? '' : 'We found no law in this state on owners speaking at board meetings, so the page cites none. Check what your bylaws say.',
    a.online ? rule?.phone || 'We suggest keeping the camera optional: some owners join by phone or have no camera, and a camera does not stop an interruption. The mute button does.' : '',
    rule?.note || '',
  ].filter(Boolean).join(' ') || null;
}

/** 给全体业主的一页。 */
export function meetingOrderNotice(a = {}) {
  const { rule, each, total, answer } = meetingOrder(a);
  const online = a.online === true;
  const lines = [
    `Comment time lasts up to ${minutes(total)}. Each person has ${minutes(each)}.`,
    ...(rule?.vote ? ['If you want to speak on an item the board will vote on, tell the chair, and you will be heard before the vote.'] : []),
    online ? 'To speak, raise your hand on screen, or say your name when the chair asks who is on the phone. The chair calls on one person at a time. Everyone else is muted.' : 'To speak, sign up or raise your hand. The chair calls on one person at a time.',
    ...(online ? ['You do not need a camera. Please give your name and address when you start.'] : []),
    'Speak to the chair, about association business. You may disagree with the board and criticize its decisions. Please do not shout, insult anyone or talk over the person who has the floor.',
    `If someone does, the chair gives one warning. If it goes on, that person's turn ends${online ? ' and their microphone stays off' : ''} for the rest of comment time.${rule?.out ? ` A person who keeps disrupting the meeting after a warning may be asked to leave it (${rule.out}).` : ' They may stay and listen.'}`,
    `If a question cannot be answered at the meeting, the board will answer it in writing within ${answer} days. You can also send comments in writing at any time.`,
  ];
  return [
    `To all owners${t(a.hoaName) ? `, ${t(a.hoaName)}` : ''}`,
    '',
    'We want every owner to be heard at our board meetings, and the meeting to get its work done. This is how owner comments will work.',
    ...(rule ? ['', rule.says] : []),
    '',
    ...lines.map((x, i) => `${i + 1}. ${x}`),
    '',
    'These rules are the same for every owner and every director. Nobody is fined for speaking.',
    '',
    `The Board of Directors${t(a.hoaName) ? `, ${t(a.hoaName)}` : ''}`,
    ...(t(a.name) ? [`Sent for the board by ${[t(a.name), t(a.role)].filter(Boolean).join(', ')}`] : []),
  ].join('\n');
}

/** 给主席和其他董事：先表决，再照着念。 */
export function chairScript(a = {}) {
  const { rule, each, total, answer } = meetingOrder(a);
  const online = a.online === true;
  return [
    'To the directors:',
    '',
    'Before the meeting, put this on the posted agenda: "Vote on rules for owner comments." Attach the page for owners.',
    '',
    `The motion: "I move that the board adopt the attached rules for owner comments, ${minutes(each)} for each speaker and ${minutes(total)} in all, from this meeting on, for every owner alike." Record the vote in the minutes.`,
    '',
    'The chair reads this when comment time starts:',
    `"Comment time is open for ${minutes(total)}. Each person has ${minutes(each)}. ${online ? 'Please raise your hand on screen. I will call your name and unmute you. You do not need a camera.' : 'Please raise your hand and I will call your name.'} You are welcome to disagree with us. Please speak to me, and let others finish. If we cannot answer at this meeting, we will write to you within ${answer} days."`,
    '',
    'If someone shouts, insults or interrupts, the chair says this once:',
    '"This is your warning. You can finish your point calmly, or your turn ends."',
    '',
    'If it goes on:',
    `"Your turn has ended. ${rule?.out ? 'If this continues, you will be asked to leave the meeting. ' : 'You are welcome to stay and listen. '}You can send us the rest in writing." ${online ? 'Then mute that person and call the next name.' : 'Then call the next name.'}`,
    '',
    'Directors do not answer insults or argue back. Use the same words for every owner, friend or critic, and note each warning in the minutes with the time and what was done, not what you think of the person.',
  ].join('\n');
}
