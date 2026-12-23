/* 审批委员会开会（2026-12-23，r/HOA 1189v1s 佛州）：委员一向在网上一件件点批准，住户问为什么没有能旁听的会。
 * 网站只能在聊天里说“要开会”，写不出要贴出去的东西。事情办完：每户知道几时开、怎么旁听、哪些事会上定。
 * 办法：一页给全体业主的开会通知，一页委员会照着通过的做法（常规件一张清单一起表决，有异议的单独谈，记纪要）。
 * 只引 law-notes 里开会那段（佛州 §720.303(2) 已读原文，写明审批建筑申请的机构同样要开放）；没有那段的州不引法条。
 * 不写“以前网上批的都无效”：没有读到这样的话。 */
import { LAW_NOTES } from './law-notes.mjs';

const t = (/** @type {unknown} */ x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.\s]+$/, '');

/** @typedef {{ committee?: string, when?: string, where?: string, online?: string, state?: string, hoaName?: string, name?: string }} CommitteeFacts */

export function committeeMeetingNotice(/** @type {CommitteeFacts} */ a = {}) {
  const who = t(a.committee) || 'architectural committee';
  return [
    t(a.hoaName) ? `To every owner in ${t(a.hoaName)}` : 'To every owner', '',
    `The ${who} will decide requests at meetings that owners may attend.`, '',
    `When: ${t(a.when) || 'once a month when requests are waiting; we will post the date and time'}.`,
    `Where: ${t(a.where) || 'we will post the place with each agenda'}.${t(a.online) ? ` You can also join online: ${t(a.online)}.` : ''}`, '',
    'How it works:',
    '- You can still send your request online at any time.',
    '- The agenda, with every address and what is asked, is posted before the meeting.',
    '- Requests that meet the written rules are voted on together. Anyone on the committee can pull one out to discuss it.',
    '- You may attend and speak on an item on the agenda.',
    '- Each decision is written in the minutes, and the owner who asked is told in writing. A refusal says which rule it rests on.', '',
    ...(t(a.name) ? [t(a.name)] : []), `For the ${who}`,
  ].join('\n');
}

/** 第二页：委员会第一次会上通过的做法，附有条文的州的原话。 */
export function committeeProcedure(/** @type {CommitteeFacts} */ a = {}) {
  const who = t(a.committee) || 'architectural committee';
  const law = /** @type {Record<string, string>} */ (LAW_NOTES.open_meetings)[a.state ?? ''] || '';
  return [
    `Motion for the ${who}: how we meet and decide`, '',
    '1. Requests come in online. No request is approved or refused by clicking in the system or by email.',
    '2. We meet when requests are waiting, and post the agenda in the community ahead of the meeting, with the notice period the law and our bylaws require.',
    '3. Requests that meet the written rules go on one list and are voted on together. Any member may move one off the list.',
    '4. We check the deadline our documents give for answering a request, and meet in time to keep it.',
    '5. We keep minutes with each vote.',
    '6. Requests approved outside a meeting are listed at the first meeting and voted on there, so the owners who got them have a recorded decision.',
    ...(law ? ['', law] : []),
  ].join('\n');
}
