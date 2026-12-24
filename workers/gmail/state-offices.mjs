// 州里哪个部门受理业主对协会的投诉（2026-12-21）。起因：线上实测“第二步”，业主被协会无视以后，AI 说不出还能去找谁。
// 56 个辖区的查证记录在 law-sweeps.mjs（“州级受理业主对协会投诉的部门”）；这里只写逐字读过原文的辖区，条件、期限、费用都来自条文。
// 自动摘句靠不住的例子：美属维尔京那条（28 V.I.C. 1116）只管分时度假，已去掉；伊利诺伊的摘要说“只给意见”，其实有完整的求助程序（但要双方同意才调解）。
// 说法要守住：部门能做什么照条文写，不替它承诺结果；要钱、要先走内部程序、过期作废的，都写出来，免得业主白跑。
export const OFFICES = {
  // 2026-12-21 读原文（hopb.co 全文）：Corp. Code §8216(a)。只管非营利互益法人的开会、投票、记录几章；检察长是“可以”介入，不是必须。
  California: {
    office: 'California Attorney General',
    cite: 'California Corporations Code §8216(a)',
    covers: 'Associations incorporated as nonprofit mutual benefit corporations, as most are. A member can complain that the association is not following the corporation law on meetings and voting, elections and ballots, or financial reports and access to records. Not repairs, fines or rule disputes.',
    can: 'The Attorney General may send the association notice of the complaint. If the answer is not satisfactory, or none comes within 30 days, the Attorney General may go to court, for example for an injunction. The law lets the office act but does not require it to.',
    first: 'Nothing in this section requires a step with the association first, but a dated written request that was refused or ignored is the evidence.',
    cost: 'This section does not say whether there is a fee.',
  },
  Arizona: {
    office: 'Arizona Department of Real Estate (HOA petition), heard by an administrative law judge',
    cite: 'A.R.S. §§32-2199.01 and 32-2199.02',
    covers: 'Condominiums and planned communities. Disputes between an owner and the association about its documents or the condominium and planned community statutes. Not disputes between owners, and not claims against the developer.',
    can: 'The association must answer within 20 days after the petition is mailed to it; not answering counts as admitting the claims, and a default decision follows. The judge can order the association to comply and can set a civil penalty for each violation. The order is binding.',
    first: 'Nothing in these sections requires a complaint to the association first, but written requests are the evidence.',
    cost: 'A filing fee set by the Department. If the owner wins, the judge must order the association to pay it back.',
    feature: 'binding-order',
  },
  Nevada: {
    office: 'Nevada Real Estate Division and its Ombudsman for Owners in Common-Interest Communities',
    cite: 'NRS 116.625 and 116.760',
    covers: 'Condominiums and other common-interest communities. Violations of the statute or the governing documents.',
    can: 'The Ombudsman helps with mediation or arbitration claims and, when appropriate, investigates and helps resolve the dispute.',
    first: 'Send the association written notice by certified mail, return receipt requested, saying what the violation is, any damages and what would correct it, and give it a reasonable chance to fix it. Then file the affidavit on the Division form with proof.',
    deadline: 'Within 1 year after the owner discovered, or reasonably should have discovered, the violation.',
    feature: 'binding-order',
  },
  // 2026-12-23 读：46:8B-14(k) 原句“A unit owner may notify the Commissioner of Community Affairs if an association does not comply”和部长可下令提供争议解决程序（findlaw）；
  // 受理范围与前提照 DCA 投诉材料（nj.gov/dca 的 assoc_pkt.pdf、faq_assoc.pdf）。起因：网站 AI 对一位新州业主说“没有州级部门受理”，是错的。
  'New Jersey': {
    office: 'New Jersey Department of Community Affairs, Association Regulation Unit',
    cite: 'N.J.S.A. 46:8B-14(k) and the unit\'s complaint form',
    covers: 'Condominiums, homeowners associations and cooperatives. Only an association that does not offer or provide the dispute resolution it must offer, meeting notice and open meetings, and owner access to accounting records and minutes. It does not decide the dispute itself (a repair, a fine or a bill): for that, ask the association for dispute resolution.',
    can: 'It asks the board president to respond, which often takes months. For a condominium, the commissioner can order the association to provide a fair and efficient dispute procedure. It cannot order the association to follow its documents or remove board members.',
    first: 'Ask the board in writing for alternative dispute resolution (or for the records or minutes), and keep the request and any answer. Send them with both parts of the unit\'s complaint form.',
    cost: 'The complaint materials list no filing fee.',
  },
  Virginia: {
    office: 'Virginia Common Interest Community Ombudsman',
    cite: 'Va. Code §§54.1-2354.3 and 54.1-2354.4',
    covers: 'Condominiums and other common interest communities. Whether the association decision conflicts with the laws or Board regulations on these communities, not a dispute that is only about the declaration.',
    can: 'The Office decides whether the final decision conflicts with the law and tells the owner, the board and the manager. If the same violation comes back within 365 days it goes to the Common Interest Community Board.',
    first: 'File a written complaint under the association complaint procedure, which every association must have, and get its final decision.',
    deadline: 'Within 30 days of the final adverse decision, on the state form, with the related records.',
    cost: '$25, which can be waived or refunded for undue financial hardship.',
  },
  // 2026-12-24 复读原文（https://flsenate.gov/Laws/Statutes/2026/Chapter718/All，§718.501 第一款）：“after turnover has occurred, the division has
  // jurisdiction to review records and investigate complaints related only to: (a)1. Procedural aspects and records relating to financial issues,
  // including annual financial reporting …; assessments for common expenses, fines, and commingling …”。清单里没有滞纳金，也没有某一户的账目对错；
  // 读过的段落里没有“先向协会投诉”的要求。起因：网站 AI 拿这条在滞纳金信里写“不付就向公寓处投诉”。
  Florida: {
    office: 'Florida Division of Condominiums, Timeshares, and Mobile Homes',
    cite: 'Fla. Stat. §718.501',
    covers: 'Residential condominiums only, not homeowners associations. After the developer has turned over control, only these: the procedure and records on money matters (financial reports, budgets, reserves, common-expense assessments, fines, mixed funds), elections and recall, access to records, how meetings are held, conflicts of interest, removal of directors, reserve studies and milestone inspections. The list does not name late fees or a dispute over one owner\'s balance, and an ordinary repair dispute is not on it.',
    can: 'It must acknowledge the complaint within 30 days and act on it within 90 days, though it may go on after that. It can investigate, order an association to stop, and seek civil penalties of up to $5,000 for an offense.',
    first: 'Nothing in this section requires a complaint to the association first.',
  },
  Delaware: {
    office: 'Delaware Common Interest Community Ombudsperson, in the Department of Justice',
    cite: '29 Del. C. §2544',
    covers: 'Condominiums, cooperatives and planned communities. Possible violations of the law, regulations or governing documents.',
    can: 'It can investigate, offer meetings or mediation, subpoena witnesses and records, and refer real violations of Delaware law to the Attorney General. It does not act as the owner\'s lawyer.',
    first: 'Finish the association\'s internal complaint procedure and attach its final determination.',
  },
  Illinois: {
    office: 'Illinois Condominium and Common Interest Community Ombudsperson, in the Department of Financial and Professional Regulation',
    cite: '765 ILCS 615/20, 615/35 and 615/40',
    covers: 'Violations of the Condominium Property Act or the Common Interest Community Association Act. Not disputes with a management company, and not one already in court, arbitration or mediation.',
    can: 'It confers with both sides and helps them reach an agreement, but only if both agree to take part. Its advice is not binding and it cannot order anything, so it is weak against a board that refuses.',
    first: 'Make a written complaint under the association\'s complaint policy and get a decision marked "final". The owner must owe nothing to the association unless the debt is what the dispute is about.',
    deadline: 'Within 30 days after the final decision. With no final answer, the owner may ask once at least 90 days have passed since the written complaint. The dispute must have begun within the past 2 years. One request per dispute.',
  },
  Utah: {
    office: 'Utah Office of the Homeowners\' Association Ombudsman, in the Department of Commerce',
    cite: 'Utah Code §§13-79-103 and 13-79-104',
    covers: 'Condominiums and community associations. Only whether a state statute was violated; it does not interpret the governing documents.',
    can: 'It issues a written advisory opinion with the facts and law and sends it to both sides. The opinion is not binding, but if the same issue goes to court and the court agrees, the court may award attorney fees from the date of the opinion and, for a knowing violation, a penalty of up to $5,000.',
    first: 'Use any dispute procedure in the governing documents first, and ask before a lawsuit or binding arbitration begins.',
    deadline: 'Within 1 year after the owner knew or should have known of the act.',
    cost: '$150, not refundable; the office may have partial waivers for people who cannot pay.',
  },
  Hawaii: {
    office: 'Hawaii Real Estate Commission',
    cite: 'HRS §§514B-61, 514B-65 and 514B-66',
    covers: 'Condominiums only, and only some duties of an association: registration and its records, including giving owners documents (§§514B-103, 514B-152 to 514B-154.5). Not repairs or ordinary fines.',
    can: 'It can investigate, examine the records, hold a hearing, order the association to stop the violation, and go to court.',
    first: 'Nothing in these sections requires a complaint to the association first.',
  },
  'Puerto Rico': {
    office: 'Department of Consumer Affairs (DACO), Special Division for Adjudicating Condominium Complaints',
    cite: 'Condominium Act, Act 129-2020, Sections 65, 66 and 69',
    covers: 'Condominiums with at least one residential apartment. Complaints by owners against the council of owners, the board or the managing agent.',
    can: 'It decides the complaint and can impose civil fines. The side that acted recklessly pays costs and attorney fees.',
    first: 'The owner must show there is no debt to the council, unless the debt is what is disputed. To challenge an agreement made at a meeting, the owner must have voted against it, or have a justified absence.',
    deadline: '30 days to challenge an agreement or determination (from the date if present, from the notice if not); 2 years when it violates the Act, the master deed or the bylaws.',
  },
  'South Carolina': {
    office: 'South Carolina Department of Consumer Affairs',
    cite: 'S.C. Code §27-30-340',
    covers: 'Homeowners associations and condominiums.',
    can: 'It records the complaint and sends it to the association in a way that proves delivery, so the board can answer. This section gives it no power to decide or order anything.',
    first: 'Its form asks whether the owner already raised it with the association and used the remedies in the documents.',
  },
};

