// 董事会这一侧：入冬前一次发给全体业主的扫雪安排（2026-12-20，网页访客请求 #14：俄亥俄州一位董事说每年秋天业主都来问雪到底扫不扫、什么时候扫、自家门口那段路归谁）。
// 和 board-welcome-letter（新业主入住的欢迎信）、board-dues-notice（欠费提醒）都不是一回事：这是一封季节性的全体通知，不针对某一户，也不要钱。
// 设计取舍：
// - 不引法条。俄亥俄的业主协会章（Ohio Rev. Code 5312）没有读过，各州关于扫雪责任、路面结冰责任的规定也没有读过，所以信里一个条文都不写，也不说谁“依法”该扫。
// - 不编规矩：协会扫哪些地面、业主自己扫哪些、谁动手、积到多深才出动、多久扫完、撒盐化冰怎么办、漏扫找谁、管哪一季，全部只用董事会填的内容；没填的整句省掉，信里不留方括号，也不写“按惯例”“详见规定”这种空话。
// - 同一处地面不能既说协会扫、又说业主自己扫：业主那一栏里和协会那一栏重复的地方，只在协会那边出现一次（发信前董事会在页面上看得到结果，可以改）。
// - 不替协会分摊法律责任，也不写免责声明：治理文件怎么分责任是协会自己的事，这封信只把董事会定下的安排讲清楚。
// - 正文里不出现任何业主的姓名、门牌或金额；落款是董事或物业自己，从董事会自己的邮箱发给业主名单，并给自己留一份存档。
const t = (x) => String(x || '').trim().replace(/[.\s]+$/, '');

// 地面分区的说法只写在这里一处：“协会扫哪些”和“业主自己扫哪些”两栏共用同一份选项。
export const SNOW_AREAS = {
  roads: 'the community roads',
  parking: 'the shared parking areas',
  driveways: 'the driveways',
  commonWalks: 'the common sidewalks and paths',
  privateWalks: 'the walkways to each home',
  steps: 'the front steps and stoops',
  mailbox: 'the mailbox and trash areas',
};

const areas = (ids) => (Array.isArray(ids) ? ids : []).filter((id) => SNOW_AREAS[id]);
const join = (parts) => (parts.length < 2 ? parts[0] || '' : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`);

// 董事会写的撒盐化冰安排：一行一条，或用分号隔开；去掉开头的项目符号。
const lines = (text) =>
  String(text || '')
    .split(/\n|;/)
    .map((l) => l.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim())
    .filter(Boolean)
    .map((l) => (/[.!?]$/.test(l) ? l : `${l}.`));

export function boardSnowPlanLetter({
  season = '',
  associationClears = [], ownerClears = [], contractor = '',
  trigger = '', timing = '', priority = '',
  salt = '', duringPlowing = '', updates = '', report = '',
  hoaName = '', name = '', role = '',
}) {
  const hoa = t(hoaName);
  const from = [name, role].filter(Boolean).join(', ');
  const ours = areas(associationClears);
  const yours = areas(ownerClears).filter((id) => !ours.includes(id)); // 同一处地面不说两遍
  const oursText = join(ours.map((id) => SNOW_AREAS[id]));
  const yoursText = join(yours.map((id) => SNOW_AREAS[id]));

  const who = [
    oursText ? `The association clears ${oursText}.` : '',
    contractor ? `${oursText ? 'That work is done by' : "The association's snow work is done by"} ${t(contractor)}.` : '',
    yoursText ? `Each owner clears ${yoursText} at their own home.` : '',
  ].filter(Boolean);

  const when = [
    trigger ? `Plowing starts ${t(trigger)}.` : '',
    timing ? `Once it starts, expect the areas above to be cleared ${t(timing)}.` : '',
    priority ? `In a heavy storm: ${t(priority)}.` : '',
  ].filter(Boolean);

  const ice = lines(salt);

  return [
    'Dear owners,',
    '',
    `Here is how snow will be handled${hoa ? ` at ${hoa}` : ''} this winter${season ? `, ${t(season)}` : ''}.`,
    'Every fall owners ask whether and when the snow gets plowed and who takes care of the walkways, so this notice sets out what the board has decided. Please keep it for the season.',
    ...(who.length ? ['', 'Who clears what', ...who] : []),
    ...(when.length ? ['', 'When plowing happens', ...when] : []),
    ...(ice.length ? ['', 'Salt and ice', ...ice] : []),
    ...(duringPlowing ? ['', 'While the plow is out', `${t(duringPlowing)}.`] : []),
    ...(report || updates
      ? ['', 'If an area is missed',
          ...(report ? [`Tell us at ${t(report)}, and say which area it is, so it can be looked at.`] : []),
          ...(updates ? [`Storm updates are posted at ${t(updates)}.`] : [])]
      : []),
    '',
    'Anything not written above is not part of this plan. If the board changes the plan during the season, you will get an update in writing.',
    ...(from || hoa ? ['', [from, hoa].filter(Boolean).join(', ')] : []),
  ].join('\n');
}
