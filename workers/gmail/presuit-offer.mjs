// 起诉协会（或协会起诉业主）之前，法律要求先发的那份书面要约，和收到它之后的回应（2026-12-23）。
// 起因：r/fuckHOA 1fdd1dm，佛州业主，后院工程被建筑审查委员会卡了几年。这类争议不先发法定要约就起诉，案子可能被驳回；
// 发了对方不理，对方以后就算赢也要不回律师费。所以它不是“再写一封信”，是有后果的一步。
// 原文读过（2026-12-23，本地法条库里的官网整章；加州那章读的是转载站）：
//   佛州 HOA §720.311(2)：地块和公共区域的使用或改动、其他契约执行、修改文件、董事会和业主大会、查记录，起诉前必须先送达调解要求，格式法定。
//     不适用：追会费、罚款或其他欠款；选举和罢免（走仲裁或法院）；执行以前的调解协议。紧急的可以先申请临时禁令。
//     (2)(b)：挂号信带回执，加一份平信，寄到协会登记的地址；对方从寄出那天起 20 天内书面回应（也是挂号加平信）；费用平分；
//     不回应、不同意任何一位调解员、不付钱、不出席，都算拒绝，视为僵局，可以起诉并要回调解花的钱；没参加完整调解的人以后要不回律师费。
//     发出后 90 天内没开成，也视为僵局，双方书面延期除外。(2)(d) 调解员必须有佛州最高法院的巡回法院民事调解资格。(1) 送达后诉讼时效暂停。
//   佛州公寓 §718.1255(4)(a)、(5)：先调解（照 720.311）或先向州里申请仲裁，二选一。只管 (1) 里定义的争议。
//   加州 §5930、§5935、§5940、§5950、§5960：Request for Resolution；对方 30 天内不接受视为拒绝；接受后 90 天内做完；起诉时交证明。
//   俄勒冈 ORS 94.630(4)（独栋）、100.405(11)（公寓）：提出用本县的调解项目；挂号信或当面；对方收到后 10 天内书面接受，否则可以起诉；收到后 30 天没做完也可以起诉。
//   威斯康星公寓 §703.245：notice of claim 要写四样；双方都可在 10 个工作日内要求当面谈，给出至少三个 5 到 30 天之间的时间；业主要求谈，协会必须谈。
//   印第安纳 §32-25.5-5（独栋，适用所有协会）、§32-25-8.5（公寓）：notice of claim 要写五样；对方 10 个工作日内可要求见面；僵局后 10 天内任一方可要求调解，谁要求谁付钱。
// 内华达要向州房产部门交表和钱（NRS 38.320），不是寄一封信，这里不做；夏威夷书面要求调解归 adr 那个功能。其他辖区见 law-sweeps.mjs。
// 佛州那份全文照抄法条，一个字不改；空格只填本人给的内容，没给的留横线手写。调解员必须由他自己挑：我们没核实过任何人的资格和收费，不替他填。
// 寄出以后跟到底：他把日期发给 contact@（主题带 [FG-PS-xxxxxx]），到期后问结果，没回应就给一份写好日期的记录（加州是起诉要附的证明）。
import { mailField } from './contest-lien.mjs';
import { parseDate } from './court-date.mjs';
import { human } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';
import { addBusinessDays } from './resale-docs.mjs';

