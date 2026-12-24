// HOA 罚款异议：50 州 + DC 的"五栏表"（jimmy 2026-12-09 敲定）。
// 首页浮层（app/fine-dispute-preview.tsx）和收信程序（fine-dispute.mjs）共用这一份数据，
// 所以放在 workers/gmail 里（Daemon 镜像只打包这个目录）。
//
// 五栏：罚款前要不要通知+听证 / 多少天内申请 / 谁来听证 / 金额上限 / 欠罚款最坏后果（worst）。
// 公寓（condo）和独栋 HOA 在很多州是两部法律：condo 字段缺省 = 与 hoa 相同。
// 法律上没有"罚款前给业主申辩机会"这回事的州写 none + note：页面只显示说明，不给草稿（jimmy 要求）。
//
// 2026-12-09 核对过原文（或官方/镜像全文）的：CA 5855 一带、FL 718.303/720.305、IL 605/18.4(l)
// 与 735 ILCS 5/9-102、MO 448.3-102、ME 1603-102、NE 76-860、KY 381.9167、DC 42-1903.08、HI 514B-104、
// NJ 46:8B-15(f)、TN 66-27-402、LA 9:1123.102、MD 11B-111.10、OH 5312.11/5311.081、ID 55-3206、
// MI 559.206、NM 47-16-18、UT 57-8a-208、KS 58-4608、WI 703.24、IN 32-25.5-3-12。
// 其余州按统一共有产权法（UCIOA / UCA §3-102(a)(11)："after notice and an opportunity to be heard"）
// 的各州版本条文号书写；不确定的数字一律不写，只写"合理"。

import { fineLienWorst } from './fine-lien.mjs';

export const FINE_STATES = [
  'Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California', 'Colorado', 'Connecticut', 'Delaware',
  'District of Columbia', 'Florida', 'Georgia', 'Hawaii', 'Idaho', 'Illinois', 'Indiana', 'Iowa',
  'Kansas', 'Kentucky', 'Louisiana', 'Maine', 'Maryland', 'Massachusetts', 'Michigan', 'Minnesota',
  'Mississippi', 'Missouri', 'Montana', 'Nebraska', 'Nevada', 'New Hampshire', 'New Jersey',
  'New Mexico', 'New York', 'North Carolina', 'North Dakota', 'Ohio', 'Oklahoma', 'Oregon',
  'Pennsylvania', 'Rhode Island', 'South Carolina', 'South Dakota', 'Tennessee', 'Texas', 'Utah',
  'Vermont', 'Virginia', 'Washington', 'West Virginia', 'Wisconsin', 'Wyoming',
  // 属地（2026-12-20 读原文）：VI 和 AS 没读到条文，不列。
  'Puerto Rico', 'Guam', 'Northern Mariana Islands',
];

const WORST_DEFAULT = 'Unpaid fines stay on your account and show up on the payoff statement when the home is sold or refinanced. Whether they can also become a lien depends on your governing documents.';
const NOT_STATED = 'The law does not set one. Your governing documents may.';
const REASONABLE = 'No dollar cap. Fines must be reasonable.';

/** 统一共有产权法那一句（"after notice and an opportunity to be heard"）的州。 */
function uniform(law, extra = {}) {
  return {
    law,
    hearing: 'Yes. Your association can fine you only after notice and an opportunity to be heard.',
    ask: NOT_STATED,
    who: 'The board, unless your bylaws name a committee.',
    cap: REASONABLE,
    worst: WORST_DEFAULT,
    basis: `Under ${law}, the association may levy a fine only after notice and an opportunity to be heard.`,
    replyDays: 30,
    ...extra,
  };
}

/** 没有州法给业主"罚款前申辩"的州：只显示说明。 */
function none(state, kind, extra = '') {
  const what = { condo: 'condominium associations', hoa: 'homeowners associations', both: 'HOAs or condo associations' }[kind];
  return {
    none: true,
    note: `${state} has no law that gives owners notice or a hearing before ${what} fine them. Your declaration and bylaws decide the process, so there is no state-law letter we can prepare for you.${extra ? ` ${extra}` : ''} If your declaration promises notice or a hearing, you can still ask the board for it in writing.`,
  };
}

