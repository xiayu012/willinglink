// 协会请来的修理工，把账单寄给了业主（2026-12-23，r/HOA cz6psg：协会请屋顶公司修三楼阳台渗水，拆了卧室墙板没修好，1800 美元账单寄给业主；协会说室内归你）。
// 决定性的事实是谁下的单，不是墙板算谁的：修理工该拿钱，但该向下单的人拿。所以不挑活干得好不好，也不赖账。
// 两封信各寄各的：董事会（确认是谁下的单、直接付，或引出章程原句）；修理工（拿出我同意付钱的单子，没有就改寄协会，没弄清前按有争议处理）。
// 对两边都公平：业主自己下过单的，不说“我没下单”，改成请协会承担或退还属于公共部位的那部分。没说过的话不替业主说（例如“我没签过字”要勾了才写）。
// 修理工是小区以外的人：信里不出现 FretGone，也不抄送我们。
import { accessLine } from './unit-access-damage.mjs';
import { amountText, human, onWhen } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';

export const BILL_DAYS = 14;
export const WHO_ORDERED = {
  hoa: 'The association or its manager sent them',
  me: 'I asked them to do it',
  unsure: 'I am not sure',
};
const t = (/** @type {unknown} */ x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.\s]+$/, '');
const sign = (/** @type {string[]} */ ...xs) => { const s = xs.map(t).filter(Boolean); return s.length ? ['', ...s] : []; };
const billOf = (/** @type {string} */ amount, /** @type {string} */ work, /** @type {string} */ when) => {
  const a = amountText(amount);
  return `bill${a ? ` for ${a}` : ''}${t(work) ? ` for ${t(work)}` : ''}${onWhen(when)}`;
};

export function billToBoard({ state = '', condo = false, contractor = '', amount = '', work = '', when = '', ordered = '', unsigned = false, inside = false, cause = '', promised = '', others = false, hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = human(addDays(today, BILL_DAYS));
  const who = t(contractor) || 'the contractor';
  const law = inside ? accessLine(state, condo) : '';
  const mine = ordered === 'me';
  return [
    `To the Board of Directors and the manager${t(hoaName) ? `, ${t(hoaName)}` : ''}`,
    '',
    `${t(contractor) || 'A contractor'} has sent me a ${billOf(amount, work, when)}.${mine ? '' : ordered === 'hoa' ? ' The association sent them to do this work.' : ' I need to know who ordered this work.'}${unsigned ? ' I did not sign an agreement to pay for it.' : ''}`,
    ...(t(cause) ? [`${t(cause)}.`] : []),
    ...(t(promised) ? [`What the association has said or paid so far: ${t(promised)}.`] : []),
    ...(law ? ['', law] : []),
    '',
    `Please send me, by ${due}:`,
    ...(mine
      ? ['1. Written confirmation that the association will pay the part of this bill that comes from a problem in the shared part of the building, or repay me for it.']
      : [`1. The work order or contract with ${who}, and written confirmation of who ordered this work.`, `2. If it was the association, written confirmation to ${who} and to me that the association will pay this bill directly.`]),
    `${mine ? 2 : 3}. If the board believes this cost is mine, the exact words of the provision in our governing documents it relies on, and how it applies to work done to find or repair a shared problem.`,
    '',
    ...(others ? ['Other homes have had the same problem, so the answer matters to them too. Please put who pays for this kind of work on the agenda of the next board meeting.', ''] : []),
    `I am asking ${who} to hold the bill until you answer. If it is not settled by ${due}, I may ask a small claims court to decide who owes it, with the association there to explain who ordered the work.`,
    '',
    'Please reply to this email.',
    ...sign(name, home),
  ].join('\n');
}

export function billToContractor({ contractor = '', amount = '', work = '', when = '', ordered = '', unsigned = false, hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = human(addDays(today, BILL_DAYS));
  const hoa = t(hoaName) || 'the association';
  const mine = ordered === 'me';
  return [
    t(contractor) ? `To ${t(contractor)}` : 'Hello,',
    '',
    `I received your ${billOf(amount, work, when)}${t(home) ? `, for work at ${t(home)}` : ''}. ${mine
      ? `I have asked ${hoa} to pay the part that comes from a problem in the shared part of the building.`
      : ordered === 'hoa'
        ? `My understanding is that ${hoa} sent you to do this work, so the bill should go to them.`
        : `I need to know who ordered this work before anyone pays for it.`}${unsigned ? ' I did not sign an agreement to pay for it.' : ''} This is not a complaint about your work. You should be paid by whoever ordered it.`,
    '',
    `Please send me, by ${due}:`,
    ...(mine
      ? ['1. An itemized bill with dates, labor and materials, listing the work done to find or stop the problem separately from the work to put my home back.']
      : ['1. The work order, contract or message that shows who ordered this work, including anything you believe shows that I agreed to pay for it.', '2. An itemized bill with dates, labor and materials.', `3. If ${hoa} ordered it, a corrected bill addressed to them and written confirmation that I owe you nothing.`]),
    '',
    `Until this is answered, please treat the bill as disputed: do not add late charges, send it to a collector, or record a lien against my home. I have asked ${hoa} for a written answer by the same date.`,
    '',
    'Please reply to this email.',
    ...sign(name, home),
  ].join('\n');
}