export const PRESUIT_STATES = ['Florida', 'California', 'Oregon', 'Wisconsin', 'Indiana'];
const bare = (x) => String(x ?? '').replace(/\s+/g, ' ').trim().replace(/[.,;\s]+$/, '');
// 名字和地址照抄，只去掉多余空白：“Inc.” 的句点要留着。
const line = (x, n = 24) => String(x ?? '').replace(/\s+/g, ' ').trim().replace(/[,;\s]+$/, '') || '_'.repeat(n);
const prose = (x) => {
  const v = String(x ?? '').trim();
  return v && !/[.!?]["')]?$/.test(v) ? `${v}.` : v;
};
const BLANKS = ['_'.repeat(60), '_'.repeat(60), '_'.repeat(60)].join('\n');

/** 威斯康星这条只管公寓，州一选就当公寓。 */
export const isCondo = (p) => p.state === 'Wisconsin' || (p.state !== 'California' && p.condo === true);

/** 每个州一条：文书叫什么、依据、对方多久内回应、从哪天算。clock 是要他告诉我们的那一天。 */
export function presuitRule(state, condo = false) {
  return {
    Florida: { paper: 'Statutory Offer to Participate in Presuit Mediation', cite: condo ? 'Fla. Stat. §718.1255(5) and §720.311(2)' : 'Fla. Stat. §720.311(2)', span: '20 days', days: 20, clock: 'the day it was mailed', lead: 7 },
    California: { paper: 'Request for Resolution', cite: 'Civil Code §5935', span: '30 days', days: 30, clock: 'the day it was received', lead: 7 },
    Oregon: { paper: 'Offer to use a dispute resolution program', cite: condo ? 'ORS 100.405(11)' : 'ORS 94.630(4)', span: '10 days', days: 10, clock: 'the day it was received', lead: 3 },
    Wisconsin: { paper: 'Notice of Claim', cite: 'Wis. Stat. §703.245', span: '10 business days', business: 10, clock: 'the day it was received', lead: 4 },
    Indiana: { paper: 'Notice of Claim', cite: condo ? 'Ind. Code §32-25-8.5-11' : 'Ind. Code §32-25.5-5-10', span: '10 business days', business: 10, clock: 'the date printed on the notice', lead: 4 },
  }[state] ?? null;
}

/** 对方最后能回应的那一天。威斯康星业主寄出时自己就要求了见面，那就等见面的 30 天。 */
export function answerDue(state, condo, from, asked = false) {
  const r = presuitRule(state, condo);
  if (!r) return null;
  if (state === 'Wisconsin' && asked) return addDays(from, 30);
  return r.days ? addDays(from, r.days) : addBusinessDays(from, r.business);
}

// ---------------- 佛州：争议属于哪一类，依据写哪条 ----------------
// 法条要求每个争议写明“支持违规的依据”。选哪条法是我们的事，不问他；他只说是哪类事。

export const FL_TOPICS = {
  parcel: 'Building, changing or using the lot, or changes to common areas',
  covenant: 'Another rule in the governing documents',
  amendment: 'A change to the governing documents',
  board: 'Board or committee meetings',
  members: 'Owner meetings, but not elections',
  records: 'Seeing the association\'s records',
};
const FL_BASIS = {
  parcel: 'Section 720.3035(1), Florida Statutes: an association may review or enforce the location, size, type or appearance of an improvement only to the extent the declaration, or published standards the declaration authorizes, say so or reasonably imply it, and it must apply those standards reasonably and equitably to all parcel owners. Section 720.305(1): each member and each association must comply with chapter 720, the governing documents and the rules.',
  covenant: 'Section 720.305(1), Florida Statutes: each member and each association must comply with chapter 720, the governing documents and the rules of the association.',
  amendment: 'Section 720.306(1), Florida Statutes, on amending the governing documents, and section 720.305(1), under which each association must comply with chapter 720 and the governing documents.',
  board: 'Section 720.303(2), Florida Statutes, on board and committee meetings.',
  members: 'Section 720.306, Florida Statutes, on meetings of members.',
  records: 'Section 720.303(5), Florida Statutes, on inspection and copying of records.',
};
export const FL_CONDO_TOPICS = {
  unit: 'What the board makes an owner do, or not do, with their unit',
  common: 'A change or addition to a common area',
  board: 'Board meetings: notice or how they are run',
  members: 'Owner meetings: notice or how they are run',
  records: 'Seeing the association\'s records',
};
const FL_CONDO_BASIS = {
  unit: 'Section 718.1255(1), Florida Statutes: the authority of the board to require an owner to take, or not take, action involving the unit. Section 718.303(1): each unit owner and each association must comply with chapter 718, the declaration and the bylaws.',
  common: 'Section 718.1255(1), Florida Statutes: the authority of the board to alter or add to a common area. Section 718.303(1): each unit owner and each association must comply with chapter 718, the declaration and the bylaws.',
  board: 'Section 718.112(2)(c), Florida Statutes, on board meetings.',
  members: 'Section 718.112(2)(d), Florida Statutes, on unit owner meetings.',
  records: 'Section 718.111(12), Florida Statutes, on official records.',
};

/** §720.3035 是限制协会的，协会自己发要约时引它没有意义，改引大家都要守文件的那条。 */
const hoaBasis = (p) => FL_BASIS[p.party === 'association' && p.topic === 'parcel' ? 'covenant' : p.topic];

/** 他说的文件条款在前，法条在后；都没有就留横线。 */
function authorityOf(p) {
  const own = prose(p.authority);
  const law = p.state !== 'Florida' ? '' : (isCondo(p) ? FL_CONDO_BASIS[p.condoTopic] : hoaBasis(p)) ?? '';
  return [own, law].filter(Boolean).join(' ') || BLANKS;
}

// ---------------- 俄勒冈：各县的调解项目 ----------------
// 俄勒冈法院 2025-10-14 的社区调解中心名单（courts.oregon.gov，CDRC_ContactListForOJDPage.pdf）。名单上没有地址，接受函里要写，留横线让他打电话时问。
const OR_LIST = [
  [['Benton', 'Linn'], 'Neighbor to Neighbor', '541-223-4189'],
  [['Marion'], 'Neighbor to Neighbor', '503-585-0651'],
  [['Yamhill'], 'Neighbor to Neighbor', '503-505-0651, extension 201'],
  [['Clackamas'], 'Clackamas County Resolution Services', '503-655-8700'],
  [['Crook', 'Deschutes', 'Jefferson'], 'Community Solutions of Central Oregon', '541-383-0187'],
  [['Gilliam', 'Hood River', 'Sherman', 'Wasco', 'Wheeler'], 'Six Rivers Dispute Resolution Center', '541-386-1283'],
  [['Jackson', 'Josephine'], 'Resolve', '541-770-2468, extension 301'],
  [['Lane', 'Coos', 'Douglas'], 'Center for Dialogue and Resolution', '541-344-5366'],
  [['Lincoln'], 'Lincoln Community Dispute Resolution', '541-574-9846'],
  [['Multnomah'], 'Resolutions Northwest', '503-595-4890'],
  [['Polk'], 'the Polk County community mediation program', '503-623-3111'],
  [['Tillamook'], 'the Tillamook County community mediation program', '503-468-7103'],
  [['Union'], 'Eastern Oregon Mediation Center', '541-786-0270'],
  [['Washington'], 'the Beaverton dispute resolution center', '503-526-2523'],
];
const OR_COUNTIES = ['Baker', 'Clatsop', 'Columbia', 'Curry', 'Grant', 'Harney', 'Klamath', 'Lake', 'Malheur', 'Morrow', 'Umatilla', 'Wallowa', ...OR_LIST.flatMap(([c]) => c)];
/** 名单上没有单列的县，由 Resolution Oregon 转介。县名认不出就返回 null，不乱填。 */
export function oregonProgram(county) {
  const name = bare(county).replace(/\s+county.*$/i, '').toLowerCase();
  const known = OR_COUNTIES.find((c) => c.toLowerCase() === name);
  if (!known) return null;
  const [, program, phone] = OR_LIST.find(([c]) => c.includes(known)) ?? [[], 'Resolution Oregon', '541-346-1623'];
  return { program, phone };
}

// ---------------- 文书 ----------------

/** 我方和对方：业主写给协会，或者反过来。 */
function sides(p) {
  const owner = { name: line(p.name, 0), address: line(p.home, 0) };
  const hoa = { name: line(p.hoaName, 0), address: line(p.hoaAddress, 0) };
  return p.party === 'association' ? { me: hoa, them: owner, board: true } : { me: owner, them: hoa, board: false };
}

const MAIL_LINE = {
  Florida: 'By certified mail, return receipt requested, and by first-class mail',
  Oregon: 'By certified mail, return receipt requested',
};
function heading(p, title) {
  const { me, them } = sides(p);
  return [
    MAIL_LINE[p.state] ?? 'By certified mail, return receipt requested', '',
    'Date: ____________________', '',
    `From: ${line(me.name, 36)}`, line(me.address, 36), '',
    `To: ${line(them.name, 36)}`, line(them.address, 36), '',
    title, '',
  ];
}
function signature(p) {
  const { me, board } = sides(p);
  return [
    'Signed: ________________________________',
    ...(board ? [`Name and title: ${line(p.signer, 32)}`, `For: ${line(me.name, 32)}`] : [`Printed name: ${line(me.name, 32)}`]),
    ...(bare(p.phone) ? [`Telephone: ${bare(p.phone)}`] : []),
  ];
}
const listed = (x) => String(x ?? '').split(/\n+/).map((l) => l.replace(/^\s*(?:\d{1,2}[.)]|[-*•])\s*/, '').trim()).filter(Boolean);