/** @type {Record<string, { hoa: any, condo?: any }>} */
export const FINE_RULES = {
  Alabama: {
    hoa: uniform('Ala. Code §35-20-11', { hearing: 'Yes. Notice and an opportunity to be heard, and you may bring a lawyer.' }),
    condo: uniform('Ala. Code §35-8A-302(a)(11)'),
  },
  Alaska: { hoa: uniform('AS 34.08.320(a)(11)') },
  Arizona: {
    hoa: {
      law: 'A.R.S. §33-1803',
      hearing: 'You can answer the violation notice in writing, and the HOA must then tell you exactly what it is based on. A state administrative judge can hear disputes.',
      ask: '21 calendar days after the violation notice. Send your answer by certified mail.',
      who: 'The board first. Then you can petition the Arizona Department of Real Estate for a hearing before an administrative law judge.',
      cap: NOT_STATED,
      worst: WORST_DEFAULT,
      basis: 'Under A.R.S. §33-1803, an owner may respond to a notice of violation within 21 days of its date, and this is my response. Within 10 business days of receiving it the association must tell me in writing the provision allegedly violated, the date and a description of the violation, the name of the person who observed it, and the process to contest it.',
      windowDays: 21,
      replyDays: 14,
    },
    condo: {
      law: 'A.R.S. §33-1242',
      hearing: 'You can answer the violation notice in writing, and the association must then tell you exactly what it is based on. A state administrative judge can hear disputes.',
      ask: '21 calendar days after the violation notice. Send your answer by certified mail.',
      who: 'The board first. Then you can petition the Arizona Department of Real Estate for a hearing before an administrative law judge.',
      cap: NOT_STATED,
      worst: WORST_DEFAULT,
      basis: 'Under A.R.S. §33-1242, an owner may respond to a notice of violation within 21 days of its date, and this is my response. Within 10 business days of receiving it the association must tell me in writing the provision allegedly violated, the date and a description of the violation, the name of the person who observed it, and the process to contest it.',
      windowDays: 21,
      replyDays: 14,
    },
  },
  Arkansas: { hoa: none('Arkansas', 'both') },
  California: {
    hoa: {
      law: 'Cal. Civ. Code §§5850, 5855',
      hearing: 'Yes. The board must give you written notice at least 10 days before the meeting where it decides, and you can attend and speak.',
      ask: 'You can attend the hearing the board notices. The decision must reach you in writing within 15 days.',
      who: 'The board, at a hearing you can attend.',
      cap: '$100 per violation, unless it is a health or safety issue. Fines must follow the published fine schedule.',
      worst: 'In California, fines cannot become a lien that leads to foreclosure (Civil Code §5725). The HOA can still sue you in small claims, and unpaid fines show up when you sell.',
      basis: 'Under California Civil Code §5855, the board may impose a fine only after written notice at least 10 days before a hearing where I can appear, and the fine must follow the published schedule under §5850.',
      replyDays: 30,
    },
  },
  Colorado: {
    hoa: {
      law: 'C.R.S. §38-33.3-209.5',
      hearing: 'Yes. Your HOA must follow a written fine policy and give notice and an opportunity for a hearing first.',
      ask: 'Most violations come with a cure period first. Ask for the hearing in writing as soon as you get notice.',
      who: 'The board or the impartial decision maker your policy names.',
      cap: '$500 in total for one violation, unless it threatens public safety or health. No daily fines.',
      worst: 'In Colorado, an HOA cannot foreclose on your home over fines alone (C.R.S. §38-33.3-316).',
      basis: 'Under C.R.S. §38-33.3-209.5, the association must follow its written enforcement policy and give me notice and an opportunity for a hearing before imposing a fine.',
      replyDays: 30,
    },
  },
  Connecticut: {
    hoa: uniform('Conn. Gen. Stat. §§47-244(a)(11), 47-278', {
      ask: 'The association must give you at least 10 business days\' notice of the hearing.',
      basis: 'Under Conn. Gen. Stat. §§47-244(a)(11) and 47-278, the association may levy a fine only after notice and an opportunity to be heard, with at least 10 business days\' notice of the hearing.',
    }),
  },
  Delaware: { hoa: uniform('25 Del. C. §81-302(a)(11)') },
  'District of Columbia': {
    hoa: none('The District of Columbia', 'hoa'),
    condo: uniform('D.C. Code §42-1903.08(a)(11)'),
  },
  Florida: {
    hoa: {
      law: 'Fla. Stat. §720.305(2)',
      hearing: 'Yes. You get at least 14 days\' written notice and a hearing.',
      ask: 'The hearing must be held within 90 days of the notice. If you fix the violation before the hearing, no fine.',
      who: 'A committee of at least 3 owners who are not board members, officers, or employees. The board cannot decide alone.',
      cap: '$100 per violation, $1,000 total for a continuing violation, unless your governing documents say otherwise.',
      worst: 'In Florida, a fine under $1,000 cannot become a lien on your home. Payment is not due until at least 30 days after the committee\'s written decision.',
      basis: 'Under Florida Statutes §720.305(2), no fine may be imposed without at least 14 days\' written notice and a hearing before a committee of at least three members who are not officers, directors, or employees, and the committee must approve the fine by majority vote.',
      replyDays: 30,
    },
    condo: {
      law: 'Fla. Stat. §718.303(3)',
      hearing: 'Yes. You get at least 14 days\' written notice and a hearing.',
      ask: 'Ask for the hearing in writing as soon as you get notice.',
      who: 'A committee of at least 3 owners who are not board members, officers, or employees. The board cannot decide alone.',
      cap: '$100 per violation, $1,000 total.',
      worst: 'In a Florida condo, a fine can never become a lien on your unit.',
      basis: 'Under Florida Statutes §718.303(3), no fine may be imposed without at least 14 days\' written notice and a hearing before a committee of at least three members who are not officers, directors, or employees.',
      replyDays: 30,
    },
  },
  Georgia: {
    hoa: none('Georgia', 'both', 'Fines are allowed only if your declaration authorizes them.'),
  },
  Hawaii: {
    hoa: none('Hawaii', 'hoa'),
    condo: {
      law: 'HRS §514B-104(a)(11)',
      hearing: 'Yes. The fine procedure must let you appeal the fine to the board with notice and an opportunity to be heard.',
      ask: NOT_STATED,
      who: 'The board.',
      cap: REASONABLE,
      worst: WORST_DEFAULT,
      basis: 'Under HRS §514B-104(a)(11), the association\'s fining procedure must allow an appeal of the fine to the board with notice and an opportunity to be heard.',
      replyDays: 30,
    },
  },
  Idaho: {
    hoa: {
      law: 'Idaho Code §55-3206(1)',
      hearing: 'Yes. The board must vote on the fine at a meeting, and you get written notice of that meeting first.',
      ask: 'Notice by personal service or certified mail at least 30 days before the vote. If you start fixing the violation before the meeting, no fine.',
      who: 'The board, by majority vote.',
      cap: NOT_STATED,
      worst: 'In Idaho, the HOA cannot charge you attorney\'s fees for a fine until it has followed this procedure.',
      basis: 'Under Idaho Code §55-3206(1), a fine may be imposed only if the covenants clearly authorize it, by majority vote of the board, after written notice of the meeting by personal service or certified mail at least 30 days before the vote.',
      replyDays: 30,
    },
  },
  Illinois: {
    hoa: uniform('765 ILCS 160/1-30(g)', {
      worst: 'In an Illinois common interest community, unpaid fines alone cannot be used to evict you. Unpaid fines show up when you sell.',
      basis: 'Under the Illinois Common Interest Community Association Act, 765 ILCS 160/1-30(g), the board may levy a fine only after notice and an opportunity to be heard.',
    }),
    condo: uniform('765 ILCS 605/18.4(l)', {
      worst: 'In an Illinois condo, unpaid fines can be grounds for an eviction lawsuit after a formal written demand (735 ILCS 5/9-102(a)(7)). Dispute in writing before it gets there.',
      basis: 'Under the Illinois Condominium Property Act, 765 ILCS 605/18.4(l), the board may levy a fine only after notice and an opportunity to be heard.',
    }),
  },
  Indiana: {
    hoa: {
      law: 'Ind. Code §32-25.5-3-12 and ch. 32-25.5-5',
      hearing: 'Partly. The board must adopt a fine schedule first and give written notice of each fine. Disputes go through the statutory grievance process.',
      ask: 'Send a written notice of grievance to start the process.',
      who: 'The board, at a grievance resolution meeting.',
      cap: 'The fine schedule must state the maximum for each violation.',
      worst: WORST_DEFAULT,
      basis: 'Under Indiana Code §32-25.5-3-12, the board may fine only under a previously adopted schedule of fines and with written notice of the violation and amount. I am also giving notice of a grievance under Indiana Code chapter 32-25.5-5 and ask for a grievance resolution meeting.',
      replyDays: 30,
    },
    condo: none('Indiana', 'condo'),
  },
  Iowa: { hoa: none('Iowa', 'both') },
  Kansas: {
    hoa: none('Kansas', 'both', 'Kansas law only says the board may not be arbitrary or capricious when it enforces rules (K.S.A. 58-4608).'),
  },
  Kentucky: { hoa: none('Kentucky', 'hoa'), condo: uniform('KRS 381.9167(1)(k)') },
  Louisiana: { hoa: none('Louisiana', 'hoa'), condo: uniform('La. R.S. 9:1123.102(11)') },
  Maine: { hoa: none('Maine', 'hoa'), condo: uniform('33 M.R.S. §1603-102(a)(11)') },
  Maryland: {
    hoa: {
      law: 'Md. Code, Real Prop. §11B-111.10',
      hearing: 'Yes. First a written demand to stop, then written notice of your right to a hearing before any fine.',
      ask: 'At least 10 days from the hearing notice. A continuing violation gets at least 15 days to fix first.',
      who: 'The board, in a hearing where you can present evidence and question witnesses.',
      cap: NOT_STATED,
      worst: WORST_DEFAULT,
      basis: 'Under Maryland Real Property §11B-111.10, the association must first send a written demand to cease, then written notice of my right to request a hearing, and may impose a fine only after a hearing if I request one. I request that hearing.',
      replyDays: 30,
    },
    condo: {
      law: 'Md. Code, Real Prop. §11-113',
      hearing: 'Yes. First a written demand to stop, then written notice of your right to a hearing before any fine.',
      ask: 'At least 10 days from the hearing notice.',
      who: 'The council of unit owners or board, in a hearing where you can present evidence.',
      cap: NOT_STATED,
      worst: WORST_DEFAULT,
      basis: 'Under Maryland Real Property §11-113, the council of unit owners must first send a written demand to cease, then written notice of my right to request a hearing, and may impose a fine only after a hearing if I request one. I request that hearing.',
      replyDays: 30,
    },
  },
  Massachusetts: { hoa: none('Massachusetts', 'both') },
  Michigan: {
    hoa: none('Michigan', 'hoa'),
    condo: uniform('MCL 559.206(c)', {
      hearing: 'Yes. Fines are allowed only if your condo documents provide for them, and only after notice and a hearing.',
      basis: 'Under the Michigan Condominium Act, MCL 559.206(c), fines may be levied only if the condominium documents provide for them and only after notice and a hearing.',
    }),
  },
  Minnesota: { hoa: uniform('Minn. Stat. §515B.3-102(a)(11)', { cap: 'Until December 31, 2026, no dollar cap, but fines must be reasonable. From January 1, 2027, $100 for a single violation unless owners approved more, with exceptions for repeat violations, health or safety, physical damage, and rentals or other financial gain.' }) },
  Mississippi: { hoa: none('Mississippi', 'both') },
  Missouri: { hoa: none('Missouri', 'hoa'), condo: uniform('RSMo §448.3-102(1)(11)') },
  Montana: { hoa: none('Montana', 'both') },
  Nebraska: { hoa: none('Nebraska', 'hoa'), condo: uniform('Neb. Rev. Stat. §76-860(a)(11)') },
  Nevada: {
    hoa: {
      law: 'NRS 116.31031',
      hearing: 'Yes. Written notice and a hearing before the board can fine you.',
      ask: 'The notice must give the date, time and place of the hearing and a reasonable chance to prepare. The law sets no number of days. The rule itself must have reached you in writing at least 30 days before the violation.',
      who: 'The board.',
      cap: '$100 for each violation or $1,000 in total per hearing, unless it is an imminent health or safety threat.',
      worst: 'In Nevada, the HOA generally cannot foreclose over fines unless the violation threatens health, safety, or welfare.',
      basis: 'Under NRS 116.31031, the executive board may impose a fine only after written notice and an opportunity for a hearing, and the fine may not exceed $100 for each violation or a total of $1,000 per hearing.',
      replyDays: 30,
    },
  },
  'New Hampshire': { hoa: none('New Hampshire', 'both') },
  'New Jersey': {
    hoa: {
      law: 'N.J.S.A. 45:22A-44(c)',
      hearing: 'Not a hearing, but your association must offer a fair, efficient dispute resolution process as an alternative to court.',
      ask: NOT_STATED,
      who: 'The association\'s alternative dispute resolution (ADR) process.',
      cap: REASONABLE,
      worst: WORST_DEFAULT,
      basis: 'Under N.J.S.A. 45:22A-44(c), the association must provide a fair and efficient procedure for resolving disputes as an alternative to litigation. I am invoking it for these fines.',
      replyDays: 30,
    },
    condo: {
      law: 'N.J.S.A. 46:8B-15(f)',
      hearing: 'Not a hearing, but no fine is valid until you get written notice of it and its basis and are told about your right to dispute resolution.',
      ask: NOT_STATED,
      who: 'The association\'s dispute resolution procedure.',
      cap: REASONABLE,
      worst: WORST_DEFAULT,
      basis: 'Under N.J.S.A. 46:8B-15(f), a fine may not be imposed unless I receive written notice of the action and its alleged basis and am advised of my right to a dispute resolution procedure. I am invoking that procedure for these fines.',
      replyDays: 30,
    },
  },
  'New Mexico': {
    hoa: {
      law: 'NMSA §47-16-18',
      hearing: 'Yes. Written notice and a chance to submit a written statement or have a hearing.',
      ask: 'If you choose a hearing, you get written notice 14 days before it.',
      who: 'The board or a committee it appoints, by majority vote.',
      cap: REASONABLE,
      worst: WORST_DEFAULT,
      basis: 'Under NMSA §47-16-18, the association must give me written notice and an opportunity to submit a written statement or have a hearing, with 14 days\' notice, before a fine is imposed. I request a hearing.',
      replyDays: 30,
    },
    condo: uniform('NMSA §47-7C-2(a)(11)'),
  },
  'New York': { hoa: none('New York', 'both') },
  'North Carolina': {
    hoa: uniform('N.C.G.S. §47F-3-107.1', {
      hearing: 'Yes. Notice and an opportunity to be heard, and you get the decision in writing.',
      who: 'The executive board, or an adjudicatory panel it appoints.',
      cap: 'Up to $100 per violation. For a continuing violation, up to $100 a day after the 5th day.',
      basis: 'Under N.C.G.S. §47F-3-107.1, a fine may be imposed only after notice and an opportunity to be heard before the executive board or an adjudicatory panel, with written notice of the decision.',
      // 2026-12-23 读过 ncleg.gov 原文：按天罚只能从决定后第六天起、且只算违规真的存在的那几天。
      daily: 'Under N.C.G.S. §47F-3-107.1, once a hearing has decided that a fine should be imposed, a fine of up to $100 may be imposed without further hearing only for each day, more than five days after the decision, that the violation occurs.',
    }),
    condo: uniform('N.C.G.S. §47C-3-107.1', {
      hearing: 'Yes. Notice and an opportunity to be heard, and you get the decision in writing.',
      who: 'The executive board, or an adjudicatory panel it appoints.',
      cap: 'Up to $100 per violation. For a continuing violation, up to $100 a day after the 5th day.',
      basis: 'Under N.C.G.S. §47C-3-107.1, a fine may be imposed only after notice and an opportunity to be heard before the executive board or an adjudicatory panel, with written notice of the decision.',
    }),
  },
  'North Dakota': { hoa: none('North Dakota', 'both') },
  Ohio: {
    hoa: {
      law: 'Ohio Rev. Code §5312.11',
      hearing: 'Yes. Written notice first, and no charge until a hearing you ask for is held.',
      ask: 'Only 10 days after you receive the notice. Miss it and the board can charge you right away.',
      who: 'The board.',
      cap: NOT_STATED,
      worst: WORST_DEFAULT,
      basis: 'Under Ohio Revised Code §5312.11, I request a hearing before the board. The board may not levy the charge before holding it and must give me written notice of the hearing at least seven days in advance.',
      windowDays: 10,
      replyDays: 30,
    },
    condo: {
      law: 'Ohio Rev. Code §5311.081(C)',
      hearing: 'Yes. Written notice first, and no charge until a hearing you ask for is held.',
      ask: 'Only 10 days after you receive the notice. Miss it and the board can charge you right away.',
      who: 'The board.',
      cap: NOT_STATED,
      worst: WORST_DEFAULT,
      basis: 'Under Ohio Revised Code §5311.081(C), I request a hearing before the board. The board may not levy the charge before holding it and must give me written notice of the hearing at least seven days in advance.',
      windowDays: 10,
      replyDays: 30,
    },
  },
  Oklahoma: { hoa: none('Oklahoma', 'both') },
  Oregon: {
    hoa: uniform('ORS 94.630(1)(n)', { cap: 'No dollar cap. Fines must follow a schedule adopted by the board.' }),
    condo: uniform('ORS 100.405', { cap: 'No dollar cap. Fines must follow a schedule adopted by the board.' }),
  },
  Pennsylvania: {
    hoa: uniform('68 Pa.C.S. §5302(a)(11)'),
    condo: uniform('68 Pa.C.S. §3302(a)(11)'),
  },
  'Rhode Island': { hoa: none('Rhode Island', 'hoa'), condo: uniform('R.I. Gen. Laws §34-36.1-3.02(a)(11)') },
  'South Carolina': { hoa: none('South Carolina', 'both') },
  'South Dakota': { hoa: none('South Dakota', 'both') },
  Tennessee: { hoa: none('Tennessee', 'hoa'), condo: uniform('Tenn. Code §66-27-402(a)(11)') },
  Texas: {
    hoa: {
      law: 'Tex. Prop. Code §§209.006, 209.007',
      hearing: 'Yes. Notice by certified mail first, and a hearing before the board if you ask.',
      ask: '30 days after the certified-mail notice. Curable violations also get a reasonable cure period.',
      who: 'The board, at a hearing held within 30 days of your request.',
      cap: NOT_STATED,
      worst: 'In Texas, the HOA cannot foreclose on your home over fines alone (Property Code §209.009).',
      basis: 'Under Texas Property Code §§209.006 and 209.007, I request a hearing before the board. The association may not collect the fine until the hearing is held.',
      windowDays: 30,
      replyDays: 30,
    },
    condo: {
      law: 'Tex. Prop. Code §82.102(d)',
      hearing: 'Yes. Written notice first, with a chance to cure and to ask for a hearing.',
      ask: '30 days after the notice.',
      who: 'The board.',
      cap: NOT_STATED,
      worst: WORST_DEFAULT,
      basis: 'Under Texas Property Code §82.102(d), the association must give written notice and an opportunity to cure and to request a hearing before levying a fine. I request a hearing.',
      windowDays: 30,
      replyDays: 30,
    },
  },
  Utah: {
    hoa: {
      law: 'Utah Code §57-8a-208',
      hearing: 'Yes. A written warning first, then an informal hearing if you ask.',
      ask: '30 days after you get notice of the fine. While a timely request is pending, interest and late fees stop.',
      who: 'The board itself. It cannot hand this off to the management company.',
      cap: NOT_STATED,
      worst: 'After the board decides, you have 180 days to challenge the fine in court.',
      basis: 'Under Utah Code §57-8a-208, I request an informal hearing before the board to dispute these fines. Interest and late fees may not accrue until after the hearing and final decision.',
      windowDays: 30,
      replyDays: 30,
    },
    condo: {
      law: 'Utah Code §57-8-37',
      hearing: 'Yes. A written warning first, then an informal hearing if you ask.',
      ask: '30 days after you get notice of the fine.',
      who: 'The board itself.',
      cap: '$500 in any one calendar month for violations of the same rule.',
      worst: 'After the board decides, you have 180 days to challenge the fine in court.',
      basis: 'Under Utah Code §57-8-37, I request an informal hearing before the board to dispute these fines. Interest and late fees may not accrue until after the hearing and final decision.',
      windowDays: 30,
      replyDays: 30,
    },
  },
  Vermont: { hoa: uniform('27A V.S.A. §3-102(a)(11)') },
  Virginia: {
    hoa: {
      law: 'Va. Code §55.1-1819',
      hearing: 'Yes. A hearing first, with at least 14 days\' written notice. You can bring a lawyer.',
      ask: 'You must get notice at least 14 days before the hearing.',
      who: 'The board, or a tribunal your governing documents name.',
      cap: '$50 for one violation. For a continuing violation, $10 a day for up to 90 days.',
      worst: WORST_DEFAULT,
      basis: 'Under Virginia Code §55.1-1819, charges may be assessed only after a hearing with at least 14 days\' written notice, and may not exceed $50 for a single offense or $10 per day, up to 90 days, for a continuing one.',
      replyDays: 30,
    },
    condo: {
      law: 'Va. Code §55.1-1959',
      hearing: 'Yes. A hearing first, with at least 14 days\' written notice. You can bring a lawyer.',
      ask: 'You must get notice at least 14 days before the hearing.',
      who: 'The board, or a tribunal your governing documents name.',
      cap: '$50 for one violation. For a continuing violation, $10 a day for up to 90 days.',
      worst: WORST_DEFAULT,
      basis: 'Under Virginia Code §55.1-1959, charges may be assessed only after a hearing with at least 14 days\' written notice, and may not exceed $50 for a single offense or $10 per day, up to 90 days, for a continuing one.',
      replyDays: 30,
    },
  },
  Washington: {
    hoa: uniform('RCW 64.38.020(11) or RCW 64.90.405', { cap: 'No dollar cap. Fines must follow a schedule given to owners.' }),
    condo: uniform('RCW 64.34.304(1)(k) or RCW 64.90.405', { cap: 'No dollar cap. Fines must follow a schedule given to owners.' }),
  },
  'West Virginia': { hoa: uniform('W. Va. Code §36B-3-102(a)(11)') },
  Wisconsin: { hoa: none('Wisconsin', 'both') },
  Wyoming: { hoa: none('Wyoming', 'both') },
};

