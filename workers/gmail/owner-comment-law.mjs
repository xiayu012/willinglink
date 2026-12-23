// 董事会开会时业主有没有权发言、能不能限时、能不能把人请出去（2026-12-23，r/HOA t517g1，两位业主搅乱线上会议，董事会想强制开摄像头）。
// 56 个辖区在法条库里搜过，下面每条都读过原句；没列的州没找到这类条文（见 law-sweeps.mjs）。
// hoa、condo：信里写给全体业主的那一句。vote：表决前要让业主就那一项发言。out：条文准许主席警告后把扰乱会议的人请出去。
// phone：线上开会必须让人能用电话参加，所以不能强制开摄像头。note：只给董事会看的提醒。
/** @typedef {{ cite: string; url: string; says: string; vote?: boolean; out?: string; phone?: string; note?: string }} CommentRule */

const one = (cite, url, says, more = {}) => ({ cite, url, says, ...more });
const LIMIT = 'and lets the board set reasonable time limits';
const WA_PHONE = 'Washington requires a telephone option when a board meeting is held by remote connection (RCW 64.90.445(3)(d)), so a camera cannot be a condition of taking part.';

/** both：两种房子同一条。 @type {Record<string, { hoa?: CommentRule; condo?: CommentRule; both?: CommentRule }>} */
export const COMMENT_LAW = {
  Arizona: {
    hoa: one('A.R.S. §33-1804(A)', 'https://www.hopb.co/arizona-planned-communities-act-ars-section-33-1801', `A.R.S. §33-1804(A) gives owners the right to attend and speak ${LIMIT}.`, { vote: true, note: 'Arizona owners may also record the open part of the meeting.' }),
    condo: one('A.R.S. §33-1248(A)', 'https://www.hopb.co/arizona-condominium-act-33-1201', `A.R.S. §33-1248(A) gives owners the right to attend and speak ${LIMIT}.`, { vote: true, note: 'Arizona owners may also record the open part of the meeting.' }),
  },
  California: { both: one('Civil Code §4925(b)', 'https://www.hopb.co/california-davis-stirling-common-interest-development-act', 'Civil Code §4925(b) gives every member the right to speak, within a reasonable time limit set by the board.', { phone: 'California requires a telephone option when a meeting is held entirely by teleconference (Civil Code §4926), so a camera cannot be a condition of taking part.' }) },
  Colorado: { both: one('C.R.S. §38-33.3-308(2.5)(b)', 'https://www.hopb.co/colorado-common-interest-ownership-act-article-33-3', `C.R.S. §38-33.3-308(2.5)(b) lets owners speak on an issue before the board votes on it ${LIMIT}.`, { vote: true, note: 'When owners disagree on an item, Colorado asks the board to hear a reasonable number of speakers on each side.' }) },
  Connecticut: { both: one('Conn. Gen. Stat. §47-250(b)(4)', 'https://www.cga.ct.gov/current/pub/chap_828.htm', 'Conn. Gen. Stat. §47-250(b)(4) gives owners a reasonable opportunity to comment at each board meeting.') },
  Delaware: { both: one('25 Del. C. §81-308A', 'https://delcode.delaware.gov/title25/c081/sc03/', 'Under 25 Del. C. §81-308A, the agenda of a board meeting includes time for owners to comment.') },
  'District of Columbia': { condo: one('D.C. Code §42-1903.03(c)', 'https://code.dccouncil.gov/us/dc/council/code/titles/42/chapters/19', 'D.C. Code §42-1903.03(c) sets aside time for owners to comment at each regularly scheduled board meeting.') },
  Florida: {
    hoa: one('Fla. Stat. §720.303(2)(b)', 'https://www.flsenate.gov/Laws/Statutes/2025/Chapter720/All', 'Fla. Stat. §720.303(2)(b) gives members the right to attend board meetings and to speak on every designated item, under reasonable written rules on how often, how long and how members speak.', { vote: true, note: 'The Florida rules must be in writing. On an item placed on the agenda by petition, each member gets at least 3 minutes (Fla. Stat. §720.303(2)).' }),
    condo: one('Fla. Stat. §718.112(2)(c)', 'https://www.flsenate.gov/Laws/Statutes/2026/718.112', 'Fla. Stat. §718.112(2)(c) gives unit owners the right to attend board meetings and to speak on every designated agenda item, under reasonable written rules on how often, how long and how owners speak.', { vote: true, phone: 'In a Florida condominium, the notice of a video meeting must give a conference telephone number (Fla. Stat. §718.112(2)(c)), so a camera cannot be a condition of taking part.', note: 'The Florida rules must be in writing. A board meeting held by video must be recorded, and the recording kept as an official record.' }),
  },
  Hawaii: {
    hoa: one('HRS §421J-5(a)', 'https://www.hopb.co/hawaii-planned-community-associations-title-23-chapter-421j', 'Under HRS §421J-5(a), board meetings are open to members to give input on the matters being discussed.'),
    condo: one('HRS §514B-125', 'https://www.hopb.co/hawaii-condominium-property-act-title-28-chapter-514b', 'Under HRS §514B-125, owners may take part in the discussion at board meetings under rules the board adopts.', { note: 'Hawaii asks the board to notify all owners of these rules and of any change to them.' }),
  },
  Idaho: { both: one('Idaho Code §55-3204', 'https://legislature.idaho.gov/wp-content/uploads/statutesrules/idstat/Title55/T55CH32.pdf', 'Our board meetings are open to members (Idaho Code §55-3204).') },
  Illinois: { hoa: one('765 ILCS 160/1-40(b)(6)', 'https://www.hopb.co/illinois-common-interest-community-association-act-765-ilcs-160', 'Under 765 ILCS 160/1-40(b)(6), part of each board meeting is kept for comments by members, and the board sets how long it lasts and where it falls in the meeting.') },
  Indiana: {
    hoa: one('Ind. Code §32-25.5-3-3(g)', 'https://iga.in.gov/ic/2026/Title_32/Article_25.5.pdf', 'Members have the right to attend our board meetings (Ind. Code §32-25.5-3-3(g)).'),
    condo: one('Ind. Code §32-25-8-2.5', 'https://iga.in.gov/ic/2026/Title_32/Article_25.pdf', 'Owners are entitled to attend our board meetings (Ind. Code §32-25-8-2.5).'),
  },
  Kansas: { both: one('K.S.A. 58-4612(d)', 'https://www.hopb.co/kansas-uniform-common-interest-owners-bill-of-rights-act-chapter-58-article-46', 'K.S.A. 58-4612(d) gives owners a reasonable opportunity to comment at each board meeting.') },
  Kentucky: { hoa: one('KRS 381.793(2)', 'https://www.hopb.co/kentucky-planned-community-act', 'Unless the bylaws say otherwise, our board meetings are open to owners (KRS 381.793(2)).') },
  Louisiana: { hoa: one('La. R.S. 9:1141.26(B)', 'https://www.hopb.co/louisiana-homeowners-association-act-title-9-section-1141', 'Our board meetings are open to lot owners (La. R.S. 9:1141.26(B)).') },
  Maine: { both: one('33 M.R.S. §1603-108', 'https://www.hopb.co/maine-condominium-act-title-33-chapter-31', 'Owners have the right to attend our board meetings, subject to reasonable rules set by the board (33 M.R.S. §1603-108).') },
  Maryland: {
    hoa: one('Md. Code, Real Prop. §11B-111', 'https://www.hopb.co/maryland-homeowners-association-act-title-11b', 'Md. Code, Real Prop. §11B-111 sets aside time during a meeting for owners to comment, under reasonable rules adopted by the board.'),
    condo: one('Md. Code, Real Prop. §11-109(c)(7)', 'https://www.hopb.co/maryland-condominium-act-title-11', 'Md. Code, Real Prop. §11-109(c)(7) sets aside time during a meeting for owners to comment, under reasonable rules adopted by the board.'),
  },
  // 发言和请出去的规定是 2026 年第 61 章新加的。同一章的另几条写明 2027-01-01 生效，这一条自己的生效日没读到，按同一天写。
  Minnesota: { both: one('Minn. Stat. §515B.3-103(g)', 'https://www.revisor.mn.gov/statutes/cite/515B/full', 'From January 1, 2027, Minn. Stat. §515B.3-103(g) lets an owner speak on an agenda item before the board acts on it, within a reasonable time limit.', { vote: true, out: 'Minn. Stat. §515B.3-103(g), from January 1, 2027', note: 'Minnesota does not let a board fine an owner for speaking at a meeting or for giving a written statement.' }) },
  Nevada: { both: one('NRS 116.31085(1)', 'https://www.leg.state.nv.us/NRS/NRS-116.html', 'NRS 116.31085(1) lets an owner attend and speak at board meetings, within reasonable time limits set by the board.') },
  'New Hampshire': { condo: one('RSA 356-B:37-c', 'https://www.hopb.co/new-hampshire-condominium-act-title-xxxi-chapter-356b', 'Under RSA 356-B:37-c, owners may comment on any matter affecting the association at an open regular board meeting held at least once each quarter.') },
  'New Jersey': { condo: one('N.J.S.A. 46:8B-13(a)', 'https://www.hopb.co/new-jersey-condominium-act-chapter-46-8b', 'Board meetings where binding votes are taken are open to all unit owners (N.J.S.A. 46:8B-13(a)).') },
  'New Mexico': { hoa: one('NMSA §47-16-17(D)', 'https://www.hopb.co/new-mexico-homeowner-association-act-chapter-47-article-16', `NMSA §47-16-17(D) gives lot owners the right to attend and speak at open meetings ${LIMIT}.`) },
  'North Carolina': {
    hoa: one('N.C. Gen. Stat. §47F-3-108(b)', 'https://www.hopb.co/north-carolina-hoa-laws-planned-community-act-chapter-47f', 'N.C. Gen. Stat. §47F-3-108(b) gives owners, at regular intervals, time to speak to the board, and lets the board set reasonable limits on speaking time and on the number of speakers on each side.'),
    condo: one('N.C. Gen. Stat. §47C-3-108(b)', 'https://www.hopb.co/north-carolina-hoa-laws-condominium-act-chapter-47c', 'N.C. Gen. Stat. §47C-3-108(b) gives owners, at regular intervals, time to speak to the board, and lets the board set reasonable limits on speaking time and on the number of speakers on each side.'),
  },
  // 俄勒冈写明：能旁听，但除非章程或董事会准许，没有参与的权利。写给业主的话只说开放，不拿这一句压人。
  Oregon: {
    hoa: one('ORS 94.644(1)', 'https://www.oregonlegislature.gov/bills_laws/ors/ors094.html', 'Our board meetings are open to owners (ORS 94.644(1)).', { note: 'In Oregon, owners may attend, and speaking is up to your documents or the board.' }),
    condo: one('ORS 100.420(1)', 'https://www.oregonlegislature.gov/bills_laws/ors/ors100.html', 'Our board meetings are open to unit owners (ORS 100.420(1)).', { note: 'In Oregon, owners may attend, and speaking is up to your documents or the board.' }),
  },
  Texas: { hoa: one('Tex. Prop. Code §209.0051(c)', 'https://statutes.capitol.texas.gov/docviewer/?docName=PR.209.htm', 'Our board meetings are open to owners (Tex. Prop. Code §209.0051(c)).') },
  Utah: {
    hoa: one('Utah Code §57-8a-226(4)', 'https://le.utah.gov/xcode/Title57/Chapter8A/C57-8a_1800010118000101.pdf', 'Utah Code §57-8a-226(4) gives each owner a reasonable opportunity to comment at each board meeting, and lets the board keep comments to one period of the meeting.'),
    condo: one('Utah Code §57-8-57(4)', 'https://le.utah.gov/xcode/Title57/Chapter8/C57-8_1800010118000101.pdf', 'Utah Code §57-8-57(4) gives each owner a reasonable opportunity to comment at each meeting of the management committee, and lets it keep comments to one period of the meeting.'),
  },
  Vermont: { both: one('27A V.S.A. §3-108(b)(4)', 'https://legislature.vermont.gov/statutes/fullchapter/27A/003', '27A V.S.A. §3-108(b)(4) gives owners a reasonable opportunity to comment at each board meeting.') },
  Virginia: {
    hoa: one('Va. Code §55.1-1816(D)', 'https://law.lis.virginia.gov/vacodefull/title55.1/chapter18/', 'Va. Code §55.1-1816(D) sets aside time at each board meeting for owners to comment, under reasonable rules adopted by the board.'),
    condo: one('Va. Code §55.1-1949(D)', 'https://law.lis.virginia.gov/vacodefull/title55.1/chapter19/', 'Va. Code §55.1-1949(D) sets aside time at each board meeting for owners to comment, under reasonable rules adopted by the board.'),
  },
  Washington: { both: one('RCW 64.90.445(2)', 'https://app.leg.wa.gov/RCW/default.aspx?cite=64.90&full=true', 'RCW 64.90.445(2) gives owners a reasonable opportunity to comment at each board meeting.', { out: 'RCW 64.90.445(2)(a)', phone: WA_PHONE }) },
};

/** 说了是哪一种就给哪一条；没说、两种又不同的州，给业主协会那条之前要先问（differs）。 */
export function commentRule(state = '', condo = false) {
  const s = COMMENT_LAW[state];
  return s ? s.both ?? (condo ? s.condo : s.hoa) ?? null : null;
}
/** 公寓和独栋小区的条文不同（或只有一种有）的州：页面上要勾一下。 */
export const COMMENT_KIND_STATES = Object.keys(COMMENT_LAW).filter((s) => !COMMENT_LAW[s].both);
