/* 协会在州里的公司登记失效了（没交年报被解散、撤销或停权），怎么补回来（2026-12-23，r/HOA 1mdmtgg：密歇根公寓协会 2008 年起没有登记，
 * 业主拿它威胁起诉董事；网站 AI 答“补交只管以后，管不了以前”，说反了：密歇根 §450.2925 写明补交后等于没有解散过，期间签的合同有效）。
 * 同一件事两边都有人问：董事问怎么收场，业主问这个协会还算不算数。所以一份规则写三封信：董事写给其他董事（请大家授权一个人去补交）、
 * 董事答复提出这事的业主、业主写给董事会。
 * 56 个辖区的结论在 law-sweeps.mjs；这里只收读到条文的，law 只写条文说的效果，不下“以前的会费都有效/都无效”的结论。
 * 立场：这是补文件，不是谁的把柄。业主信里写明不主张会费作废；董事信里写明补之前别拿协会名义签能等的新合同。 */
import { human } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';

/** @typedef {{ cite?: string, url: string, law?: string, years?: number, late?: boolean, kind?: 'new' | 'suspended' | 'gap' }} Standing
 * years：条文给的期限；late：过了期限条文另有补办的路；kind：new 只能重新成立，suspended 是停权不是解散，gap 条文不管中间那段。 */

/* 条文原句的意思：追溯到解散那天，之后就当没有解散过。 */
const back = (/** @type {string} */ cite, /** @type {string} */ url, /** @type {Partial<Standing>} */ more = {}) => ({ cite, url, ...more, law: `Under ${cite}, a reinstatement relates back to the date the corporation was dissolved, and the corporation carries on as if that had never happened.` });
/* 条文说的是补回来以后，期间做的事有效。 */
const valid = (/** @type {string} */ cite, /** @type {string} */ url, /** @type {Partial<Standing>} */ more = {}) => ({ cite, url, ...more, law: `Under ${cite}, a reinstatement validates what the corporation did in its name in the meantime.` });
const own = (/** @type {string} */ cite, /** @type {string} */ url, /** @type {string} */ says, /** @type {Partial<Standing>} */ more = {}) => ({ cite, url, ...more, law: `Under ${cite}, ${says}` });
const hopb = (/** @type {string} */ x) => `https://www.hopb.co/${x}`;

