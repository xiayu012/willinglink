// 董事会这一侧：入冬前一次发给全体业主的除雪安排通知（2026-12-20，网页访客请求 #14：一位俄亥俄州的董事说每年秋天业主都来问雪什么时候清、门前的人行道归谁扫）。
// 和 board-welcome-letter（给某一位新业主的欢迎信）、board-dues-notice（给某一位欠费业主的催缴）都不是一回事：这是一封季节性的、一次发给所有业主的安排通知。
// 设计取舍：
// - 只写董事会自己定下的安排：协会清哪些地方、谁去清、按什么顺序、业主自己清什么、多深开始清、多久清完、撒盐和结冰怎么办、漏清了往哪报、这份安排管哪一段季节。
//   没填的整段省掉，不替协会编规矩、不写“详见规定”这类空话，信里不留 [方括号]。
// - 不引法条：业主和协会在积雪、结冰上的责任（含俄亥俄的“自然积聚”一类规则）没读过条文原句，所以信里一个条文都不写，也不说谁依法该负责。
// - 正因为没读，信的末尾明说这封通知不改变治理文件、也不决定有人在冰雪上摔伤时谁负责。宁可把话说清楚，也不让业主以为一封通知就能把责任挪给谁。
// - 时间写成“预计”：大雪、设备故障都会拖，信里直接讲出来，免得这封安排被当成保证；但只有董事真写了触发深度或时限时才出现这一句。
// - 留一条回话的路：漏清的地方往哪报，没填就请业主直接回这封邮件——通知发出去以后总得有人接。
// - 发信人从自己的邮箱发给业主名单，发前在页面上能看、能改，自己留一份有日期的底稿。
const t = (x) => String(x || '').trim().replace(/[.\s]+$/, '');

// 页面上的勾选项（协会清哪些地方）。选项文字只写在这里一处。
export const SNOW_AREAS = {
  streets: 'The streets and roads',
  parking: 'Parking areas and visitor spaces',
  driveways: 'Driveways',
  commonWalks: 'Common walkways and sidewalks',
  privateWalks: 'The walkway to each home',
  steps: 'Steps, stoops and porches',
  mail: 'The mailbox area',
};

export function boardSnowPlanLetter({
  areas = /** @type {string[]} */ ([]),
  whoClears = '', clearOrder = '', ownersClear = '',
  trigger = '', timing = '', salting = '', moveCars = '', report = '',
  season = '', extra = '',
  hoaName = '', name = '', role = '',
}) {
  const hoa = t(hoaName);
  const from = [name, role, hoaName].map(t).filter(Boolean).join(', ');
  const cleared = Object.keys(SNOW_AREAS).filter((k) => areas.includes(k)).map((k) => SNOW_AREAS[k]);
  const when = [
    trigger ? `Plowing starts ${t(trigger)}.` : '',
    timing ? `Expect the work ${t(timing)}.` : '',
    // 预计不是保证：董事填了时间才需要这一句。
    trigger || timing ? 'A long or heavy storm can put the crew behind this, and the work continues until it is done.' : '',
  ].filter(Boolean);

  return [
    hoa ? `To every owner at ${hoa},` : 'To every owner,',
    '',
    `Owners ask us every fall how snow is handled here, so here is the association's plan${season ? ` for ${t(season)}` : ' for this winter'}.`,
    ...(cleared.length || whoClears || clearOrder
      ? ['', 'What the association clears',
        ...cleared.map((x) => `- ${x}`),
        ...(whoClears ? [`This work is done by ${t(whoClears)}.`] : []),
        ...(clearOrder ? [`We clear in this order: ${t(clearOrder)}.`] : [])]
      : []),
    ...(ownersClear ? ['', 'What each owner clears', `${t(ownersClear)}.`] : []),
    ...(when.length ? ['', 'When we plow', ...when] : []),
    ...(salting ? ['', 'Salt and ice', `${t(salting)}.`] : []),
    ...(moveCars ? ['', 'While the crew is working', `${t(moveCars)}.`] : []),
    '',
    'If an area was missed',
    report ? `Report it to ${t(report)} and we will send the crew back.` : 'Reply to this email and we will send the crew back.',
    ...(extra ? ['', `${t(extra)}.`] : []),
    '',
    `This notice sets out the association's plan${season ? ` for ${t(season)}` : ' for this winter'} and nothing more: it does not change the governing documents, and it does not decide who is responsible if someone is hurt on snow or ice. Please keep it where you can find it this winter.`,
    ...(from ? ['', from] : []),
  ].join('\n');
}
