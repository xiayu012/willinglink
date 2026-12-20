// 董事会这一侧：入冬前发给全体业主的除雪安排通知（2026-12-20，网页聊天里一位俄亥俄州董事提的：
// 每年秋天业主都来问今冬扫不扫雪、什么时候扫、门前便道归谁扫，董事会想一次说清楚）。
// 和 board-welcome-letter（新业主欢迎信）、board-dues-notice（催缴）都不是一回事：这是董事或物业就一件事给全体业主的通知。
// 设计取舍：
// - 只写董事会自己定的事：协会清扫哪些地方、谁干、多厚的雪开扫、大概什么时候到、撒盐融冰怎么办、漏了哪里找谁、管哪一季。
//   没填的整句省掉，信里不留 [方括号]，不替协会编规矩，也不替它承诺做没说过的事。
// - 协会清扫的范围和业主自己清扫的范围分成两张单子，一处地方只进一张：业主最常问的就是“我门前的便道到底归谁”。
// - 不引法条：各州（含俄亥俄）对冰雪清除责任、便道责任、业主与协会之间的过失，说法各不相同，没有读过条文，
//   所以信里不写谁在法律上有义务、不写谁要担责，只写董事会这一季打算怎么做。
// - 不做保证：填了开扫标准或到场时间，就附一句大雪会往后拖，免得这封信变成对时间的承诺。
// - 漏扫只给一个报告去处，不写“会马上补扫”这类替发信人许下的话。
// - 信里不出现业主姓名、门牌和金额：这是发给全体业主的通知，不是对账单。
// - 发信人从自己的邮箱发给全体业主，自己留底。
import { ruleLines } from './board-welcome-letter.mjs';

const t = (x) => String(x || '').trim().replace(/[.\s]+$/, '');
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : '');
const pick = (map, ids) => (Array.isArray(ids) ? ids : []).map((id) => map[id]).filter(Boolean);

// 协会清扫的地方：选项文字只写在这里一处。
export const SNOW_AREAS = {
  roads: 'the community roads and streets',
  driveways: 'the driveways',
  commonWalks: 'the common walkways and sidewalks',
  privateWalks: 'the walkways to each home',
  steps: 'the steps and entries',
  parking: 'the parking areas and guest parking',
};

// 业主自己清扫的地方。
export const OWNER_AREAS = {
  driveways: 'your own driveway',
  privateWalks: 'the walkway to your own front door',
  steps: 'your own steps and entry',
  patios: 'your own patio, deck or balcony',
};

// 董事填“2 inches”“2”“once snow reaches 2 inches”都要读得通。
export const depthPhrase = (x) => {
  const s = t(x);
  const m = s.match(/^(\d+(?:\.\d+)?)\s*(?:"|in|inch|inches)?$/i);
  return m ? `once snow reaches ${m[1]} ${Number(m[1]) === 1 ? 'inch' : 'inches'}` : s;
};

export function boardSnowPlanLetter({
  season = '', clears = [], who = '', ownerClears = [], trigger = '', timing = '', ice = '',
  report = '', ownerSteps = '', hoaName = '', name = '', role = '',
}) {
  const hoa = t(hoaName);
  const from = [name, role].filter(Boolean).join(', ');
  const assoc = pick(SNOW_AREAS, clears);
  const owners = pick(OWNER_AREAS, ownerClears);
  const steps = ruleLines(ownerSteps);

  return [
    hoa ? `To all owners of ${hoa},` : 'To all owners,',
    '',
    `This notice sets out how snow and ice are handled${season ? ` for ${t(season)}` : ' this winter'}, so you know what the association clears and what each owner clears.`,
    ...(assoc.length
      ? ['', 'What the association clears', ...assoc.map((x) => `- ${cap(x)}`), ...(who ? [`This work is done by ${t(who)}.`] : [])]
      : who ? ['', `The association's clearing is done by ${t(who)}.`] : []),
    ...(owners.length ? ['', 'What each owner clears', ...owners.map((x) => `- ${cap(x)}`)] : []),
    ...(trigger || timing
      ? ['', 'When plowing starts',
        ...(trigger ? [`Plowing starts ${depthPhrase(trigger)}.`] : []),
        ...(timing ? [`You can expect it ${t(timing)}.`] : []),
        'A long or heavy storm can push this back.']
      : []),
    ...(ice ? ['', 'Salt and ice', `${cap(t(ice))}.`] : []),
    ...(steps.length ? ['', 'What helps the crew', ...steps.map((s) => `- ${s}`)] : []),
    ...(report ? ['', 'If an area is missed', `If one of the areas above was not cleared, please tell ${t(report)} which area it was and when you saw it.`] : []),
    '',
    `This is the plan the board has set${season ? ` for ${t(season)}` : ' for this winter'}. If anything here is unclear, just reply to this email.`,
    ...(from || hoa ? ['', [from, hoa].filter(Boolean).join(', ')] : []),
  ].join('\n');
}