/** @type {Record<string, Standing>} */
export const STANDING = {
  Alabama: { url: hopb('alabama-nonprofit-corporation-law-title-10a-chapter-3') },
  Alaska: { cite: 'AS §10.20.325', url: 'https://www.commerce.alaska.gov/web/cbpl/Corporations/ReinstateDissolvedEntity', kind: 'new', law: 'Under AS §10.20.325, Alaska can dissolve a nonprofit corporation that does not file its biennial report. The state\'s Division of Corporations says a dissolved nonprofit corporation cannot be reinstated and has to file new articles of incorporation.' },
  Arizona: back('A.R.S. §10-11422', hopb('arizona-nonprofit-corporation-act-title-10-chapters-24-40'), { years: 6 }),
  Arkansas: back('Ark. Code §4-33-1422', hopb('arkansas-nonprofit-corporation-act-of-1993-title-4-chapter-33'), { years: 2 }),
  /* 加州停权分两条线，处理办法不同（2026-12-24 读帖 1q6rl8a：被税务局停权，信引的却是州务卿那条）。没说是哪一家时两条都写明。 */
  California: { cite: 'Corp. Code §5008.6', url: hopb('california-nonprofit-mutual-benefit-corporation-law'), kind: 'suspended', law: 'California suspends a corporation on two separate tracks, and the state\'s record says which. The Secretary of State can suspend it for a missing statement of information (Corp. Code §5008.6). The Franchise Tax Board can suspend it over unpaid taxes (Rev. & Tax. Code §23301) or missing returns (§23301.5), and lifting that takes a certificate of revivor from that board (§23305).' },
  Colorado: own('C.R.S. §7-90-1005', hopb('colorado-revised-nonprofit-corporation-act-title-7-articles-121-137'), 'once an entity is reinstated, its existence is treated as having continued without interruption. People who relied on the dissolution before they had notice of the reinstatement keep their rights.'),
  Connecticut: back('Conn. Gen. Stat. §33-1183', 'https://www.cga.ct.gov/current/pub/chap_602.htm'),
  Delaware: valid('8 Del. C. §312(e)', 'https://delcode.delaware.gov/title8/c001/sc12/'),
  'District of Columbia': back('D.C. Code §29-106.03', 'https://code.dccouncil.gov/us/dc/council/code/sections/29-106.03'),
  Florida: back('Fla. Stat. §617.1422', 'https://www.flsenate.gov/Laws/Statutes/2024/Chapter617/All'),
  Georgia: back('O.C.G.A. §14-3-1422', hopb('georgia-nonprofit-corporation-code-title-14-chapter-3'), { years: 5 }),
  Hawaii: back('HRS §414D-250', hopb('hawaii-nonprofit-corporations-act-title-23-chapter-414d'), { years: 2 }),
  Idaho: back('Idaho Code §30-21-603', 'https://legislature.idaho.gov/statutesrules/idstat/title30/t30ch21/sect30-21-603/', { years: 10 }),
  Illinois: own('§112.45 of the General Not For Profit Corporation Act (805 ILCS 105)', hopb('illinois-general-not-for-profit-corporation-act-of-1986-805-ilcs-105'), 'once a corporation is reinstated, its existence is treated as having continued without interruption, and what its members, officers and agents did in its name in the meantime is ratified and confirmed.'),
  Indiana: back('Ind. Code §23-0.5-6-3', 'https://law.counselstack.com/statute/in/23-0.5-6-3', { years: 5 }),
  Iowa: back('Iowa Code §504.1423', hopb('revised-iowa-nonprofit-corporation-act-title-xii-chapter-504')),
  Kansas: valid('K.S.A. §17-7002', 'https://codes.findlaw.com/ks/chapter-17-corporations/ks-st-sect-17-7002/'),
  Kentucky: back('KRS §14A.7-030', 'https://codes.findlaw.com/ky/title-iii-executive-branch/ky-rev-st-sect-14a-7-030/'),
  Louisiana: back('La. R.S. §12:262.1(E)', hopb('louisiana-nonprofit-corporation-law'), { years: 3 }),
  Maine: back('13-B M.R.S. §1114', 'https://www.legislature.maine.gov/statutes/13-B/title13-B.docx', { years: 6, late: true }),
  Maryland: valid('Md. Code, Corps. & Ass\'ns §3-512', 'https://law.counselstack.com/statute/md/gca/3-512'),
  Massachusetts: own('G.L. c. 156B §108 and c. 180 §10C', 'https://malegislature.gov/Laws/GeneralLaws/PartI/TitleXXII/Chapter156b/Section108', 'the state can revive a dissolved corporation, and what it did in the meantime is then ratified.'),
  Michigan: own('MCL §450.2925', hopb('michigan-nonprofit-corporation-act-162-of-1982'), 'the association files its missing annual reports, up to the last five, and pays the missed fees and $5 for each late report. Its rights are then the same as if it had never been dissolved, and all contracts it entered into in the meantime are valid and enforceable.'),
  Minnesota: own('Minn. Stat. §317A.827', hopb('minnesota-nonprofit-corporation-act-chapter-317a'), 'filing one annual registration returns the corporation to active status as of the date it was dissolved, and validates contracts and other acts within its articles.'),
  Mississippi: back('Miss. Code §79-11-351', hopb('mississippi-nonprofit-corporation-act-title-79-chapter-11')),
  Missouri: back('Mo. Rev. Stat. §355.716', 'https://revisor.mo.gov/main/OneChapter.aspx?chapter=355'),
  Montana: back('Mont. Code §35-6-201 and §35-6-202', 'https://archive.legmt.gov/bills/MCA/title_0350/chapter_0060/part_0020/section_0020/0350-0060-0020-0020.html', { years: 5 }),
  Nebraska: back('Neb. Rev. Stat. §21-19,139', hopb('nebraska-nonprofit-corporation-act-chapter-21-article-19'), { years: 5, late: true }),
  Nevada: own('NRS §82.546', hopb('nevada-nonprofit-corporations-chapter-82'), 'a revival relates back to the date the charter expired or was revoked, as if the right to do business had at all times remained in full force. The association also has to be registered with the Real Estate Division (NRS §82.193).'),
  'New Hampshire': own('RSA §292:30', hopb('new-hampshire-voluntary-corporations-and-associations-title-xxvii-chapter-292'), 'a corporation can apply at any time to revive its charter, and the revival has the same force as if the charter had never been forfeited.'),
  'New Jersey': valid('N.J.S.A. §15A:4-5', hopb('new-jersey-nonprofit-corporation-act-title-15a')),
  'New Mexico': back('NMSA §53-8-54', hopb('new-mexico-nonprofit-corporation-act-chapter-53-article-8'), { years: 2 }),
  'New York': own('N-PCL §1014', 'https://www.nysenate.gov/legislation/laws/NPC/1014', 'once the attorney general consents and that consent is filed with the Department of State, a dissolution by proclamation is annulled as if it had never been made.'),
  'North Carolina': back('N.C.G.S. §55A-14-22', 'https://www.ncleg.gov/EnactedLegislation/Statutes/HTML/ByChapter/Chapter_55A.html'),
  'North Dakota': own('N.D.C.C. §10-33-139', hopb('north-dakota-nonprofit-corporations-act-title-10-chapter-10-33'), 'the missing report can be filed within one year. The reinstatement does not change rights or liability for the time in between.', { years: 1, kind: 'gap' }),
  Ohio: own('Ohio R.C. §1702.59 and §1702.60', 'https://codes.ohio.gov/ohio-revised-code/chapter-1702', 'a reinstated corporation has its property, contracts and other rights as if its articles had not been canceled.', { years: 2 }),
  Oklahoma: valid('18 O.S. §1120', hopb('oklahoma-general-corporation-act-title-18-chapter-22')),
  Oregon: back('ORS §65.654', 'https://www.oregonlegislature.gov/bills_laws/ors/ors065.html', { years: 5 }),
  Pennsylvania: back('15 Pa.C.S. §383', 'https://law.justia.com/codes/pennsylvania/2022/title-15/chapter-3/section-383/'),
  'Rhode Island': own('R.I. Gen. Laws §7-6-58', 'https://webserver.rilegislature.gov/Statutes/TITLE7/7-6/7-6-1.htm', 'the state can withdraw the revocation and reinstate the corporation in good standing once it files the missing documents and pays $25 for each year since.', { years: 20 }),
  'South Carolina': back('S.C. Code §33-31-1422', 'https://www.scstatehouse.gov/code/t33c031', { years: 2 }),
  'South Dakota': own('SDCL §47-24-14', 'https://sdlegislature.gov/api/Statutes/47-24.html?all=true', 'a corporation whose existence was dissolved or revoked may petition for reinstatement.'),
  Tennessee: back('Tenn. Code §48-64-203', hopb('tennessee-nonprofit-corporation-act-title-48')),
  Texas: own('Tex. Bus. Orgs. Code §22.365', 'https://texas.public.law/laws/tex._bus._orgs._code_section_22.365', 'a nonprofit corporation that lost its registration for not filing its report gets it back by filing the report and paying the fee and any taxes due, and the state then sets the forfeiture aside.'),
  Utah: back('Utah Code §16-1a-604', 'https://le.utah.gov/xcode/Title16/Chapter1a/C16-1a-P6_2026050620261001.pdf'),
  Vermont: back('11B V.S.A. §14.22', 'https://legislature.vermont.gov/statutes/fullchapter/11B/014'),
  Virginia: back('Va. Code §13.1-916', 'https://law.lis.virginia.gov/vacode/title13.1/section13.1-916/', { years: 5 }),
  Washington: back('RCW §23.95.615', 'https://app.leg.wa.gov/RCW/default.aspx?cite=23.95.615', { years: 5 }),
  'West Virginia': back('W. Va. Code §31E-13-1322', 'https://code.wvlegislature.gov/pdf/31E/', { years: 2 }),
  Wisconsin: back('Wis. Stat. §181.1422', 'https://docs.legis.wisconsin.gov/document/statutes/181.1422'),
  Wyoming: back('Wyo. Stat. §17-19-1422', 'https://sos.wyo.gov/Forms/WyoBiz/NPCA.pdf', { years: 2 }),
  'Puerto Rico': valid('14 L.P.R.A. §3762', 'https://law.justia.com/codes/puerto-rico/2020/titulo-14/subtitulo-5/capitulo-231/3762/'),
  Guam: { url: 'https://col.guamcourts.gov/sites/default/files/18gc004.pdf' },
  'U.S. Virgin Islands': { url: 'https://law.justia.com/codes/virgin-islands/title-13/' },
  'Northern Mariana Islands': { url: 'https://registrar.cnmi.gov/storage/2025/10/NMIAC-Title-20-50.2-Non-Profit-Corporation-Regulations.pdf' },
  'American Samoa': { url: 'https://paclii.org/as/legis/consol_act/cap318' },
};
export const STANDING_STATES = Object.keys(STANDING);
/** @returns {Standing | null} */
const FTB_SAID = /\bFTB\b|franchise\s+tax/i;
const SOS_SAID = /secretary\s+of\s+state|statement\s+of\s+information/i;
export const ftbSaid = (/** @type {unknown} */ x) => FTB_SAID.test(String(x ?? ''));
/* 条文原句（california.public.law，2026-12-24 读）：§23305 "may be relieved therefrom upon making application therefor in writing to the Franchise Tax Board"、
 * "upon the filing of all tax returns required under this part, and the payment of the tax, ... penalties, interest"、"certificate of revivor"；
 * §23304.1(a) 停权期间订的合同 "voidable at the request of any party to the contract other than the taxpayer", subject to §23304.5（23304.5 没读，只照写“受其限制”）。 */
