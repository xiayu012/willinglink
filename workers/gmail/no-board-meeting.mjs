// 董事会一个人都不剩了：任何一位业主自己召集会议选新董事（2026-12-22，帖子 17sz9dm：亚利桑那，四成业主签名罢免，
// 投票前几周整个董事会集体辞职，物业取消会议、不再回信；其中两人一月自动上任，准备把主席请回来。同类：svjpvq、w36jpj、lekwfu、197e5ty、gg2gui）。
// 以前的功能都要向董事会递请愿书，没有董事会就没人收。这里出的是会议通知本身，业主自己寄给每一户。
// 读过原文（2026-12-22）：A.R.S. §10-3811(F)、§33-1804(B)、§33-1813、§10-3703；8 Del. C. §223(a)、§114（对非股份公司适用，股东读作会员）；
// K.S.A. §17-6513(a)(2)、§17-6014；MCL §450.2515a(4)；18 O.S. §1068（同法把股份读作会员资格）；15 Pa.C.S. §5725(c.1)。
// 亚利桑那有一处要防：§33-1804(B) 列的召集人是主席、过半董事或 25% 的业主，对方可能拿它来争，所以请 25% 的业主一起署名，两条路都站得住。
// 佛州 §617.0809 是会员补选或请法院补，已有接管人通知（receiver-notice），这里不重复。没有这条的州不出通知，指去联名请愿。
import { addDays, fineToday } from './fine-dispute.mjs';
import { human } from './dates.mjs';

export const NO_BOARD_STATES = {
  Arizona: { cite: 'A.R.S. §10-3811(F)', min: 10, max: 50, how: 'Hand deliver it or mail it with prepaid U.S. mail to every lot, 10 to 50 days before the meeting (A.R.S. §33-1804(B)). An email or a post online does not replace that.', court: 'A court can also order a member meeting when no annual meeting was held for 15 months, and may make the association pay your costs (A.R.S. §10-3703).' },
  Delaware: { cite: '8 Del. C. §223(a)', how: 'Follow the notice time and method in your bylaws.', court: 'The same section lets any member ask the Court of Chancery to order an election instead.' },
  Kansas: { cite: 'K.S.A. §17-6513(a)(2)', how: 'Follow the notice time and method in your bylaws.', court: 'The same section lets any member ask the district court to order an election instead.' },
  Michigan: { cite: 'MCL §450.2515a(4)', how: 'Follow the notice time and method in your bylaws.', court: '' },
  Oklahoma: { cite: '18 O.S. §1068', how: 'Follow the notice time and method in your bylaws.', court: 'The same section lets any member ask the district court to order an election instead.' },
  Pennsylvania: { cite: '15 Pa.C.S. §5725(c.1)', how: 'Follow the notice time and method in your bylaws.', court: '' },
};
const t = (x) => String(x || '').trim().replace(/[.\s]+$/, '');

/** 亚利桑那：通知要在会前 10 到 50 天。日期看得懂又不在范围里才提醒。 */
export function dateProblem(state, when, today = fineToday()) {
  const s = NO_BOARD_STATES[state];
  const d = Date.parse(/\b20\d\d\b/.test(String(when)) ? String(when) : '');
  if (!s?.min || Number.isNaN(d)) return null;
  const days = Math.round((d - Date.parse(`${today}T00:00:00`)) / 864e5);
  return days < s.min || days > s.max ? `${state} needs ${s.min} to ${s.max} days between mailing this and the meeting. From today that is ${human(addDays(today, s.min))} to ${human(addDays(today, s.max))}. Allow extra days for mailing.` : null;
}

export function noBoardNotice({ state = '', hoaName = '', gone = '', seats = '', when = '', time = '', where = '', joined = '', run = '', contact = '', name = '', home = '' }) {
  const s = NO_BOARD_STATES[state];
  if (!s) return '';
  const hoa = t(hoaName) || 'our association';
  const n = t(seats);
  return [
    `NOTICE OF SPECIAL MEETING OF THE MEMBERS${hoaName ? `, ${t(hoaName)}` : ''}`,
    '',
    'To every owner:',
    '',
    `${hoa.charAt(0).toUpperCase()}${hoa.slice(1)} has no directors in office.${gone ? ` ${t(gone)}.` : ''} Until owners elect new ones, nobody can lawfully approve a payment, a repair or a contract for us.`,
    '',
    `When no director is in office, any member may call a special meeting of the members (${s.cite}). I am a member, and I call this meeting.${joined ? ` These owners join in calling it: ${t(joined)}.` : ''}`,
    '',
    ...(when ? [`Date: ${t(when)}`] : []),
    ...(time ? [`Time: ${t(time)}`] : []),
    ...(where ? [`Place: ${t(where)}`] : []),
    `Purpose: to elect directors to fill ${n ? `the ${/^\d+$/.test(n) && n !== '1' ? `${n} vacant seats` : n === '1' ? 'vacant seat' : n}` : 'the vacant seats'} on the board.`,
    '',
    'Agenda:',
    '1. Check in owners and proxies, and announce whether there is a quorum.',
    '2. Choose a person to chair the meeting and two owners to count the votes.',
    '3. Take nominations. Any eligible owner may be nominated or volunteer.',
    '4. Vote, count in front of the owners, and announce the result.',
    '',
    'Please come, or give a neighbor your proxy in the form our bylaws allow. Without a quorum we cannot elect anyone.',
    ...(run ? ['', `Willing to serve so far: ${t(run)}.`] : []),
    ...(contact ? ['', `Questions or to volunteer: ${t(contact)}`] : []),
    '',
    ...[t(name), t(home)].filter(Boolean),
  ].join('\n').trim();
}