/** 法条要求列五位。给了几位填几位，剩下的留横线，不替他编。 */
function mediatorLines(p) {
  const given = listed(p.mediators).slice(0, 5);
  return Array.from({ length: 5 }, (_, i) => `${i + 1}. ${given[i] ?? `Name: ____________________  Telephone: ______________  Hourly rate: $________\n   Address: ${'_'.repeat(44)}`}`);
}

// 正文照抄 §720.311(2)(a) 的格式。公寓走 §718.1255(5)，那条说照 720.311 办，所以只在引用处把两条并列。
function floridaOffer(p) {
  const { me, them } = sides(p);
  const cited = isCondo(p) ? 'sections 718.1255(5) and 720.311' : 'section 720.311';
  return [
    ...heading(p, 'STATUTORY OFFER TO PARTICIPATE IN PRESUIT MEDIATION'),
    `The alleged aggrieved party, ${line(me.name, 32)}, hereby demands that ${line(them.name, 32)}, as the responding party, engage in mandatory presuit mediation in connection with the following disputes, which by statute are of a type that are subject to presuit mediation:`, '',
    `The dispute: ${prose(p.dispute) || `\n${BLANKS}`}`, '',
    `Authority: ${authorityOf(p)}`, '',
    ...(bare(p.want) ? [`To resolve it, the aggrieved party asks for this: ${prose(p.want)}`, ''] : []),
    `Pursuant to ${cited}, Florida Statutes, this demand to resolve the dispute through presuit mediation is required before a lawsuit can be filed concerning the dispute. Pursuant to the statute, the parties are required to engage in presuit mediation with a neutral third-party mediator in order to attempt to resolve this dispute without court action, and the aggrieved party demands that you likewise agree to this process. If you fail to participate in the mediation process, suit may be brought against you without further warning.`, '',
    'The process of mediation involves a supervised negotiation process in which a trained, neutral third-party mediator meets with both parties and assists them in exploring possible opportunities for resolving part or all of the dispute. By agreeing to participate in presuit mediation, you are not bound in any way to change your position. Furthermore, the mediator has no authority to make any decisions in this matter or to determine who is right or wrong and merely acts as a facilitator to ensure that each party understands the position of the other party and that all options for reasonable settlement are fully explored.', '',
    'If an agreement is reached, it shall be reduced to writing and becomes a binding and enforceable commitment of the parties. A resolution of one or more disputes in this fashion avoids the need to litigate these issues in court. The failure to reach an agreement, or the failure of a party to participate in the process, results in the mediator declaring an impasse in the mediation, after which the aggrieved party may proceed to court on all outstanding, unsettled disputes. If you have failed or refused to participate in the entire mediation process, you will not be entitled to recover attorney\'s fees, even if you prevail.', '',
    'The aggrieved party has selected and hereby lists five certified mediators who we believe to be neutral and qualified to mediate the dispute. You have the right to select any one of these mediators. The fact that one party may be familiar with one or more of the listed mediators does not mean that the mediator cannot act as a neutral and impartial facilitator. Any mediator who cannot act in this capacity is required ethically to decline to accept engagement. The mediators that we suggest, and their current hourly rates, are as follows:', '',
    ...mediatorLines(p), '',
    'You may contact the offices of these mediators to confirm that the listed mediators will be neutral and will not show any favoritism toward either party. The Florida Supreme Court can provide you a list of certified mediators.', '',
    'Unless otherwise agreed by the parties, section 720.311(2)(b), Florida Statutes, requires that the parties share the costs of presuit mediation equally, including the fee charged by the mediator. An average mediation may require three to four hours of the mediator\'s time, including some preparation time, and the parties would need to share equally the mediator\'s fees as well as their own attorney\'s fees if they choose to employ an attorney in connection with the mediation. However, use of an attorney is not required and is at the option of each party. The mediators may require the advance payment of some or all of the anticipated fees. The aggrieved party hereby agrees to pay or prepay one-half of the mediator\'s estimated fees and to forward this amount or such other reasonable advance deposits as the mediator requires for this purpose. Any funds deposited will be returned to you if these are in excess of your share of the fees incurred.', '',
    'To begin your participation in presuit mediation to try to resolve the dispute and avoid further legal action, please sign below and clearly indicate which mediator is acceptable to you. We will then ask the mediator to schedule a mutually convenient time and place for the mediation conference to be held. The mediation conference must be held within ninety (90) days of this date, unless extended by mutual written agreement. In the event that you fail to respond within 20 days from the date of this letter, or if you fail to agree to at least one of the mediators that we have suggested or to pay or prepay to the mediator one-half of the costs involved, the aggrieved party will be authorized to proceed with the filing of a lawsuit against you without further notice and may seek an award of attorney\'s fees or costs incurred in attempting to obtain mediation.', '',
    'Therefore, please give this matter your immediate attention. By law, your response must be mailed by certified mail, return receipt requested, and by first-class mail to the address shown on this demand.', '',
    ...signature(p), '',
    ...floridaAgreement(),
  ];
}

