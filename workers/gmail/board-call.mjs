// 董事自己能不能召集董事会（2026-12-23，r/HOA 18df650：加州一位董事兼秘书，主席和物业不肯把他的两项列进议程，开会前一小时取消会议）。
// 原来只会写“请把它列入下次议程”，求的正是不肯列的那个人。许多州的非营利公司法写明：秘书、任意两位董事，或 20% 的董事就能召集。
// 五人以下的董事会，一位董事就占 20%。所以先客气地请董事会排上，排不上就由他自己发会议通知。
// 条文 2026-12-23 逐州读过原文，56 个辖区见 law-sweeps/board-meeting-call.mjs。除伊利诺伊、特拉华（写在小区法里）外，都只管注册成非营利公司的协会，
// 而且章程可以另外规定，所以每句都带着这两个条件。佛州只有主席、会长能召集，纽约要看章程，肯塔基要向法院申请：对普通董事没用，不写进信。
import { onWhen } from './dates.mjs';

const TWENTY = { share: 0.2, who: 'the presiding officer, the president or 20 percent of the directors in office' };
/** roles：凭职务一个人就能召集；count：几位董事一起；share：占在任董事的比例；days：读到的给董事的最短通知。 */
export const BOARD_CALL = {
  Arizona: { cite: 'A.R.S. §10-3822(D)', ...TWENTY, days: 'two days' },
  Arkansas: { cite: 'Ark. Code §4-33-822(d)', ...TWENTY, days: 'two days' },
  California: { cite: 'Cal. Corp. Code §7211(a)(1)', roles: ['vice president', 'secretary'], count: 2, who: 'the chair, the president, any vice president, the secretary or any two directors', days: '48 hours by email or in person, or four days by first-class mail', owners: 'Owners must also get at least four days\' notice with the agenda (Civil Code §4920(a)).' },
  Delaware: { cite: '25 Del. C. §81-308A(a)', share: 0.500001, who: 'the president or a majority of the executive board', act: true },
  'District of Columbia': { cite: 'D.C. Code §29-406.22(c)', share: 0.2, who: 'the chair, the highest ranking officer or 20 percent of the directors in office', days: 'two days' },
  Georgia: { cite: 'O.C.G.A. §14-3-820(b)', share: 0.2, who: 'the chair, the chief executive officer or 20 percent of the directors in office', days: 'two days' },
  Hawaii: { cite: 'HRS §414D-145(d)', ...TWENTY, days: 'two days' },
  Idaho: { cite: 'Idaho Code §30-30-614(4)', ...TWENTY, days: 'two days' },
  Illinois: { cite: '765 ILCS 605/18(a)(19) for condominiums, 765 ILCS 160/1-40 for other communities it covers', share: 0.25, who: 'the president or 25 percent of the board', act: true },
  Indiana: { cite: 'Ind. Code §23-17-15-3(c)', ...TWENTY, days: 'two days' },
  Iowa: { cite: 'Iowa Code §504.823(4)', ...TWENTY, days: 'two days' },
  Maine: { cite: '13-B M.R.S. §706(2)', count: 2, who: 'the chair, the president or any two directors' },
  Minnesota: { cite: 'Minn. Stat. §317A.231, subd. 4', count: 1, who: 'any director', days: 'five days' },
  Missouri: { cite: 'Mo. Rev. Stat. §355.386(3)', ...TWENTY, days: 'two days' },
  Montana: { cite: 'Mont. Code §35-2-429(4)', ...TWENTY, days: 'two days' },
  Nebraska: { cite: 'Neb. Rev. Stat. §21-1982(d)', ...TWENTY, days: 'two days' },
  'North Carolina': { cite: 'N.C. Gen. Stat. §55A-8-22(c)', ...TWENTY },
  'North Dakota': { cite: 'N.D. Cent. Code §10-33-39(3)', count: 1, who: 'any director', days: 'ten days' },
  Ohio: { cite: 'Ohio Rev. Code §1702.31(A)', roles: ['vice president'], count: 2, who: 'the chair, the president, any vice president or any two directors' },
  Oregon: { cite: 'ORS §65.344(3)', ...TWENTY, days: 'two days' },
  'South Carolina': { cite: 'S.C. Code §33-31-822(d)', ...TWENTY, days: 'two days' },
  Tennessee: { cite: 'Tenn. Code §48-58-201(b)', count: 2, who: 'the presiding officer, the president or any two directors', days: 'two days' },
  Vermont: { cite: '11B V.S.A. §8.22(d)', ...TWENTY },
  Washington: { cite: 'RCW §24.03A.555(3)', roles: ['secretary'], share: 0.2, who: 'the president, the secretary or 20 percent of the directors in office', days: '48 hours' },
  Wisconsin: { cite: 'Wis. Stat. §181.0822', ...TWENTY, days: 'two days' },
  Wyoming: { cite: 'Wyo. Stat. §17-19-822(d)', ...TWENTY, days: 'two days' },
};

