// 业主一起办一件事（2026-12-17 jimmy：模仿 Zoom 是大家一起开会，我们是大家一起做具体的事）。
// 先做「一起解散或修改章程」：解散要全体业主投票、要律师、要贷款方同意，一个业主做不了。
// 三封草稿都从业主自己的邮箱发：给全体业主的邀请、给律师的“一群业主想合聘你”的询价、给贷款方的通知和询问。
// 不引法条（没读过各州解散条文），不给法律意见，不说「必须经贷款方同意」——只问「是否需要」。信不留 [方括号]，没填的整句省掉。
import { addDays, fineToday } from './fine-dispute.mjs';
import { human } from './dates.mjs';

export const GROUP_DAYS = 14;
export const GROUP_GOALS = {
  dissolve: 'dissolve the association',
  amend: 'change the governing documents',
  other: 'decide something together about the governing documents',
  request: 'ask the board for something together',
  poll: 'ask the owners one question and count the answers',
};
export const GROUP_TO = { owners: 'The other owners', lawyer: 'A lawyer', lender: 'The lender', board: 'The board (a joint letter)' };
const t = (x) => String(x || '').trim().replace(/[.\s]+$/, '');
const COUNTED = 'I am copying FretGone, a service that keeps the count of replies for me, so please use Reply all. It only counts your answer and shares it with me.';
const cap = (x) => { const v = t(x); return v ? v.charAt(0).toUpperCase() + v.slice(1) : ''; };

export function groupActionLetter({ to = 'owners', goal = 'dissolve', why = '', ask = '', signers = '', accounts = '', counted = false, hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = addDays(today, GROUP_DAYS);
  const what = GROUP_GOALS[goal] || GROUP_GOALS.dissolve;
  const community = hoaName ? t(hoaName) : 'our community';
  const sign = [name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : [];
  // 联名请求：goal 是 request 时，给董事会的是一封联名信，给邻居的是请他们签名。
  const signerLines = String(signers || '').split(/[;\n]+/).map((x) => x.trim()).filter(Boolean).slice(0, 12);
  // 问全体业主一个问题并计数（董事会或业主都能发）：只是民调，不是章程里的正式投票。
  if (goal === 'poll' && to === 'owners') {
    return [
      'Dear neighbors,',
      '',
      `I would like to ask all owners one question${ask ? `: ${t(ask)}?` : '.'}${why ? ` ${cap(why)}.` : ''}`,
      '',
      `Please reply to this email by ${human(due)} with Yes, No, or I need more information, and add any comment after it.`,
      '',
      ...(counted ? [COUNTED, ''] : []),
      'This is only a poll to hear from owners. It is not a vote under our governing documents, and nothing will be decided by it alone.',
      ...sign,
    ].join('\n');
  }
  // 联名写给董事会：不管目的是解散、改章程还是问大家一句话，都得是写给董事会的信（2026-12-21 逐封读信时发现：选了董事会，出来的是“亲爱的邻居”）。
  if (to === 'board') {
    const wish = goal === 'dissolve' ? 'call a meeting of the owners to discuss and vote on whether to dissolve the association'
      : goal === 'amend' ? `call a meeting of the owners to discuss and vote on a change to the governing documents${ask ? `: ${t(ask)}` : ''}`
        : goal === 'poll' ? ask ? `put this question to all owners and share the result: ${t(ask)}` : 'put a question to all owners and share the result' : t(ask);
    return [
      hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager',
      '',
      `We are owners in ${community}. Together we ask the board${wish ? ` to ${wish}` : ' to act on the request below'}${why ? `. ${cap(why)}` : ''}.`,
      ...(t(accounts) ? ['', 'What homes have reported:', ...String(accounts).split('\n').map((x) => x.trim()).filter(Boolean).map((x) => `- ${x}`)] : []),
      '',
      `Please reply in writing, by ${human(due)}, to the first person who signed below, and tell us the date of the board meeting at which this will be discussed.`,
      '',
      'Signed by owners:',
      ...(signerLines.length ? signerLines.map((x, i) => `${i + 1}. ${x}`) : ['1. ' + ([name, home].filter(Boolean).join(', ') || 'Owner')]),
    ].join('\n');
  }
  if (goal === 'request' && to === 'owners') {
    return [
      'Dear neighbors,',
      '',
      `I would like us to ask the board together${ask ? ` to ${t(ask)}` : ''}${why ? `. ${cap(why)}` : ''}. A request signed by several owners is harder to ignore than one from a single owner.`,
      '',
      `If you agree, please reply to this email by ${human(due)} with your name and your address or unit. I will add you to a joint letter to the board and send you the final text before it goes out.`,
      '',
      ...(counted ? [COUNTED, ''] : []),
      'This is only a request to the board. I am not a lawyer and this is not legal advice.',
      ...sign,
    ].join('\n');
  }
  if (to === 'lawyer') {
    return [
      'To the attorney,',
      '',
      `I am writing on behalf of a group of owners in ${community} who are considering whether to ${what}${why ? `. ${cap(why)}` : ''}. We would like to retain a lawyer together, as a group, and share the fee.`,
      '',
      `Could you please tell us, by ${human(due)}:`,
      '1. Whether you have handled this kind of matter for owners of a homeowners or condominium association, and what it usually involves.',
      '2. Your fee for an initial review of our declaration, bylaws and any recorded amendments, and how the fee could be shared among several owners.',
      '3. The documents you would need from us.',
      '4. Whether you would speak to a meeting of the owners.',
      '5. Whether the lender or the owners of the lots would have to agree, and who else would need to be told, so that we plan it correctly.',
      '',
      'Please reply to this email.',
      ...sign,
    ].join('\n');
  }
  if (to === 'lender') {
    return [
      'To the mortgage lender or servicer,',
      '',
      `I am an owner in ${community}. A group of owners is considering whether to ${what}${why ? `. ${cap(why)}` : ''}. We have not decided anything yet, and we want to tell you early.`,
      '',
      `Could you please tell us, by ${human(due)}:`,
      '1. Whether your loan documents or policies require notice to you, or your approval, if the owners vote on this.',
      '2. The person or department we should send documents and notices to.',
      '3. How long your review normally takes and what you would need from us.',
      '',
      'Please reply to this email.',
      ...sign,
    ].join('\n');
  }
  return [
    'Dear neighbors,',
    '',
    `I would like to find out whether enough of us want to ${what}${why ? `. ${cap(why)}` : ''}. This usually takes a vote of owners, often a lawyer's help and sometimes the lenders' agreement, so I think we should do it together instead of one at a time.`,
    '',
    `Could you please reply to this email by ${human(due)}:`,
    '1. Yes, I would like to look into this; no; or I need more information.',
    '2. Whether you would share the cost of a lawyer to look at our documents.',
    '3. Any questions you want answered first.',
    '',
    ...(counted ? [COUNTED, ''] : []),
    'I will keep a list of the replies and share the count with everyone. I am not a lawyer and this is not legal advice. Nothing will be decided without a proper vote.',
    ...sign,
  ].join('\n');
}