/** 法条格式的后半页：对方签的那张。寄要约时留空给对方，回应时由我们填好调解员。 */
function floridaAgreement(chosen = '') {
  return [
    'RESPONDING PARTY: YOUR SIGNATURE INDICATES YOUR AGREEMENT TO THAT CHOICE.', '',
    'AGREEMENT TO MEDIATE', '',
    'The undersigned hereby agrees to participate in presuit mediation and agrees to attend a mediation conducted by the following mediator or mediators who are listed above as someone who would be acceptable to mediate this dispute:', '',
    ...(listed(chosen).length ? listed(chosen) : ['_'.repeat(60), '_'.repeat(60)]), '',
    'I/we further agree to pay or prepay one-half of the mediator\'s fees and to forward such advance deposits as the mediator may require for this purpose.', '',
    '________________________________',
    'Signature of responding party #1',
    '________________________________',
    'Telephone contact information', '',
    '________________________________',
    'Signature and telephone contact information of responding party #2 (if applicable) (if property is owned by more than one person, all owners must sign)',
  ];
}

const what = (p) => prose(p.dispute) || `\n${BLANKS}`;

function californiaRequest(p) {
  const { board } = sides(p);
  return [
    ...heading(p, 'REQUEST FOR RESOLUTION'),
    'This is a Request for Resolution under California Civil Code §5935.', '',
    `The dispute: ${what(p)}`, '',
    ...(bare(p.authority) ? [`The governing documents or law involved: ${prose(p.authority)}`, ''] : []),
    ...(bare(p.want) ? [`What would resolve it: ${prose(p.want)}`, ''] : []),
    `${board ? 'The association requests' : 'I request'} alternative dispute resolution of this dispute, such as mediation with a neutral mediator both sides agree on.`, '',
    'NOTICE: You are required to respond within 30 days of receipt of this request. If you do not, the request will be deemed rejected.', '',
    'Please reply in writing, say whether you accept, and name any mediator you suggest. If you accept, the parties complete the process within 90 days after your acceptance is received, unless both sign a written extension.', '',
    'If this goes to court, a party that starts the case must file a certificate about this step (Civil Code §5950), and the court may consider whether a refusal to take part was reasonable when it sets attorney\'s fees (Civil Code §5960).', '',
    ...(board ? ['Enclosed: a copy of Civil Code sections 5925 through 5965, as Civil Code §5935 requires when the request is served on a member.', ''] : []),
    ...signature(p),
  ];
}

function oregonOffer(p) {
  const { board } = sides(p);
  const prog = oregonProgram(p.county);
  const cite = presuitRule('Oregon', isCondo(p)).cite;
  return [
    ...heading(p, 'OFFER TO USE A DISPUTE RESOLUTION PROGRAM'),
    `Under ${cite}, before starting a lawsuit or an administrative proceeding, ${board ? 'the association offers' : 'I offer'} to use a dispute resolution program available in ${line(bare(p.county).replace(/\s+county$/i, ''), 16)} County that meets the standards adopted under ORS 36.175.`, '',
    `The dispute: ${what(p)}`, '',
    ...(bare(p.authority) ? [`The governing documents or law involved: ${prose(p.authority)}`, ''] : []),
    ...(bare(p.want) ? [`What would resolve it: ${prose(p.want)}`, ''] : []),
    `Suggested program: ${prog ? `${prog.program}, telephone ${prog.phone}` : '_'.repeat(44)}. ${board ? 'The association' : 'I'} will also consider another qualified program in the county.`, '',
    'To accept, send a written notice within 10 days after you receive this offer. It must be hand-delivered or sent by certified mail, return receipt requested, to the address above, and it must contain the name, address and telephone number of the body that runs the program.', '',
    'If you do not accept in that time, or the process is not completed within 30 days after you receive this offer, the law allows a lawsuit or administrative proceeding to begin.', '',
    ...signature(p),
  ];
}

function claimBody(p) {
  const { them } = sides(p);
  return [
    `1. What happened, with the dates, times, places, the people involved and the part ${them.name || 'you'} had in it: ${what(p)}`, '',
    `2. The basis of the claim: ${authorityOf(p)}`, '',
    `3. What would resolve it: ${prose(p.want) || `\n${BLANKS}`}`, '',
  ];
}

/** 威斯康星：要求当面谈必须给至少三个时间。 */
function wisconsinDates(p) {
  const given = listed(p.dates);
  return Array.from({ length: Math.max(3, given.length) }, (_, i) => `   ${i + 1}) ${given[i] ?? 'Date: ________________  Time: ____________'}`);
}
export const wisconsinAsks = (p) => p.state === 'Wisconsin' && p.role !== 'reply' && listed(p.dates).length > 0;

function claimNotice(p) {
  const { me, board } = sides(p);
  const wi = p.state === 'Wisconsin';
  const condo = isCondo(p);
  const cite = wi ? 'Wis. Stat. §703.245(3)' : presuitRule('Indiana', condo).cite;
  return [
    ...heading(p, 'NOTICE OF CLAIM'),
    `This is a notice of claim under ${cite}. The law requires it before a lawsuit about this dispute.`, '',
    ...claimBody(p),
    ...(wi
      ? [`4. You may request a direct negotiation conference under Wis. Stat. §703.245(4). The request must be in writing, must be delivered no later than 10 business days after you receive this notice, and must propose at least three dates and times that are at least 5 days and no more than 30 days after you deliver it. Deliver the request to ${line(p.signer && board ? p.signer : me.name, 28)}, ${line(me.address, 32)}.`, '',
        ...(wisconsinAsks(p) ? [`${board ? 'The association' : 'I'} also request${board ? 's' : ''} a direct negotiation conference now, and propose${board ? 's' : ''}:`, ...wisconsinDates(p), ...(board ? [] : ['When a unit owner makes this request, the association must take part (Wis. Stat. §703.245(5)(a)).']), ''] : [])]
      : [`4. You have the right to meet with ${board ? 'the association' : 'me'} if you make a written request for a meeting no later than 10 business days after the date of this notice.`, '',
        `5. To request a meeting${condo ? '' : ', or to give notice that the violation this claim is based on has been cured'}, contact ${line(p.signer && board ? p.signer : me.name, 28)}, ${line(me.address, 32)}.`, '']),
    ...signature(p),
  ];
}

// ---------- 收到了对方的要约：回应 ----------