const t = (x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.\s]+$/, '');
const people = (x) => t(x).split(/\s*(?:,|;|&|\band\b)\s*/i).filter(Boolean).length;
const ruleOf = (state) => /** @type {Record<string, { cite: string, who: string, roles?: string[], count?: number, share?: number, days?: string, owners?: string, act?: boolean }>} */ (BOARD_CALL)[String(state ?? '').trim()];

/** 本州的规定，一句话，带着条件；没有的州返回空。 */
export function callLaw(state) {
  const r = ruleOf(state);
  if (!r) return '';
  return r.act ? `Under ${r.cite}, ${r.who} may call a board meeting.` : `If the association is incorporated as a nonprofit corporation, then under ${r.cite} ${r.who} may call a board meeting, unless our articles or bylaws say otherwise.`;
}

/** 还差几位董事一起才能召集：0 就是现在就能；不知道董事会几个人返回 null。没有规定的州返回 undefined。 */
export function callersNeeded({ state = '', role = '', seats = '', joined = '' }) {
  const r = ruleOf(state);
  if (!r) return undefined;
  const mine = t(role).toLowerCase();
  if (/^(board )?president$/.test(mine) || (r.roles ?? []).includes(mine)) return 0;
  const have = 1 + people(joined);
  const n = Number(/^\d{1,2}$/.test(t(seats)) ? t(seats) : NaN);
  const need = Math.min(r.count ?? Infinity, r.share && n ? Math.ceil(n * r.share - 1e-9) : Infinity);
  return Number.isFinite(need) ? Math.max(0, need - have) : null;
}

/** 备忘录里的一段：排不上就自己召集，或请别的董事一起召集。 */
export function callStep(a, due) {
  const need = callersNeeded(a);
  if (need === undefined) return [];
  if (need === 0) return [`${callLaw(a.state)} I would rather the board set the date together. If it has not by ${due}, I will send the notice for the meeting myself.`];
  return [`${callLaw(a.state)} ${need === null ? 'If you will join me in calling one, please reply to this memo and say so.' : `I need ${need === 1 ? 'one more director' : `${need} more directors`} to join me in calling one. If you will, please reply to this memo and say so.`}`];
}

/** 会议通知本身。没有日期、或人数不够时不出。 */
export function boardCallNotice(a) {
  if (callersNeeded(a) !== 0 || !t(a.when)) return '';
  const r = ruleOf(a.state);
  const role = t(a.role);
  const items = t(a.agenda).split(/\s*(?:;|\n)\s*/).filter(Boolean);
  return [
    `NOTICE OF A SPECIAL MEETING OF THE BOARD OF DIRECTORS${a.hoaName ? `, ${t(a.hoaName)}` : ''}`,
    '',
    'To every director and the manager:',
    '',
    `As ${role ? `${role.toLowerCase()} of the association` : 'a director'}${t(a.joined) ? `, together with ${t(a.joined)}` : ''}, I call a special meeting of the board. ${callLaw(a.state)}`,
    '',
    `Date and time: ${onWhen(a.when).trim().replace(/^on /, '')}`,
    ...(t(a.place) ? [`Place: ${t(a.place)}`] : []),
    '',
    'Agenda:',
    ...[...(items.length ? items : ['The matter in my memo to the board']), 'A vote on each item, recorded by name in the minutes'].map((x, i) => `${i + 1}. ${x[0].toUpperCase()}${x.slice(1)}`),
    '',
    `Please send this notice and agenda to all owners today, the same way other board meetings are announced.${r?.owners ? ` ${r.owners}` : ''}`,
    'We need a quorum to decide anything. If you cannot attend, reply today with the nearest time you can.',
    ...([t(a.name), role || 'Director'].filter(Boolean).length ? ['', ...[t(a.name), role || 'Director'].filter(Boolean)] : []),
  ].join('\n');
}
