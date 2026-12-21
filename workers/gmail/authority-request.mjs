// “这个 HOA 凭什么管我 / 我必须加入付费吗”（2026-12-17，覆盖地图缺口：HOA 是否有效、是否必须加入约 270 个帖子）。
// 业主写给 HOA（董事会或管理公司）：请出示它对这套房产的权力来源——已登记的契约/声明（带登记号）、
// 我这套房的地块在其范围内的依据、协会成立文件、征收费用的授权条款和算法、已存在的欠款的明细。
// 不引任何法条（没读过），也不替业主下“不用交”的结论；只要求书面出示，并请求在出示前不记录留置权、不转催收。
// 信不留 [方括号]，没填的整句省掉。
import { amountText } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';

export const AUTH_DAYS = 14;
const money = (x) => {
  const s = String(x ?? '').replace(/[$,\s]/g, '');
  return /^\d+(\.\d+)?$/.test(s) && Number(s) > 0 ? `$${Number(s).toLocaleString('en-US')}` : '';
};

export function authorityRequestLetter({ amount = '', noDeed = false, newlyFormed = false, leave = false, hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = addDays(today, AUTH_DAYS);
  const amt = money(amount) || amountText(amount);
  return [
    hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager',
    '',
    `I am asking the association to show, in writing, the authority under which it requires my home to belong to it and pay${amt ? ` the ${amt} it has asked for` : ' assessments'}.`,
    ...(noDeed ? ['My deed and the documents I received at closing do not mention the association.'] : []),
    ...(newlyFormed ? ['The association was formed or began collecting after I bought my home.'] : []),
    '',
    `Please send me, by ${due}:`,
    '1. A copy of the recorded declaration or covenants, with the recording number and date and the county where they are recorded, and every recorded amendment.',
    '2. The document that places my lot or unit within the association, with its legal description.',
    "3. The association's articles of incorporation or other formation document, and proof that it is in good standing.",
    '4. The provision that authorizes the association to charge assessments to my home, and how the current amount was set.',
    ...(amt ? [`5. An itemized statement showing how the ${amt} was calculated.`] : []),
    // 车轮 2026-12-18：“进了 HOA 还能退出吗 / 把我的地块移出去”这类帖子导购以前答“没有功能”。只问条款和所需票数，不说能不能退。
    ...(leave ? [`${amt ? 6 : 5}. The provision, if any, that allows a lot to be withdrawn from the association or the association to be terminated, and the vote or consent it requires.`] : []),
    '',
    'Until I have these, please do not record a lien or send my account to collection, and please treat any amount demanded as disputed.',
    '',
    'Please reply to this email.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}