const CA_FTB = { cite: 'Rev. & Tax. Code §23305', url: 'https://california.public.law/codes/revenue_and_taxation_code_section_23305', kind: /** @type {const} */ ('suspended'), ftb: true, law: 'Under Rev. & Tax. Code §23305, a corporation suspended by the Franchise Tax Board can apply to it in writing to be relieved. All required tax returns must be filed and the taxes, penalties and interest due must be paid, and the board then issues a certificate of revivor.' };
const CA_VOIDABLE = 'Until then, under §23304.1(a), a contract it makes while suspended can be voided at the request of the other party, subject to §23304.5.';
const CA_SOS = { cite: 'Corp. Code §5008.6', url: hopb('california-nonprofit-mutual-benefit-corporation-law'), kind: /** @type {const} */ ('suspended'), law: 'Under Corp. Code §5008.6, a nonprofit corporation that does not file its statement of information can have its corporate powers suspended. It can still file the missing statement, and may then be relieved from the suspension unless the Franchise Tax Board holds it for taxes.' };
/** 第二个参数是“州里记录怎么写的”：只有加州用得上。 @returns {Standing & { ftb?: boolean } | null} */
export const standingRule = (/** @type {unknown} */ state, /** @type {unknown} */ status = '') => {
  if (state === 'California') {
    const [ftb, sos] = [ftbSaid(status), SOS_SAID.test(String(status ?? ''))];
    if (ftb && !sos) return CA_FTB;
    if (sos && !ftb) return CA_SOS;
  }
  return STANDING[String(state ?? '')] ?? null;
};

