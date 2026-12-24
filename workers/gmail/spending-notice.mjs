// “花钱之前，先让每一户知道”（2026-12-23，读帖 r/HOA 1rctyh6：佛州 134 户，董事会要从储备金里拿钱立一块近一万美元的石牌，
// 开会只来十几户，董事会说“在乎就会来开会”，泳池要大修却没有计划）。
// 原来的“讨论一笔协会开支”是请董事会把信转给业主：不想让大家知道的正是董事会，信多半停在那里。
// 现在自己走到每一户：一封给董事会（先别签、开会前通知每一户、把价钱和出处摆出来），一封给全体邻居，下面的按钮出联名链接，按户计数。
// 对董事会公道：花不花、好不好看由它定，信里不说违法、不说挪用；邻居那封写明赞成也可以签，签的是“先开会讲清楚”。
//
// 联名的分量：佛州两部法都写了 20% 的投票权联名，董事会就必须把这件事排进议程（56 个辖区查过，见 law-sweeps/agenda-petition.mjs，只有佛州有）。
//   §720.303(2)(d)（独栋小区）："If 20 percent of the total voting interests petition the board to address an item of business, the board shall at its next
//   regular board meeting or at a special meeting of the board, but not later than 60 days after the receipt of the petition, take the petitioned item up on an agenda.
//   The board shall give all members notice of the meeting ... in accordance with the 14-day notice requirement"；会上每人至少可以讲 3 分钟；
//   同一款也写明，除了开会讨论，董事会没有义务照做，所以信里不说能拦下来。
//   §718.112(2)(c)（公寓）：60 天内排进例会或专门会议的议程；没写这种会要提前 14 天通知全体。
// 别的州联名能做的是要求开业主大会，走“Remove directors or call a vote”。
// 储备金能不能花在新东西上：佛州 §720.303 第 6 款只管业主表决设立的储备账户，董事会自己设的不受限，所以只问清是哪一种，不引条文。
import { human } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';
import { isGate } from './owner-idea.mjs';

export const SPENDING_DAYS = 7;
const phrase = (s) => String(s ?? '').trim().replace(/\s+/g, ' ').replace(/[.;,:\s]+$/, '');
const sentence = (s) => { const t = String(s ?? '').trim().replace(/\s+/g, ' ').replace(/[;,:\s]+$/, ''); return t ? (/[.!?]$/.test(t) ? t : `${t}.`) : ''; };

/** 佛州要几户签：按一户一票算。没给户数就是 0。 */
export function petitionHomes(homes) {
  const n = Number(String(homes ?? '').replace(/,/g, '').match(/\d+/)?.[0] ?? 0);
  return n > 0 ? Math.ceil(n / 5) : 0;
}

/** 联名后董事会必须做什么；佛州以外返回空。 */
export function petitionLaw({ state = '', condo = false } = {}) {
  if (state !== 'Florida') return '';
  return condo
    ? 'Under Florida Statutes §718.112(2)(c), when 20 percent of the voting interests petition the board to address an item of business, the board must put it on the agenda of its next regular meeting or of a special meeting within 60 days after it receives the petition.'
    : 'Under Florida Statutes §720.303(2)(d), when 20 percent of the total voting interests petition the board to address an item of business, the board must take it up at its next regular meeting or a special meeting, no later than 60 days after it receives the petition, and must give all members 14 days\' notice of that meeting.';
}
const count = (homes) => { const n = petitionHomes(homes); return n ? ` With one vote per home, that is ${n} of our ${phrase(homes).match(/[\d,]+/)?.[0]} homes.` : ''; };

