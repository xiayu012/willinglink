// 第一份太阳能申请来了，章程一个字没写（2026-12-23，r/HOA qsmt57：律师说现在可以不批，但州里正在立法保护业主；董事会不想禁，只怕装得难看）。
// 怕的是样子、漏水、谁修，不是太阳能本身。所以写成装得好就能批的几条，全小区一样；第一户不用等规则写完，按草稿先审。
// 位置不写死“只能在屋后”：好几州规定限制位置不能让发电少一成，读帖里也反复为这一句吵（mltlkr、r8fhpj）。
// 州法只引 change-request.mjs 里早先读过的；没有读过的州请律师核对，信里不猜。
import { human } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';
import { SOLAR_LIMITS } from './change-request.mjs';

export const SOLAR_DECIDE_DAYS = 30;
const clean = (/** @type {unknown} */ s) => String(s ?? '').trim().replace(/\s+/g, ' ').replace(/[.\s]+$/, '');
export const SOLAR_RULES = [
  'Panels lie flat along the roof, a few inches above it at most, and do not rise above the ridge or hang past the edge.',
  'Frames, rails and visible pipes are black or match the roof or wall behind them. Wires run inside the attic or in a straight, painted line.',
  'The owner picks the side of the roof with the installer. If one side faces the street and another side would produce nearly as much, use the other side. The installer\'s report shows the numbers. If the other side produces at least 10 percent less, the street side is allowed.',
  'A licensed installer does the work, with the city or county permits. The owner sends the association copies of the permit and the final inspection.',
  'The owner looks after the panels, pays for any damage they cause, and takes them off and puts them back at their own cost when the roof needs work. The next owner takes this over.',
  `The owner sends a drawing, product sheets and the installer's report. The committee answers in writing within ${SOLAR_DECIDE_DAYS} days. If it says no, it names the point that is not met and what would be approved.`,
  'The same points apply to every home, including the directors\' homes.',
];

/** 董事写给其他董事：先把这几条定下来。 */
export function solarLetter({ state = '', why = '', hoaName = '', name = '', due = human(addDays(fineToday(), 14)) }) {
  const law = SOLAR_LIMITS[/** @type {keyof typeof SOLAR_LIMITS} */ (state)];
  return [
    hoaName ? `To the directors, ${hoaName}` : 'To the directors', '',
    'We have a request for solar panels, and our documents say nothing about them. I would like us to agree on clear points now, so that the first owner and every one after gets the same answer.',
    ...(clean(why) ? ['', `${clean(why)}.`] : []), '',
    'The points I propose:', '',
    ...SOLAR_RULES.map((x, i) => `${i + 1}. ${x}`), '',
    ...(law ? [`The state law to keep to: ${law}`, ''] : []),
    `${law ? 'Before we vote, please have our attorney confirm that this is still the current law and that these points fit it' : 'Before we vote, please have our attorney tell us what our state\'s law says today about solar panels, including any bill about to pass'}, whether the board can adopt this itself under our documents, and what notice owners must get first. If the association owns or repairs the roofs, we also need a signed agreement for each home.`, '',
    'I suggest we do not make the first owner wait. We can review that request by these points now, and tell the owner today which papers to send.', '',
    `With this I am sending you a message for every home, so that owners can comment before we vote. Please answer by ${due}, and tell me which point you would change.`,
    ...(clean(name) ? ['', clean(name)] : []),
  ].join('\n');
}

/** 给每一户：表决以前先看，提意见。 */
export function solarNotice({ hoaName = '', name = '' }) {
  return {
    title: 'For every home: send it before the board votes',
    recipient: 'All owners\' emails (mail it to homes without one)',
    subject: 'Solar panels: the points we want to agree on',
    watch: false,
    body: [
      hoaName ? `To every home in ${hoaName}` : 'To every home', '',
      'An owner has asked to put up solar panels, and our documents do not mention them. The board wants to allow them, with the same clear points for every home. This is the draft. Nothing is decided yet.', '',
      ...SOLAR_RULES.map((x, i) => `${i + 1}. ${x}`), '',
      'Please reply if:',
      '- You would change one of these points. Tell us which one and how.',
      '- You are thinking about solar yourself. Several homes that ask together may get a better price.',
      '- You worry about glare or the view from your home. Tell us where, so that we can look at it.', '',
      'We will send you the date of the open board meeting where this is voted on.', '',
      ...(clean(name) ? [clean(name)] : []), 'For the board',
    ].join('\n'),
  };
}