function reply(p) {
  const { board } = sides(p);
  const rule = presuitRule(p.state, isCondo(p));
  const dated = bare(p.demandDate) ? ` dated ${human(parseDate(p.demandDate) ?? '') || bare(p.demandDate)}` : '';
  const I = board ? 'The association' : 'I';
  const s = board ? 's' : '';
  const position = bare(p.dispute) ? [`${board ? "The association's" : 'My'} side of it: ${prose(p.dispute)}`, ''] : [];
  if (p.state === 'Florida') return [
    ...heading(p, 'RESPONSE TO STATUTORY OFFER TO PARTICIPATE IN PRESUIT MEDIATION'),
    `${I} received your Statutory Offer to Participate in Presuit Mediation${dated} and agree${s} to take part. This is the written response required by section 720.311(2)(b), Florida Statutes, within 20 days from the date you mailed the offer.`, '',
    'Agreeing to mediate does not admit anything in the offer or change any position.', '',
    ...position,
    ...floridaAgreement(p.accept),
  ];
  if (p.state === 'California') return [
    ...heading(p, 'ACCEPTANCE OF REQUEST FOR RESOLUTION'),
    `${I} accept${s} your Request for Resolution${dated} under California Civil Code §5935 and agree${s} to alternative dispute resolution. This does not admit anything in the request.`, '',
    ...position,
    ...(bare(p.accept) ? [`Mediator: ${listed(p.accept).join('; ')}.`, ''] : []),
    'Please send two or three dates that work for you. The parties have 90 days after you receive this acceptance to complete the process, unless both sign a written extension (Civil Code §5940).', '',
    ...signature(p),
  ];
  if (p.state === 'Oregon') {
    const prog = oregonProgram(p.county);
    return [
      ...heading(p, 'ACCEPTANCE OF OFFER TO USE A DISPUTE RESOLUTION PROGRAM'),
      `${I} accept${s} your offer${dated} to use a dispute resolution program under ${rule.cite}. This does not admit anything in the offer.`, '',
      ...position,
      'The body that runs the program:',
      `Name: ${prog?.program ?? '_'.repeat(36)}`,
      `Address: ${'_'.repeat(36)}`,
      `Telephone: ${prog?.phone ?? '_'.repeat(24)}`, '',
      ...signature(p),
    ];
  }
  if (p.state === 'Wisconsin') return [
    ...heading(p, 'REQUEST FOR DIRECT NEGOTIATION CONFERENCE'),
    `${I} received your notice of claim${dated} and request${s} a direct negotiation conference under Wis. Stat. §703.245(4). This does not admit anything in the notice.`, '',
    ...position,
    'Proposed dates and times:', ...wisconsinDates(p), '',
    'The conference must be held within 30 days after this request is delivered. It can be by telephone or video if everyone can hear each other at the same time.', '',
    ...signature(p),
  ];
  return [
    ...heading(p, 'REQUEST FOR MEETING ON NOTICE OF CLAIM'),
    `${I} received your notice of claim${dated} and request${s} a meeting under ${rule.cite}. This request is made within 10 business days after the date of the notice. It does not admit anything in the notice.`, '',
    ...position,
    'Please send two or three times and a place. If the claim is about the property, both sides may inspect it at the meeting.', '',
    ...signature(p),
  ];
}

export function presuitLetter(p) {
  if (!PRESUIT_STATES.includes(p.state)) return '';
  const lines = p.role === 'reply' ? reply(p)
    : p.state === 'Florida' ? floridaOffer(p)
      : p.state === 'California' ? californiaRequest(p)
        : p.state === 'Oregon' ? oregonOffer(p)
          : claimNotice(p);
  return lines.join('\n').trim();
}

/** 纸上还空着的几项。 */
export function presuitBlanks(p) {
  const { me, them, board } = sides(p);
  const send = p.role !== 'reply';
  const florida = p.state === 'Florida';
  const claim = p.state === 'Wisconsin' || p.state === 'Indiana';
  const basis = florida ? bare(p.authority) || (isCondo(p) ? FL_CONDO_BASIS[p.condoTopic] : hoaBasis(p)) : bare(p.authority);
  const mediators = listed(p.mediators).length;
  return [
    [me.name, board ? "the association's name" : 'your name'],
    [me.address, board ? "the association's address" : 'your address'],
    [them.name, board ? "the owner's name" : "the association's name"],
    [them.address, board ? "the owner's address in the association's records" : "the association's address"],
    ...(send ? [[p.dispute, 'what the dispute is about']] : []),
    ...(send && (florida || claim) ? [[basis, 'the section of your documents or the law it goes against']] : []),
    ...(send && claim ? [[p.want, 'what would resolve it']] : []),
    ...(send && florida ? [[mediators >= 5, mediators ? `${5 - mediators} more certified mediator${mediators === 4 ? '' : 's'}` : 'five certified mediators']] : []),
    ...(!send && florida ? [[p.accept, 'the mediator you accept from their list']] : []),
    ...(p.state === 'Oregon' ? [[oregonProgram(p.county), 'the Oregon county'], ...(send ? [] : [['', "the program's address (call and ask)"]])] : []),
    ...(!send && p.state === 'Wisconsin' ? [[listed(p.dates).length >= 3, 'three dates and times']] : []),
  ].filter(([v]) => !(typeof v === 'string' ? bare(v) : v)).map(([, label]) => label);
}

// ---------------- 邮件跟进 [FG-PS-…] ----------------

const TAG = /\[FG-PS-([a-z0-9]{6,12})\]/i;
export const presuitReference = (subject) => String(subject || '').match(TAG)?.[1]?.toLowerCase() || null;
const mail = (ref, subject, lines) => ({ subject: `${subject} [FG-PS-${ref}]`, body: [...lines, '', 'FretGone'].join('\n') });
const STOP = 'Reply DONE at any time and we stop.';

/** 页面拼好的第一封。争议内容不放进去：我们只管日期。 */
export function presuitStartMail(ref, p, dateText) {
  const { me, them, board } = sides(p);
  const row = (k, v) => (bare(v) ? [`${k}: ${bare(v)}`] : []);
  return {
    subject: `Presuit deadline [FG-PS-${ref}]`,
    body: [
      `DATE ${dateText}`,
      `State: ${p.state}`,
      `Home type: ${isCondo(p) ? 'condominium' : 'house'}`,
      `We: ${p.role === 'reply' ? 'received it' : 'sent it'}`,
      `Side: ${board ? 'association' : 'owner'}`,
      ...(wisconsinAsks(p) ? ['Conference: requested'] : []),
      ...row('Us', me.name),
      ...row('Them', them.name),
    ].join('\n'),
  };
}

