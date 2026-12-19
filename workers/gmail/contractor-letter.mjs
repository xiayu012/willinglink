// 直接告诉承包商（2026-12-10 重读 Reddit 案例：TN 早上 6 点开工、砍树案后院那棵也可能被砍）。
// 和紧急维修同一个道理：最快办成事的是干活的那一方，所以信直接给承包商，抄送物业 / 董事会留个记录。
// 承包商是小区以外的人：信里不出现 FretGone，也不抄送我们（jimmy 2026-12-10）。2026-12-19 从手写页面改成说明书功能。
export const CONTRACTOR_SITUATIONS = {
  noise: 'Work starts too early or runs too late',
  lot: 'Work on my lot without notice (trees, plants, fence)',
  access: 'Work is blocking my driveway, parking or mailbox',
};
export const CONTRACTOR_SUBJECTS = {
  noise: 'Working hours for your work at our community',
  lot: "Please don't work on my lot without notice",
  access: 'Your work is blocking access to my home',
};
const t = (/** @type {unknown} */ x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.\s]+$/, '');

/** 没填的整句省掉，不留 [方括号]。发生了什么单独成句：AI 给的多半是整句话，塞进“Your work is blocking …”里会读不通（2026-12-19 实跑）。 */
export function contractorLetter({ situations = /** @type {string[]} */ ([]), what = '', hours = '', home = '', hoaName = '', name = '', phone = '' }) {
  const on = (/** @type {string} */ k) => situations.includes(k);
  const asks = [
    ...(on('access') ? ['Please keep the way to my home open, and tell me today when it will be cleared if it is blocked now.'] : []),
    ...(on('noise') ? [`Please ${t(hours) ? `work only during these hours: ${String(hours).trim()}` : "don't start before 7 a.m."}, and post the schedule for residents ahead of time. If the association set other hours, tell me which.`] : []),
    ...(on('lot') ? ["Please don't do any work on my lot, including trees, plants or fencing, unless I get written notice from the association first. If a work order includes my lot, send me a copy before you start."] : []),
  ];
  return [
    'Hello,',
    '',
    ...(t(home) || t(hoaName) ? [`I own the home${t(home) ? ` at ${t(home)}` : ''}${t(hoaName) ? ` in ${t(hoaName)}` : ''}.`, ''] : []),
    'I am writing about your work in our community.',
    ...(t(what) ? [`${t(what)}.`] : []),
    '',
    ...(asks.length ? asks : ['Please contact me about your work near my home.']).flatMap((x) => [x, '']),
    "I'm copying the association so they have a record.",
    '',
    'Thank you,',
    ...[t(name), t(phone)].filter(Boolean),
  ].join('\n').replace(/\n+$/, '');
}
