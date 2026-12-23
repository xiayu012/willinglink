// “这个 HOA 凭什么管我 / 我必须加入付费吗”（2026-12-17，覆盖地图缺口：HOA 是否有效、是否必须加入约 270 个帖子）。
// 业主写给 HOA（董事会或管理公司）：请出示它对这套房产的权力来源——已登记的契约/声明（带登记号）、
// 我这套房的地块在其范围内的依据、协会成立文件、征收费用的授权条款和算法、已存在的欠款的明细。
// 不引任何法条（没读过），也不替业主下“不用交”的结论；只要求书面出示，并请求在出示前不记录留置权、不转催收。
// 信不留 [方括号]，没填的整句省掉。
import { amountText, greeting } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';

export const AUTH_DAYS = 14;
const clean = (x) => String(x ?? '').trim().replace(/[.\s]+$/, '');
/** “privacy fence”补成“a privacy fence”，已经有冠词或复数的不动。 */
const noun = (x) => { const s = clean(x).replace(/^(?:to\s+)?(?:put(?:ting)? up|build(?:ing)?|install(?:ing)?|add(?:ing)?)\s+/i, ''); return !s || /^(?:a|an|the|my|our|new|two|three|\d+)\b/i.test(s) || /s$/i.test(s) ? s.replace(/^my\b/i, 'a').replace(/^new\b/i, 'a new') : `${/^[aeiou]/i.test(s) ? 'an' : 'a'} ${s[0].toLowerCase()}${s.slice(1)}`; };
const money = (x) => {
  const s = String(x ?? '').replace(/[$,\s]/g, '');
  return /^\d+(\.\d+)?$/.test(s) && Number(s) > 0 ? `$${Number(s).toLocaleString('en-US')}` : '';
};

// 2026-12-23，r/HOA 1gprgh9（弗州）：八十年代的开发商登记过一份限制，没有公共区域，所以从没成立协会；一群邻居自己开会、收一百块，
// 会议纪要写着权力还在开发商手里、他不想管、愿意转给他们。业主正要立围栏。
// 找那群人批没有用，还等于承认他们管得着；说得清这块地现在归谁管的是开发商，趁他还没转手，请他书面批这一处改动，并在转手前告诉各业主。
// 不写“批了就谁也动不了”：别的业主有时也能自己依登记的限制起诉。开发商不欠谁一个答复，所以只问他手里有的、签个名就行的。
export function authorityHolderLetter({ holder = '', plan = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const who = String(holder ?? '').trim();
  const what = noun(plan);
  const group = clean(hoaName) || 'a group of neighbors';
  return [
    who ? greeting(who) : 'To the developer who recorded the restrictions on our subdivision,',
    '',
    `I own ${clean(home) || 'a home'} in the subdivision you developed. I understand that you recorded a declaration of restrictions for it and that you still hold the rights under it.`,
    ...(what ? [`I plan to put up ${what}, and I want to settle this with the person who holds the rights before I build.`] : []),
    '',
    `Please tell me in writing, by ${addDays(today, AUTH_DAYS)}:`,
    ...[
      'Do you still hold the rights under the declaration, including any right to approve changes to a home or to enforce the restrictions? If you have handed any of them over, please send me the signed document and its recording number.',
      'What are the recording number, date and county of the declaration and of any amendment?',
      ...(what ? [`Do you approve ${what} on my lot, or does the declaration not require your approval? A short signed letter that names my address is enough. If you need a drawing first, tell me and I will send it.`] : []),
      `If ${group} or anyone else asks you to hand over or change any of these rights, will you first tell every owner in writing, so that owners can say whether they would rather have the restrictions kept, changed or released?`,
    ].map((x, i) => `${i + 1}. ${x}`),
    '',
    'If you would rather not be involved any more, a short signed answer is all I need.',
    '',
    'Please reply to this email.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}

export function authorityRequestLetter({ amount = '', informal = false, developerHolds = false, plan = '', noDeed = false, newlyFormed = false, leave = false, hoaName = '', name = '', home = '', today = fineToday() }) {
  // “$100 a year dues”接在“the … it has asked for”后面不通，去掉尾巴上的 dues。
  const amt = money(amount) || amountText(amount).replace(/(?:\s+in)?\s+(?:dues|fees?|assessments?)$/i, '');
  const what = noun(plan);
  const items = [
    'A copy of the recorded declaration or covenants, with the recording number and date and the county where they are recorded, and every recorded amendment.',
    'The document that places my lot or unit within the association, with its legal description.',
    "The association's articles of incorporation or other formation document, and proof that it is in good standing.",
    'The provision that authorizes the association to charge assessments to my home, and how the current amount was set.',
    ...(amt ? [`An itemized statement showing how the ${amt} was calculated.`] : []),
    // 自己都说没成立过协会的，最省事的答复就是承认交钱自愿；不替业主下“不用交”的结论。
    ...(informal ? [`If there is no such document or provision, a plain statement that joining and paying${amt ? ` the ${amt}` : ''} are voluntary.`] : []),
    ...(developerHolds ? ["The recorded document, if there is one, by which the developer handed its rights under the declaration to the association. If there is none yet, please tell every owner in writing before accepting those rights, so that owners can be heard first."] : []),
    ...(what ? [`The provision, if any, that requires the association's approval for ${what} on my lot, and the date the association began to hold that power.`] : []),
    // 车轮 2026-12-18：“进了 HOA 还能退出吗 / 把我的地块移出去”这类帖子导购以前答“没有功能”。只问条款和所需票数，不说能不能退。
    ...(leave ? ['The provision, if any, that allows a lot to be withdrawn from the association or the association to be terminated, and the vote or consent it requires.'] : []),
  ];
  return [
    hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager',
    '',
    `I am asking the association to show, in writing, the authority under which it requires my home to belong to it and pay${amt ? ` the ${amt} it has asked for` : ' assessments'}.`,
    ...(noDeed ? ['My deed and the documents I received at closing do not mention the association.'] : []),
    ...(newlyFormed ? ['The association was formed or began collecting after I bought my home.'] : []),
    ...(informal ? ['As I understand it, no association was ever set up for this neighborhood.'] : []),
    ...(developerHolds ? ['As I understand it, the developer still holds the rights under the recorded declaration.'] : []),
    '',
    `Please send me, by ${addDays(today, AUTH_DAYS)}:`,
    ...items.map((x, n) => `${n + 1}. ${x}`),
    '',
    'Until I have these, please do not record a lien or send my account to collection, and please treat any amount demanded as disputed.',
    '',
    'Please reply to this email.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}