export function parsePresuitStart(body) {
  const field = (label) => mailField(body, label);
  const state = PRESUIT_STATES.find((s) => s.toLowerCase() === field('State').toLowerCase());
  return state ? {
    state,
    condo: /^condo/i.test(field('Home type')),
    role: /^received/i.test(field('We')) ? 'reply' : 'send',
    facts: { us: field('Us'), them: field('Them'), board: /^association/i.test(field('Side')), asked: /^requested/i.test(field('Conference')) },
  } : null;
}

const COMMANDS = [
  ['date', /^date\b/i],
  ['noreply', /^no (reply|answer|response)\b/i],
  ['notheld', /^not held\b/i],
  ['nodeal', /^no (deal|agreement|settlement)\b/i],
  ['agreed', /^(agreed|accepted)\b/i],
  ['refused', /^(refused|rejected|declined)\b/i],
  ['settled', /^(settled|resolved)\b/i],
  ['done', /^(done|stop)\b/i],
];
/** 只看他自己写的第一行。 */
export function presuitCommand(body) {
  const l = String(body || '').replace(/\r\n?/g, '\n').split('\n').map((x) => x.trim()).find((x) => x && !x.startsWith('>')) || '';
  const kind = COMMANDS.find(([, re]) => re.test(l))?.[0] ?? 'other';
  return { kind, date: kind === 'date' ? parseDate(l) : null };
}

/** 同意之后，最晚哪天做完。印第安纳法条没有给天数，30 天只是我们回头问一声的日子。 */
export function meetBy({ state, date }, today) {
  if (state === 'Florida') return addDays(date, 90);
  if (state === 'Oregon') return addDays(date, 30);
  return addDays(today, state === 'California' ? 90 : 30);
}

/** 回信也走邮寄，期限最后一天寄出的要几天才到。 */
const LAG = 6;
export function presuitNext({ state, condo, role, stage, due }, after, today) {
  const later = (d) => (d > today ? d : addDays(today, 1));
  if (stage === 'agreed') {
    if (after === 'outcome') return null;
    const soon = addDays(due, -(state === 'Florida' || state === 'California' ? 21 : 7));
    return !after && soon > today ? { step: 'soon', on: soon } : { step: 'outcome', on: later(addDays(due, 1)) };
  }
  if (after) return null;
  if (role === 'reply') {
    const near = addDays(due, -presuitRule(state, condo).lead);
    return due > today ? { step: 'near', on: later(near) } : null;
  }
  return { step: 'answer', on: later(addDays(due, LAG)) };
}

const them = (c) => bare(c.facts?.them) || (c.facts?.board ? 'the owner' : 'the association');
const They = (c) => them(c).replace(/^the /, 'The ');
const PAPERS = 'If court papers arrive, take them to a lawyer or legal aid that day. The summons gives your deadline to answer, and none of these letters stops it.';

export function presuitAck(c) {
  const wrong = 'If the date is wrong, reply DATE and the right one, such as DATE January 20, 2027.';
  if (c.role === 'reply') return mail(c.reference, `Your answer is due by ${human(c.due)}`, [
    `Counting from ${human(c.date)}, your answer is due by ${human(c.due)}.`,
    c.state === 'Florida' ? 'It has to be mailed both ways, certified with a return receipt and first-class, by that day. Someone who does not take part cannot recover attorney\'s fees later, even if they win.' : 'Send it a few days early and keep the receipt.', '',
    'We remind you before that day. When you have sent it, reply AGREED and we watch the next date for you.', '',
    wrong, STOP,
  ]);
  return mail(c.reference, `${They(c)} has until ${human(c.due)}`, [
    c.state === 'Wisconsin' && c.facts?.asked
      ? `You asked for a conference, so it has to be held by ${human(c.due)}, 30 days after ${human(c.date)}.`
      : `Counting from ${human(c.date)}, the last day for ${them(c)} to answer is ${human(c.due)}.`, '',
    'We write to you after that day and ask what happened. If they answer sooner, reply with one line:', '',
    'AGREED, if they will take part.',
    'REFUSED, if they said no.', '',
    ...(c.state === 'Wisconsin' && !c.facts?.asked && !c.facts?.board ? ['You can also ask for the conference yourself, in writing, within 10 business days after you delivered the notice, with three dates that are 5 to 30 days away. If you ask, the association has to take part.', ''] : []),
    ...(c.state === 'Florida' ? ['Keep the certified mail receipt and the green card. They prove the date.', ''] : []),
    wrong, STOP,
  ]);
}

export function presuitStepMail(c, step) {
  if (step === 'near') return mail(c.reference, `Send your answer by ${human(c.due)}`, [
    `Your answer to ${them(c)} is due by ${human(c.due)}.`,
    ...(c.state === 'Florida' ? ['Mail it two ways: certified with a return receipt, and first-class. Not answering counts as refusing: they can sue, ask you for what the attempt cost them, and you lose the right to recover attorney\'s fees.'] : ['Not answering lets them go to court.']), '',
    'Reply AGREED when it is sent.', PAPERS,
  ]);
  if (step === 'answer') return mail(c.reference, `Did ${them(c)} answer?`, [
    `The time to answer ended on ${human(c.due)}. Check your mail and the tracking, then reply with one line:`, '',
    'NO REPLY, if nothing came. We send you a dated record of it for the court.',
    'AGREED, if they will take part.',
    'REFUSED, if they said no.',
    'SETTLED, if it is over.',
  ]);
  if (step === 'soon') return mail(c.reference, c.state === 'Indiana' ? 'Have you met yet?' : `It has to happen by ${human(c.due)}`, [
    c.state === 'Indiana' ? 'The law sets no last day for the meeting, so agree on one in writing now.' : `The last day is ${human(c.due)}.${c.state === 'Florida' || c.state === 'California' ? ' If you need longer, both sides have to agree in writing before then.' : ''}`,
    'If no date is set, propose three today and keep a copy.', '',
    'Bring the documents, the photos and one page that says what would settle it for you.', '',
    'Afterwards reply SETTLED, NO DEAL, or NOT HELD.',
  ]);
  return mail(c.reference, 'How did it end?', [
    'Reply with one line:', '',
    'SETTLED, if you agreed.',
    'NO DEAL, if you met and did not agree. We send you the record for the next step.',
    'NOT HELD, if it never took place.',
  ]);
}