export function spendingLetter({ state = '', condo = false, expense = '', funds = '', why = '', needs = '', instead = '', insider = false, homes = '', hoaName = '', name = '', home = '', today = fineToday() } = {}) {
  const due = human(addDays(today, SPENDING_DAYS));
  const [x, f, y, n, i] = [phrase(expense), phrase(funds), sentence(why), phrase(needs), sentence(instead)];
  const law = petitionLaw({ state, condo });
  const asks = [
    'Do not sign a contract or pay a deposit until owners have heard about it at a meeting. If something is already signed or paid, tell me the date, the amount and who approved it.',
    'Decide it at an open board meeting. Send every owner the date at least 14 days before, by mail or email, with the price, a picture or drawing, the bids and the account that pays.',
    'Tell owners which provision of our documents lets the board buy this without a vote of the owners. If money set aside for repairs would be used, say whether owners voted to set it aside and what it may be spent on.',
    // 装大门：谁有权走那条路、消防怎么进、每年养它多少钱，常比报价先决定做不做得成（2026-12-23，ucmb7z）。
    ...(isGate(x) ? ['Before any bid, tell owners who has a right to use the driveway or road the gate would close, what the fire department and the building office require, and what the gate will cost each year to run and repair.'] : []),
    ...(n ? [`Tell owners what is planned for the work that is still waiting (${n}): the cost, the date, and how much money is left for it after this purchase.`] : []),
    ...(insider ? ['The work would go to someone in the community. Get at least one price from someone else, and have any director with a personal interest say so and leave the vote to the others.'] : []),
    ...(i ? [`Before you vote, let owners consider this instead: ${i}`] : []),
  ];
  return [
    hoaName ? `To the Board of Directors, ${hoaName}` : 'To the Board of Directors', '',
    x ? `The board is planning this purchase: ${x}.` : 'I am writing about a purchase the board is planning.',
    ...(f ? [`The money would come from: ${f}.`] : []),
    ...(y ? ['', `What concerns me: ${y}`] : []),
    '',
    'An item on an agenda reaches only the owners who already come to meetings. I am asking that every owner hears about this one before the money is spent.', '',
    'Please:',
    ...asks.map((a, k) => `${k + 1}. ${a}`), '',
    `Please reply to this email by ${due}. I am also telling the other owners, and asking them to sign the same request.`,
    ...(law ? ['', `${law}${count(homes)}`] : [`If the board goes ahead without a meeting, I will ask the owners to call one under our bylaws.`]),
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}

/** 给全体邻居的一页：能发邮件，也能打印了塞门口。只写事实和他自己的担心，赞成反对都可以签。 */
export function spendingNotice({ state = '', condo = false, expense = '', funds = '', why = '', needs = '', homes = '', hoaName = '', name = '', home = '' } = {}) {
  const [x, f, y, n] = [phrase(expense), phrase(funds), sentence(why), phrase(needs)];
  if (!x) return null;
  const must = petitionHomes(homes);
  return {
    title: 'To every owner: what is planned, and how to have a say',
    recipient: 'All owners\' emails, or print one for each door',
    subject: 'The board is planning a purchase: please read before it is decided',
    watch: false,
    body: [
      hoaName ? `To every owner in ${hoaName}` : 'To every owner', '',
      `The board is planning to spend our money on this: ${x}.`,
      ...(f ? [`The money would come from: ${f}.`] : []),
      ...(n ? [`Still to be paid for: ${n}.`] : []),
      ...(y ? ['', `What concerns me: ${y}`] : []),
      '',
      'You may like the idea or not. I have asked the board to tell every owner the price, the bids and the meeting date before it decides.', '',
      'Please:',
      '- Sign the request, one signature per home. The signing link comes with this message. Signing asks for a meeting and the facts. It is not a vote against the purchase.',
      '- Ask the board for the date of the meeting, and come. A full room counts for more than an email.',
      '- Show this to the neighbors on each side of you. Some never see the emails.',
      '- Reply to me with what you think, also if you disagree.',
      ...(state === 'Florida' ? ['', `When 20 percent of the votes ask for it, Florida law makes the board take it up at a meeting within 60 days${condo ? '' : ' and tell every owner 14 days before'}${must ? `. With one vote per home, we need ${must} homes` : ''}. The board still decides, so come and speak.`] : []),
      ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
    ].join('\n'),
  };
}

/** 联名信要董事会做的几条。佛州写明这是法条说的联名，要讨论的是哪一件事。 */
export function spendingJointItems({ state = '', condo = false, expense = '' } = {}) {
  const x = phrase(expense);
  if (!x) return [];
  return [
    state === 'Florida'
      ? `Take up this item of business at a board meeting within 60 days, as Florida Statutes ${condo ? '§718.112(2)(c)' : '§720.303(2)(d)'} requires when 20 percent of the voting interests petition for it: ${x}`
      : `Take up this item at an open board meeting: ${x}`,
    'Send every owner the date at least 14 days before, with the price, the bids and the account that pays',
    'Do not sign a contract or pay a deposit before that meeting, and let owners speak before the vote',
  ];
}

/** 租客版：租客不出这笔钱、也没有表决权，只请求公开讨论并告知日期；不要求暂停签约、不问条款依据、不引联署法条（2026-12-24）。身份那一句由 situations.mjs 统一加。 */
export function renterSpendingLetter({ expense = '', hoaName = '', name = '', home = '' }) {
  const what = String(expense).trim().replace(/[.\s]+$/, '');
  return [
    hoaName ? `To the Board of Directors, ${hoaName}` : 'To the Board of Directors',
    '',
    `I am writing about a purchase the board is planning${what ? `: ${what}` : ''}.`,
    '',
    'Could the board please:',
    '1. Discuss it at an open meeting, and tell residents and owners about it beforehand, with the price.',
    '2. Tell me the date of that meeting.',
    '',
    'I will also tell the owner of my home about it.',
    '',
    'Please reply to this email.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}
