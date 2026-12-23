/* 董事会新定规矩，禁止业主装摄像头（2026-12-23，r/fuckHOA 1xk9fbn，田纳西连排屋：门铃摄像头除外，一个月内拆掉，否则罚；董事已经开车拍照）。
 * 原来只问“这条规矩怎么通过的”。董事会答一句“开会表决过”，信就到头了，摄像头还是得拆，邻居也没有被拉进来。
 * 协会给出的理由有两条（当地电视台引了通知原文）：邻居的隐私、外观一致。这两条都有道理，也都不必靠全禁来办到。
 * 所以把一条更窄的规矩直接写好摆上去：朝哪里拍、不录邻居的声音、怎么装、邻居觉得被拍到怎么办。董事会照着表决就能下台阶。
 * 只有得州和犹他有专门管摄像头的法条（security-camera.mjs，56 个辖区查过），别的州不说这条规矩违法。
 * 不教人留着摄像头硬扛，也不提董事拍照的事：从街上拍外墙是在执行规矩，写进去只会变成吵人。 */
import { human } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';
import { aboutOwnCamera, cameraLines } from './security-camera.mjs';

const DAYS = 14;
const t = (/** @type {unknown} */ x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.\s]+$/, '');
/** 说的是对业主自己的摄像头立的规矩。 */
export const cameraRule = (/** @type {unknown} */ rule) => aboutOwnCamera(rule);

export const CAMERA_TERMS = [
  'A camera on an owner\'s own home may cover that home\'s doors, garage, driveway, parking space and yard. It may not be aimed at another home\'s windows, patio or fenced yard.',
  'It does not record sound from neighboring homes.',
  'It is small, in a color close to the wall or trim, with no loose wires. The owner repairs any hole it leaves.',
  'A neighbor who thinks a camera sees into their home can ask for a check. The owner shows the view to the board or manager, and turns the camera or blocks out that part.',
  'Cameras already up may stay once they meet these points.',
];

/** @typedef {{ rule?: string, adoptedOn?: string, problems?: string[], facts?: string, state?: string, condo?: boolean, hoaName?: string, name?: string, home?: string, today?: string }} Ban */

export function cameraRuleLetter({ rule = '', adoptedOn = '', problems = [], facts = '', state = '', condo = false, hoaName = '', name = '', home = '', today = fineToday() } = /** @type {Ban} */ ({})) {
  const due = human(addDays(today, DAYS));
  const planned = problems.includes('planned');
  return [
    `To the Board of Directors and the manager${t(hoaName) ? `, ${t(hoaName)}` : ''}`,
    '',
    `I am writing about ${planned ? 'the rule on cameras that the association is considering' : 'the association\'s rule on cameras'}: ${t(rule)}.${t(adoptedOn) ? ` I understand it was adopted around ${t(adoptedOn)}.` : ''}${problems.includes('novote') ? ' I do not know of any owner vote on it.' : ''}${problems.includes('nonotice') ? ' Owners were not told about it beforehand.' : ''}`,
    ...(t(facts) ? [`${t(facts)}.`] : []),
    '',
    'Privacy and the look of the buildings are fair concerns. A rule about where a camera points and how it is mounted can protect both, and owners keep the cameras that protect their homes. I propose this wording:',
    ...CAMERA_TERMS.map((x) => `- ${x}`),
    '',
    `Please, by ${due}:`,
    `1. Put this on the agenda of the next open board meeting, ${planned ? 'in place of a ban' : 'to replace the ban'}, tell every owner the date, and let owners speak before the vote.`,
    `2. Until that vote, do not fine any home over a camera${planned ? '' : ', and tell every owner that the deadline to remove them is on hold'}.`,
    ...(planned ? [] : ['3. Send me the rule as adopted, the minutes of the meeting that adopted it, and the notice owners were given before it.']),
    `${planned ? 3 : 4}. Name the section of the governing documents that lets the board make this rule without a vote of the owners.`,
    ...cameraLines(state, condo, rule || 'camera'),
    '',
    'If a camera at my home points somewhere it should not, tell me and I will turn it. Please reply to this email.',
    ...([t(name), t(home)].some(Boolean) ? ['', ...[t(name), t(home)].filter(Boolean)] : []),
  ].join('\n');
}

export const cameraRuleJointItems = [
  'Replace the ban on cameras with a rule about where they point and how they are mounted, so that neighbors keep their privacy and owners keep their cameras.',
  'Vote on it at the next open board meeting, tell every owner the date, and let owners speak first.',
  'Until that vote, do not fine any home over a camera.',
  'Send every owner the minutes of the meeting that adopted the ban, and the section that lets the board make this rule.',
];
export const CAMERA_STEPS = [
  { title: 'Offer the rule you can live with', text: 'Boards usually ban cameras over privacy or looks. The letter agrees with both and gives them wording to vote on, which is easier to say yes to than "drop it".' },
  { title: 'Let the other homes sign', text: 'Every home with a camera has the same deadline. Use the button under the letter, and ask neighbors without a camera too: the wording protects their windows.' },
  { title: 'Mind the deadline while you wait', text: 'A letter does not stop a fine. If the date is close and you have no answer, take a dated photo, turn or move the camera inside a window, and say in writing that you did it while the board decides.' },
  { title: 'If the board says no', text: 'Owners can ask for a special meeting of the owners, to vote on the rule or on who sits on the board. Your bylaws or state law say how many signatures that takes. “Remove directors or call a vote” collects them.' },
];