export const STANDING_SIDES = { owner: 'I am an owner: ask the board to fix it', board: 'I am on the board: get the directors to approve the fix' };

const line = (/** @type {unknown} */ x) => String(x ?? '').replace(/\s+/g, ' ').trim().replace(/[.,;\s]+$/, '');
const cap = (/** @type {string} */ s) => s.charAt(0).toUpperCase() + s.slice(1);
const nth = (/** @type {number} */ n) => (n === 1 ? 'one year' : `${n} years`);
/** 期限那一句：过了期限还有没有路，条文写了才说。 */
const windowLine = (/** @type {Standing | null} */ r) => (!r?.years ? '' : r.late ? `Within ${nth(r.years)} of the dissolution is the simple path; after that it takes more.` : `The law gives ${nth(r.years)} from the dissolution to do this.`);
const lawLines = (/** @type {Standing | null} */ r) => [r?.law, windowLine(r)].filter(Boolean).join(' ');

/** @typedef {{ side?: string, state?: string, status?: string, filer?: string, agent?: string, asker?: string, told?: boolean, hoaName?: string, name?: string, home?: string, role?: string, today?: string }} StandingFacts */

const record = (/** @type {StandingFacts} */ p) => {
  const who = line(p.hoaName) || 'our association';
  const status = line(p.status).replace(/^(?:it|the (?:hoa|association)|we|has been|was|is)\s+(?:(?:has been|have been|was|were|is|are)\s+)?/i, '');
  return `The state's business record shows that ${who} is not in good standing${status ? ` (${status})` : ''}.`;
};
const sign = (/** @type {StandingFacts} */ p) => { const s = [line(p.name), line(p.role), line(p.home)].filter(Boolean); return s.length ? ['', ...s] : []; };