// 夏威夷只管登记和记录，佛州不管普通维修：不相干的事不指过去，免得业主白跑。
const NOT_FOR = { California: ['repair', 'account', 'fine'], Hawaii: ['repair', 'account', 'fine'], Florida: ['repair', 'account'] };
/**
 * 到期没回音时，跟进邮件里“还能找谁”那一段（2026-12-21 逐封读跟进信：原来只教人再催一次）。
 * @param {string} state
 * @param {'repair' | 'account' | 'fine'} about
 */
export function whereElse(state, about) {
  const o = /** @type {Record<string, any>} */ (OFFICES)[state];
  const ours = !o || /** @type {Record<string, string[]>} */ (NOT_FOR)[state]?.includes(about) ? [] : [
    `If they still do not answer, there is a state office for this: the ${o.office} (${o.cite}).`,
    `- What it covers: ${o.covers}`,
    `- What it can do: ${o.can}`,
    `- Before you file: ${o.first}`,
    ...(o.deadline ? [`- Deadline: ${o.deadline}`] : []),
    ...(o.cost ? [`- Cost: ${o.cost}`] : []),
    '',
  ];
  return [...ours, 'When you hear back, or if you hear nothing, tell our AI assistant at https://fretgone.com what happened. It prepares the next step with you.'];
}