const OUTCOME = {
  noreply: (c) => `No answer was received from ${them(c)} by ${human(c.due)}.`,
  refused: (c) => `${They(c)} declined to take part.`,
  nodeal: () => 'The parties met and did not reach an agreement.',
  notheld: () => 'The meeting or mediation was not held.',
};

/** 留给律师和法院看的一页：只有日期和结果，真假由他签字负责。加州用 §5950 的证明。 */
export function presuitRecord(c, why) {
  const us = line(c.facts?.us, 32);
  const rule = presuitRule(c.state, c.condo);
  if (c.state === 'California' && why !== 'notheld') return [
    'CERTIFICATE UNDER CIVIL CODE §5950', '',
    `I, ${c.facts?.board ? '_'.repeat(32) : us}, certify${c.facts?.board ? ` for ${us}` : ''} that this condition is satisfied:`, '',
    why === 'nodeal'
      ? 'Alternative dispute resolution has been completed in compliance with Civil Code §§5925 through 5965.'
      : 'One of the other parties to the dispute did not accept the terms offered for alternative dispute resolution.', '',
    `The Request for Resolution was received by ${them(c)} on ${human(c.date)}. ${OUTCOME[why](c)}`, '',
    'Signed: ________________________________', 'Date: ____________________',
  ].join('\n');
  return [
    'RECORD OF THE STEP REQUIRED BEFORE A LAWSUIT', '',
    `Paper: ${rule.paper} (${rule.cite})`,
    `From: ${us}`,
    `To: ${line(c.facts?.them, 32)}`,
    `${{ 'the day it was mailed': 'Mailed', 'the day it was received': 'Received' }[rule.clock] ?? 'Dated'}: ${human(c.date)}`,
    `Outcome: ${OUTCOME[why](c)}`, '',
    'Attached: a copy of the paper, the certified mail receipt and the return receipt, and any answer.', '',
    'Signed: ________________________________', 'Date: ____________________',
  ].join('\n');
}

function nextFor(c, why, today) {
  if (c.state === 'Florida') return [
    why === 'nodeal'
      ? 'The dispute can now go to court, or to arbitration if everyone agrees. Whoever wins may also ask for the costs and attorney\'s fees of the mediation.'
      : why === 'notheld'
        ? `The law treats it as an impasse if the mediation was not held within 90 days after the offer (${human(addDays(c.date, 90))}), unless both sides extended the time.`
        : 'The law treats this as an impasse. You can go to court and ask for the costs and fees of trying to mediate. Someone who refused to take part cannot recover attorney\'s fees in that case, even if they win.',
  ];
  if (c.state === 'California') return [
    why === 'notheld'
      ? 'Ask in writing for a signed extension and three new dates. The court certificate has to say that the process was completed or that the other side did not accept, so ask a lawyer how to word it if they accepted and then did not show up.'
      : 'File the certificate with the first paper in the case. Without it the other side can ask the court to throw the case out. The court may also weigh an unreasonable refusal when it sets attorney\'s fees.',
  ];
  if (c.state === 'Oregon') return [why === 'notheld' || why === 'nodeal' ? `The law allows a lawsuit once the process ended, or once 30 days passed after they received the offer (${human(addDays(c.date, 30))}).` : 'The law allows a lawsuit when the offer is not accepted within 10 days after they received it.'];
  if (c.state === 'Wisconsin') return [why === 'nodeal' ? 'The law allows a lawsuit once 10 business days passed after the conference without an agreement, or once one side gives written notice that the talks ended.' : 'The law allows a lawsuit when nobody asked for a conference in time, or the conference was not held within 30 days after the request.'];
  const by = addDays(why === 'noreply' ? c.due : today, 10);
  return [
    `The law calls this an impasse. Either side can still ask in writing for mediation or binding arbitration within 10 days, which we count as ${human(by)}. Whoever asks pays the mediator. If nobody asks, or it does not settle there, the case can go to court.`,
  ];
}

export function impasseMail(c, why, today) {
  if (c.role === 'reply') return mail(c.reference, 'What can happen now', [
    ...nextFor(c, why, today).filter(() => c.state === 'Indiana'),
    `${They(c)} may now go to court. Keep your answer, the mail receipts and every message about dates: they show that you took part.`, '',
    PAPERS, '',
    'We have stopped the reminders.',
  ]);
  return mail(c.reference, 'The step before court is done', [
    ...nextFor(c, why, today), '',
    'Here is the page to keep. Check every line, sign it only if it is true, and attach the paper and the mail receipts.', '',
    '---', presuitRecord(c, why), '---', '',
    'Take this and your documents to a lawyer before you file. Ask three things: whether your dispute is one this law covers, what the case would cost, and who pays the lawyers if you lose.',
    'We have stopped the reminders.',
  ]);
}

export const settledMail = (c) => mail(c.reference, 'Get it in writing', [
  'An agreement counts when it is on paper: who does what, by which day, who pays what, and what happens if someone does not. Everyone signs, including every owner of the home and someone the board has authorized.',
  ...(c.state === 'Indiana' ? ['If the other side breaks a signed agreement, you can go straight to court, and the winner recovers court costs and attorney\'s fees.'] : []),
  'We have stopped the reminders.',
]);

export const agreedMail = (c) => mail(c.reference, c.state === 'Indiana' ? 'Set the meeting now' : `Hold it by ${human(c.due)}`, [
  c.state === 'Indiana'
    ? 'Agree in writing on a time and a place. The law asks for a meeting in person and lets both sides see the property.'
    : { Florida: `The mediation has to be held by ${human(c.due)}, 90 days after the offer was mailed, unless both sides extend it in writing.`, California: `The process has to be completed within 90 days after the acceptance was received. Counting from today, that is ${human(c.due)}.`, Oregon: `The process has 30 days from the day the offer was received, which ends on ${human(c.due)}.`, Wisconsin: `The conference has to be held within 30 days after it was requested. Counting from today, that is ${human(c.due)}.` }[c.state],
  ...(c.state === 'Florida' ? ['Call the mediator both of you accepted, ask for the deposit and three dates, and pay your half on time. Not paying counts as refusing.'] : []), '',
  'We write to you before that day and ask how it ended after it.', STOP,
]);