function ownerLetter(/** @type {StandingFacts} */ p) {
  const r = standingRule(p.state, p.status);
  const due = human(addDays(p.today || fineToday(), 14));
  const fresh = r?.kind === 'new';
  return [
    `To the Board of Directors${line(p.hoaName) ? `, ${line(p.hoaName)}` : ''}`, '',
    `${record(p)} Any owner, bank, insurer or buyer can see this.`, '',
    ...(lawLines(r) ? [`${fresh ? 'This needs to be fixed.' : 'This can be fixed.'} ${lawLines(r)}${r?.ftb ? ` ${CA_VOIDABLE}` : ''}`, ''] : ['This can be fixed with the state office that keeps the record.', '']),
    `Please do three things by ${due}:`,
    fresh ? '1. File the new articles of incorporation, and tell owners how the association\'s accounts and contracts will move to the new corporation.' : r?.ftb ? '1. File the missing tax returns, pay what is due to the Franchise Tax Board and apply for a certificate of revivor, so that the association is back in good standing.' : '1. File what is missing, pay the fees and confirm the registered agent, so that the association is back in good standing.',
    r?.ftb ? '2. Send all owners the certificate of revivor.' : '2. Send all owners the state\'s confirmation.',
    r?.ftb ? '3. Tell owners when the suspension began, and who will file the tax returns every year from now on.' : '3. Tell owners when the record lapsed, and who will file the report every year from now on.', '',
    'I am not saying that past dues or decisions are void. But while the record stays this way, a contract, an insurance claim or a court filing in the association\'s name can be questioned, and all owners would carry that cost.', '',
    `If I have no date from you by ${due}, I will send the state's record to the other owners and ask that this be put on the agenda of the next owners' meeting.`, '',
    'Please reply to this email.', ...sign(p),
  ].join('\n');
}