/** 这个州公寓和独栋 HOA 的规则是不是不一样（不一样才让用户选）。 */
export function hasSeparateCondoRule(state) {
  const r = FINE_RULES[state];
  return Boolean(r?.condo) && JSON.stringify(r.condo) !== JSON.stringify(r.hoa);
}

/** kind: 'hoa' | 'condo'。 */
// 属地只读了共管法；独栋协会的法没读，所以照实说。
const HOA_UNREAD = { none: true, note: 'We have read no law for homeowners associations here (only the condominium law). Your declaration and bylaws decide the fine process, so there is no state-law letter we can prepare for you.' };
FINE_RULES['Northern Mariana Islands'] = { hoa: HOA_UNREAD, condo: uniform('2 CMC §6302(a)(11)') };
FINE_RULES['Puerto Rico'] = {
  hoa: HOA_UNREAD,
  condo: uniform('Condominium Act (Ley 129-2020), art. 49', {
    hearing: 'The act does not set a hearing before the fine. It requires that the bylaws expressly let the board fine, and that each new violation be notified to you.',
    cap: '$100 per violation ($200 for a short-term rental occupant).',
    basis: 'Under Puerto Rico’s Condominium Act (Ley 129-2020), art. 49, a board may fine only if the bylaws expressly delegate that power, no more than $100 per violation ($200 for short-term rental occupants), and each new violation must be notified to the owner.',
  }),
};
FINE_RULES.Guam = {
  hoa: HOA_UNREAD,
  condo: { none: true, note: 'We found no law that lets a Guam condominium board fine: the Horizontal Property Act (21 GCA chapter 45) gives no such power. Ask the board to show the provision of the declaration or bylaws it relies on.' },
};

export function fineRule(state, kind = 'hoa') {
  const r = FINE_RULES[state];
  if (!r) return null;
  const rule = kind === 'condo' && r.condo ? r.condo : r.hoa;
  // 只为罚款的留置权能不能拍卖房子，各州不同（fine-lien.mjs，2026-12-23）；没读到限制的州用原来那句。
  const worst = rule.none ? '' : fineLienWorst(state, kind === 'condo');
  return worst ? { ...rule, worst } : rule;
}
