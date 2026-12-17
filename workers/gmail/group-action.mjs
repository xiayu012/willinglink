// 业主一起办一件事（2026-12-17 jimmy：模仿 Zoom 是大家一起开会，我们是大家一起做具体的事）。
// 先做「一起解散或修改章程」：解散要全体业主投票、要律师、要贷款方同意，一个业主做不了。
// 三封草稿都从业主自己的邮箱发：给全体业主的邀请、给律师的“一群业主想合聘你”的询价、给贷款方的通知和询问。
// 不引法条（没读过各州解散条文），不给法律意见，不说「必须经贷款方同意」——只问「是否需要」。信不留 [方括号]，没填的整句省掉。
import { addDays, fineToday } from './fine-dispute.mjs';

export const GROUP_DAYS = 14;
export const GROUP_GOALS = {
  dissolve: 'dissolve the association',
  amend: 'change the governing documents',
  other: 'decide something together about the governing documents',
};
export const GROUP_TO = { owners: 'The other owners', lawyer: 'A lawyer', lender: 'The lender' };
const t = (x) => String(x || '').trim().replace(/[.\s]+$/, '');

export function groupActionLetter({ to = 'owners', goal = 'dissolve', why = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = addDays(today, GROUP_DAYS);
  const what = GROUP_GOALS[goal] || GROUP_GOALS.dissolve;
  const community = hoaName ? t(hoaName) : 'our community';
  const sign = [name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : [];
  if (to === 'lawyer') {
    return [
      'To the attorney,',
      '',
      `I am writing on behalf of a group of owners in ${community} who are considering whether to ${what}${why ? `. ${t(why)}` : ''}. We would like to retain a lawyer together, as a group, and share the fee.`,
      '',
      `Could you please tell us, by ${due}:`,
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
      `I am an owner in ${community}. A group of owners is considering whether to ${what}${why ? `. ${t(why)}` : ''}. We have not decided anything yet, and we want to tell you early.`,
      '',
      `Could you please tell us, by ${due}:`,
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
    `I would like to find out whether enough of us want to ${what}${why ? `. ${t(why)}` : ''}. This usually takes a vote of owners, often a lawyer's help and sometimes the lenders' agreement, so I think we should do it together instead of one at a time.`,
    '',
    `Could you please reply to this email by ${due}:`,
    '1. Yes, I would like to look into this; no; or I need more information.',
    '2. Whether you would share the cost of a lawyer to look at our documents.',
    '3. Any questions you want answered first.',
    '',
    'I will keep a list of the replies and share the count with everyone. I am not a lawyer and this is not legal advice. Nothing will be decided without a proper vote.',
    ...sign,
  ].join('\n');
}