function boardLetter(/** @type {StandingFacts} */ p) {
  const r = standingRule(p.state, p.status);
  const due = human(addDays(p.today || fineToday(), 7));
  const filer = line(p.filer) || 'The president, or another person the board names,';
  const again = line(p.filer) || 'The same person';
  return [
    'To the directors', '',
    `${record(p)} We should fix this now.`, '',
    ...(lawLines(r) ? [`${lawLines(r)}${r?.ftb ? ` ${CA_VOIDABLE}` : ''}`, ''] : []),
    r?.kind === 'new' ? 'Before we file, one short question for a lawyer: how do our accounts, contracts and property move to the new corporation?'
      : r?.kind === 'gap' ? 'We should also ask a lawyer about what we signed in between.'
        : r?.ftb ? 'This takes the missing tax returns, the money due to the Franchise Tax Board and an application for a certificate of revivor. It needs one person with the board\'s approval.'
        : 'This is mostly paperwork: the missing reports, the fees and a current registered agent. It needs one person with the board\'s approval.', '',
    'I ask the board to adopt this decision:', '',
    `1. ${filer} is authorized to ${r?.kind === 'new' ? 'file new articles of incorporation' : r?.ftb ? 'file every missing tax return and apply to the Franchise Tax Board for a certificate of revivor' : 'sign and file every missing report and the request to put the association back in good standing'}, and to pay the state's fees and penalties from the association's account.`,
    `2. ${line(p.agent) ? `${line(p.agent)} is the association's registered agent` : 'The same person confirms or names the registered agent'}.`,
    '3. The state\'s confirmation goes to every director, and all owners get a short notice.',
    `4. ${again} files the report every year from now on, and the filing date goes in the minutes.`, '',
    `Please answer by ${due}. If all of us can sign without a meeting, we can finish this in writing. If not, let us put it on the agenda of the next board meeting.`, '',
    'Until the record is fixed, let us not sign any new contract in the association\'s name that can wait.', ...sign(p),
  ].join('\n');
}

/** 答复提出这事的业主。只说已经提给董事会，不说已经办好。 */
export function standingReply(/** @type {StandingFacts} */ p) {
  if (p.side !== 'board' || !p.told) return null;
  const r = standingRule(p.state, p.status);
  return {
    title: 'Tell the owner who raised it',
    recipient: 'The owner\'s email',
    /* 只是告知，不催回音，也不抄送我们。 */
    watch: false,
    subject: 'The association\'s state record: we are fixing it',
    body: [
      line(p.asker) ? `Dear ${line(p.asker)},` : 'Hello,', '',
      'You were right to raise the association\'s record with the state. I have asked the board to approve the filing that fixes it.', '',
      ...(r?.law && !['new', 'gap'].includes(r.kind ?? '') ? [lawLines(r), ''] : []),
      'When the state confirms it, you and all other owners will get a copy.', '',
      'If you see anything else missing in the state\'s record, reply and name it, and we will include it.', ...sign(p),
      ...(line(p.hoaName) ? [`For the board of ${line(p.hoaName)}`] : []),
    ].join('\n'),
  };
}

export const standingLetter = (/** @type {StandingFacts} */ p) => (p.side === 'board' ? boardLetter(p) : ownerLetter(p));
export const standingSubject = (/** @type {unknown} */ side) => (side === 'board' ? 'Board decision: put the association back in good standing' : 'Please put the association back in good standing with the state');

/** 页面上和网站 AI 读到的那几句。 */
export function standingNote(/** @type {StandingFacts} */ p) {
  const r = standingRule(p.state, p.status);
  if (!r) return null;
  if (!r.law) return `We found no nonprofit reinstatement law for ${p.state}, so the letter cites none. Ask the office that keeps the business record what it needs.`;
  return [
    lawLines(r),
    r.ftb ? CA_VOIDABLE : r.kind === 'suspended' && p.state !== 'California' ? 'If the state tax agency also suspended it, that has to be cleared separately.' : '',
    r.kind === 'gap' || r.kind === 'new' ? 'Ask a lawyer about contracts signed in between.' : 'A lapsed record alone does not mean past dues are void.',
    r.years && !r.late && r.kind !== 'gap' ? 'If more time has passed, call the state office first and ask what is still possible.' : '',
  ].filter(Boolean).join(' ');
}