/** 带标签的来信。返回 true 表示归我们处理。 */
export async function handlePresuitMail({ db, send, subject, body, sender, mailbox = 'contact@fretgone.com', today = fineToday() }) {
  const reference = presuitReference(subject);
  if (!reference || !sender || sender === mailbox) return false;
  const [c] = await db`select reference, owner_email, state, condo, role, facts, stage, next_step, to_char(clock_on,'YYYY-MM-DD') as date, to_char(due_on,'YYYY-MM-DD') as due from fretgone.presuit_case where reference=${reference}`;
  if (c && c.owner_email !== sender) return true; // 只认本人
  const answer = (m) => send(sender, m).catch((e) => console.error('Presuit mail failed:', reference, e.message));
  const event = (step) => db`insert into fretgone.funnel_event (flow, step, ref) values ('presuit_offer', ${step}, ${reference})`.catch(() => {});
  const { kind, date } = presuitCommand(body);
  if (!c || kind === 'date') {
    const p = c || parsePresuitStart(body);
    if (!p) {
      if (kind === 'date') await answer(mail(reference, 'Something is missing', ['We could not read which state this is about. Please send it again from the page, where the email is filled in for you.']));
      return true;
    }
    if (!date || date > today) {
      await answer(mail(reference, 'Which day was it?', [`We need ${presuitRule(p.state, p.condo).clock}, not a day still to come. Reply to this email with one line, such as:`, '', 'DATE January 20, 2027', ...(c ? [] : ['', 'Please leave the other lines of your first email under it.'])]));
      return true;
    }
    const due = answerDue(p.state, p.condo, date, p.facts?.asked);
    const n = presuitNext({ ...p, stage: 'open', due }, '', today);
    await db`insert into fretgone.presuit_case (reference, owner_email, state, condo, role, facts, clock_on, due_on, stage, next_step, next_on)
      values (${reference}, ${sender}, ${p.state}, ${p.condo}, ${p.role}, ${db.json(p.facts)}, ${date}, ${due}, 'open', ${n?.step ?? null}, ${n?.on ?? null})
      on conflict (reference) do update set clock_on=excluded.clock_on, due_on=excluded.due_on, stage='open', next_step=excluded.next_step, next_on=excluded.next_on, updated_at=now()`;
    await answer(presuitAck({ ...p, reference, date, due }));
    await event('date_set');
    return true;
  }
  const close = () => db`update fretgone.presuit_case set stage='closed', next_step=null, next_on=null, updated_at=now() where reference=${reference}`;
  if (kind === 'done') { await close(); await answer(mail(reference, 'Stopped', ['We will not write to you about this again.'])); await event('done'); }
  else if (kind === 'settled') { await close(); await answer(settledMail(c)); await event('settled'); }
  else if (kind === 'agreed') {
    // 已经同意过又回一次：期限不重算，免得加州、威斯康星的日子越推越后。
    if (c.stage === 'agreed') { await answer(agreedMail(c)); return true; }
    const due = meetBy(c, today);
    const n = presuitNext({ ...c, stage: 'agreed', due }, '', today);
    await db`update fretgone.presuit_case set stage='agreed', due_on=${due}, next_step=${n.step}, next_on=${n.on}, updated_at=now() where reference=${reference}`;
    await answer(agreedMail({ ...c, due }));
    await event('agreed');
  } else if (kind === 'noreply' && (c.stage === 'agreed' || c.role === 'reply')) {
    await answer(mail(reference, 'Which one fits?', ['Reply NOT HELD if it never took place, NO DEAL if you met without agreeing, or SETTLED.', STOP]));
  } else if (kind === 'noreply' && today <= c.due) {
    // 期限没过就说没回音，不能给他“已经走完这一步”的纸。
    await answer(mail(reference, 'Not yet', [`${They(c)} still has until ${human(c.due)}. We write to you after that day.`, STOP]));
  } else if (kind === 'notheld' && c.stage === 'agreed' && today <= c.due && c.state !== 'Indiana') {
    await answer(mail(reference, 'There is still time', [`The last day is ${human(c.due)}. Propose three dates in writing today and keep a copy. If they now refuse, reply REFUSED.`, STOP]));
  } else if (OUTCOME[kind]) { await close(); await answer(impasseMail(c, kind, today)); await event(kind); }
  else if (c.stage !== 'closed') await answer(mail(reference, 'Please answer with one line', ['Here we only read one-line answers: AGREED, REFUSED, NO REPLY, SETTLED, NO DEAL, NOT HELD, DONE, or DATE and a day. Write to contact@fretgone.com in a new email for anything else.']));
  return true;
}

/** 到期的提醒：先排好下一次再发，不重复发。 */
export async function presuitClock({ db, send, today = fineToday() }) {
  const rows = await db`select reference, owner_email, state, condo, role, facts, stage, next_step, to_char(clock_on,'YYYY-MM-DD') as date, to_char(due_on,'YYYY-MM-DD') as due from fretgone.presuit_case where next_on <= ${today} and stage <> 'closed'`;
  for (const c of rows) {
    const n = presuitNext(c, c.next_step, today);
    const [mine] = await db`update fretgone.presuit_case set next_step=${n?.step ?? null}, next_on=${n?.on ?? null}, updated_at=now() where reference=${c.reference} and next_step=${c.next_step} returning reference`;
    if (!mine) continue;
    await send(c.owner_email, presuitStepMail(c, c.next_step)).catch((e) => console.error('Presuit reminder failed:', c.reference, e.message));
    await db`insert into fretgone.funnel_event (flow, step, ref) values ('presuit_offer', ${c.next_step}, ${c.reference})`.catch(() => {});
  }
  return rows.length;
}
