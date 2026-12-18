// 我们读过法条原文的段落（每段的出处和读取日期在使用它的信的文件头注释里）。
// 固定表单的信和“自由写信”共用这里的字，改一处两边都变；模型从不自己写法条，只选话题，由代码按州放进这里的原文。
// 只收单段、不依赖其他选项（公寓或非公寓）的条文。

export const TOW_CA =
  'Under California Vehicle Code §22658(a), an association may have a vehicle towed only if there is a sign of the required size at every entrance that prohibits public parking and names the towing company, or a notice of parking violation was issued and 96 hours passed, or an inoperable vehicle was reported to the police and 24 hours passed. Under §22658(f), the association must notify the local traffic law enforcement agency within one hour after authorizing a tow and must state the grounds for the removal if the owner asks. Under §22658(e)(1), an association that did not comply is liable for double the towing and storage charges.';

export const TOW_FL =
  'Under Fla. Stat. §715.07(2)(a), a vehicle may be towed from private property only in substantial compliance with these conditions: a notice posted at each driveway entrance unless the owner was told in person; a report by the towing company to the local police within 30 minutes; the vehicle returned for no more than one-half of the posted towing charge if the owner arrives while it is being towed; storage within the required distance and open for redemption; and a detailed signed receipt.';

export const TOW_TX =
  'If Texas Occupations Code chapter 2308 applies to this parking area, §2308.252(a) allows a tow only if compliant signs were up at the time and for the preceding 24 hours, or the owner of the vehicle had actual notice, or the required notice was placed on the vehicle, or on request the owner of the parking area gave the names of the towing company and storage facility and the vehicle was in a prohibited spot or blocking a driveway. Under §2308.255(a), the towing company must first have written verification from the parking area owner.';

export const SOLAR_TX =
  'Under Texas Property Code §202.010(b), a property owners\' association may not include or enforce a provision that prohibits or restricts a property owner from installing a solar energy device, except in the cases listed in §202.010(d). Under §202.010(e), it may not withhold approval if the provisions it is allowed to enforce are met, unless it determines in writing that the placement substantially interferes with the use and enjoyment of land by causing unreasonable discomfort or annoyance to persons of ordinary sensibilities.';

export const SOLAR_FL =
  'Under Fla. Stat. §163.04(2), a deed restriction, covenant or declaration may not prohibit or have the effect of prohibiting solar collectors or other renewable energy devices on buildings, and a property owner may not be denied permission to install them by an entity with the power to approve alterations; that entity may only decide the roof location within an orientation to the south or within 45 degrees east or west of due south if that does not impair the effective operation of the collectors. Under §163.04(3), the prevailing party in litigation under this section is entitled to costs and reasonable attorney\'s fees.';

export const SOLAR_CA =
  'Under California Civil Code §714(a) and (b), a provision of a governing document that effectively prohibits or restricts the installation or use of a solar energy system is void and unenforceable, except for reasonable restrictions, meaning restrictions that do not significantly increase the cost of the system or significantly decrease its efficiency, or that allow an alternative system of comparable cost and benefits. For a photovoltaic system, significantly means more than $1,000 over the system cost as originally specified, or a decrease in efficiency of more than 10 percent.';

export const ASSESSMENT_CA =
  'Under California Civil Code §5605(b), the board may not impose a regular assessment that is more than 20 percent greater than the preceding fiscal year, or special assessments that in the aggregate exceed 5 percent of the budgeted gross expenses for the fiscal year, without the approval of a majority of a quorum of members. Under §5605(a), annual increases also require that the budget report under §5300 was distributed.';

export const RECORDS_WA =
  'If this community is governed by the Washington Uniform Common Interest Ownership Act, RCW 64.90.495(1)(a) and (i) require the association to keep its budget, detailed records of receipts and expenditures, and its contracts from the last seven years, and RCW 64.90.495(2) requires it to make them available to owners on 10 days\' notice, and no later than 21 days without a court order.';

export const RECORDS_CA =
  'Under California Civil Code §5200(a)(4), (a)(10) and (b), executed contracts, the check register, invoices, receipts, canceled checks, bank account statements and credit card statements are association records that a member may inspect and copy. Under §5375, a managing agent must give the board a written disclosure before the agreement is signed.';

// 佛州 Fla. Stat. §720.3035(1)(a)、(4)(a)（2026-12-18 读自 leg.state.fl.us，“The 2026 Florida Statutes”）。只管 chapter 720 的 HOA（parcel），公寓另一章没读。
export const MODIFICATION_FL =
  'If this is a homeowners\' association governed by Florida Statutes chapter 720, §720.3035(1)(a) permits the association or its architectural committee to review and approve plans only to the extent that authority is specifically stated or reasonably inferred in the declaration of covenants or in published guidelines and standards authorized by the declaration, and requires those standards to be applied reasonably and equitably to all parcel owners. Under §720.3035(4)(a), if the association or committee denies a request for a structure or other improvement on a parcel, it must give the owner written notice stating with specificity the rule or covenant it relied on and the specific aspect or part of the proposed improvement that does not conform to it.';

// 德州 Property Code §209.00505(b)(d)(e)（2026-12-18 读自 statutes.capitol.texas.gov，含 2025 年 S.B. 711 的修订）。只适用于超过 40 个地块、且不在开发期的 property owners' association。
export const MODIFICATION_TX =
  'If this association is a property owners\' association of more than 40 lots governed by Texas Property Code chapter 209 and is not in its development period, §209.00505(d) provides that a decision of the architectural review authority denying an owner\'s application for the construction of improvements may be appealed to the board, and that written notice of the denial must be given to the owner by certified mail, hand delivery or electronic delivery, describing the basis for the denial in reasonable detail and any changes required as a condition of approval, and informing the owner that a hearing may be requested on or before the 30th day after the notice was mailed. Under §209.00505(e), the board must hold the hearing not later than the 30th day after it receives the owner\'s request and must notify the owner of its date, time and place not later than the 10th day before the hearing.';

// 德州 Property Code §209.016(b)(d)(e)（2026-12-18 读自同一页面）。
export const RENTAL_TX =
  'If this association is a property owners\' association governed by Texas Property Code chapter 209, §209.016(b) provides that the association may not adopt or enforce a provision that requires a lease or rental applicant or a tenant to be submitted to and approved for tenancy by the association, or that requires a consumer or credit report or the lease or rental application to be submitted to it. Under §209.016(e), the association may request the contact information of each person who will reside at the property under a lease, and the commencement date and term of the lease. §209.016(d) states that the section does not prohibit a provision establishing a restriction relating to occupancy or leasing.';

export const MODIFICATION_CA =
  'Under California Civil Code §4765, the board must decide in good faith and not unreasonably, arbitrarily or capriciously, must decide in writing, and if it disapproves must explain why and describe the reconsideration procedure. If I am turned down, I ask for reconsideration at an open board meeting.';

export const RENTAL_CA =
  'Under California Civil Code §4740(a), an owner is not subject to a rule that prohibits renting unless the rule was effective before the owner acquired title. Under §4741, a community may not prohibit or unreasonably restrict rentals, may not limit them to less than 25 percent of the homes, and may prohibit only short-term rentals of 30 days or less.';

export const MEETINGS_CA =
  'Under California Civil Code §4920(a) and (d), the association must give notice of the time and place of a board meeting, with the agenda, at least four days before the meeting (two days if it is held solely in executive session). Under §4925, any member may attend board meetings except in executive session and must be allowed to speak, and under §4910(a) the board may not take action on any item of business outside a board meeting. Under §4950(a), the minutes, draft minutes or a summary of the minutes of any board meeting other than an executive session must be available to members within 30 days of the meeting.';

// 德州 Property Code §209.0051(c)(d)(e)(h)（2026-12-18 读自 statutes.capitol.texas.gov 的 chapter 209 页面）。该节 (a) 说明不适用于受 Government Code chapter 551 约束的协会；
// chapter 209 管的是 property owners' association（独栋/联排的 HOA），公寓另有 chapter 82，没读，所以写成“如果适用 chapter 209”。
export const MEETINGS_TX =
  'If this association is a property owners\' association governed by Texas Property Code chapter 209, §209.0051(c) requires regular and special board meetings to be open to owners, subject to the board\'s right to reconvene in closed executive session for the matters listed there, and requires any decision made in executive session to be summarized orally and placed in the minutes. Under §209.0051(e), members must be given notice of the date, hour, place and general subject of a board meeting, either mailed to each owner not later than the 10th day or earlier than the 60th day before the meeting, or provided at least 144 hours before a regular meeting and 72 hours before a special meeting by posting it conspicuously on common property or on the association\'s website and by e-mail to each owner who has registered an e-mail address. Under §209.0051(d), the board must keep written minutes of each meeting and make them available to a member for inspection and copying on written request. Under §209.0051(h), the board may not, outside an open meeting for which that notice was given, consider or vote on matters including fines, increases in assessments, the levying of special assessments, and the approval of an annual budget.';

// 北卡 N.C. Gen. Stat. Chapter 47F（Planned Community Act），2026-12-18 读自 ncleg.gov 的逐条 HTML：§47F-3-108(a)(b)、§47F-3-118(a)、§47F-3-103(c)。
// 只管 planned community（独栋/联排的 HOA）；公寓是 Chapter 47C，没读，所以写成“如果适用 Chapter 47F”。
export const MEETINGS_NC =
  'If this is a planned community governed by North Carolina General Statutes Chapter 47F, §47F-3-108(a) requires a meeting of the association at least once each year, with notice hand-delivered, mailed or sent by electronic means to each lot owner not less than 10 nor more than 60 days in advance, stating the time and place of the meeting and the items on the agenda. Under §47F-3-108(b), at regular intervals the executive board must give lot owners an opportunity to attend a portion of an executive board meeting and to speak to the board about their issues or concerns. Under §47F-3-118(a), all financial and other records, including records of meetings of the association and executive board, must be made reasonably available for examination by any lot owner.';

export const RESERVES_NC =
  'If this is a planned community governed by North Carolina General Statutes Chapter 47F, §47F-3-118(a) requires the association to keep financial records and to make all financial and other records reasonably available for examination by any lot owner, and to make an annual income and expense statement and balance sheet available to all lot owners at no charge within 75 days after the close of the fiscal year. Under §47F-3-103(c), within 30 days after adopting a proposed budget the executive board must provide all lot owners a summary of the budget and notice of a meeting to consider its ratification.';

export const ASSESSMENT_NC =
  'If this is a planned community governed by North Carolina General Statutes Chapter 47F, §47F-3-103(c) requires the executive board, within 30 days after adopting a proposed budget, to provide all lot owners a summary of the budget and a notice of the meeting to consider ratification, to be held not less than 10 nor more than 60 days after the summary and notice are mailed. The budget is ratified unless at that meeting a majority of all the lot owners in the association, or any larger vote specified in the declaration, rejects it; if it is rejected, the budget last ratified continues until the lot owners ratify a later one.';

export const MEETINGS_FL =
  'If this is a homeowners\' association governed by Florida Statutes chapter 720, §720.303(2)(a) and (b) require its board meetings to be open to all members, except meetings with the association\'s attorney about proposed or pending litigation and meetings about personnel matters, and give members the right to attend and to speak on all designated agenda items. Under §720.303(2)(c)1, the bylaws are deemed to require that notice of each board meeting, identifying the agenda items, be posted in a conspicuous place in the community at least 48 hours before the meeting or else mailed or delivered to each member at least 7 days before it, except in an emergency. Under §720.303(4)(a)6 and (5)(a), the minutes of all meetings of the board are official records that must be made available to a parcel owner for inspection or photocopying within 10 business days after the board receives a written request.';

export const RESERVES_CA =
  'Under California Civil Code §5550(a), the board must have a reserve study done at least once every three years, with a visual inspection of the major components the association must maintain, and must review it every year; under §5550(b) the study includes the components, their remaining useful life, the cost of replacing them and a reserve funding plan. Under §5300(a) and (b), the association must distribute an annual budget report 30 to 90 days before the end of its fiscal year, including a pro forma operating budget, a summary of the reserves and of the reserve funding plan, and the full reserve plan must be given to any member who asks.';

export const ASSESSMENT_FL =
  'If this is a homeowners\' association governed by Florida Statutes chapter 720, §720.303(2)(c)2 provides that an assessment may not be levied at a board meeting unless the notice of the meeting includes a statement that assessments will be considered and the nature of the assessments, and that written notice of any meeting at which special assessments will be considered must be mailed, delivered or electronically transmitted to the members and parcel owners and posted conspicuously on the property not less than 14 days before the meeting.';

export const RESERVES_FL =
  'If this is a homeowners\' association governed by Florida Statutes chapter 720, §720.303(6)(a) requires an annual budget showing the estimated revenues and expenses, and a copy of it, or written notice that a copy is available on request at no charge, must be provided to each member. Under §720.303(6)(b) and (d), reserve accounts for capital expenditures and deferred maintenance are part of the budget only once a majority of the total voting interests has approved providing for them; after that, §720.303(6)(e) requires the amount to be computed by a formula based on the estimated remaining useful life and replacement cost of each reserve item, and under §720.303(6)(f) the members may, by majority vote at a meeting at which a quorum is present, provide for no reserves or less reserves for a single budget year. Under §720.303(6)(c)1, if the budget does not provide for such reserve accounts and the association is responsible for capital improvements that may result in a special assessment, the annual financial report must carry a conspicuous statement that the budget does not provide for fully funded reserve accounts.';

// 佛州 Fla. Stat. §720.306(2)、(5)、(8)(a)、(9)(a)（2026-12-18 读自 leg.state.fl.us，2026 年版）。只管 chapter 720 的 HOA；公寓的选举在 chapter 718，没读。
// 佛州 Fla. Stat. §720.306(1)(h)1、2（2026-12-18 读自 leg.state.fl.us，2026 年版）。只管 chapter 720 的 HOA；公寓在 chapter 718，没读。
export const RENTAL_FL =
  'If this is a homeowners\' association governed by Florida Statutes chapter 720, §720.306(1)(h)1 provides that a governing document or amendment enacted after July 1, 2021 that prohibits or regulates rental agreements applies only to a parcel owner who acquires title after its effective date, or who consents to it. Under §720.306(1)(h)2, an association may still prohibit or regulate rental agreements for a term of less than 6 months, and may prohibit renting a parcel more than three times in a calendar year, and those amendments apply to all parcel owners.';

// 德州 Property Code §209.00593(a)(a-1)(a-3)、§209.0056(a)(a-1)（2026-12-18 读自 statutes.capitol.texas.gov）。§209.00593 不适用于开发期内的任命。
export const ELECTION_TX =
  'If this association is a property owners\' association governed by Texas Property Code chapter 209, §209.00593(a) provides that, notwithstanding any provision in a dedicatory instrument, any board member whose term has expired must be elected by owners who are members of the association; the board may appoint a member only to fill a vacancy, for the remainder of the unexpired term. Under §209.00593(a-1), an association of more than 100 lots must, at least 10 days before it sends out ballots for a board election, give members notice soliciting candidates, with instructions and a deadline for asking to be placed on the ballot, and under §209.00593(a-3) each eligible candidate who asked must be named on the ballot. Under §209.0056(a), written notice of an election or vote taken at a meeting of the owners must be given not later than the 10th day or earlier than the 60th day before it; under §209.0056(a-1), for a vote not taken at a meeting, notice must be given not later than the 20th day before the latest date a ballot may be submitted.';

// 德州 Property Code §209.0062(a)(b)(c)（2026-12-18 读自同一页面）：分期付款。只适用于超过 14 个地块的协会。
export const PAYMENT_PLAN_TX =
  'If this association is a property owners\' association of more than 14 lots governed by Texas Property Code chapter 209, §209.0062(a) requires it to adopt reasonable guidelines for an alternative payment schedule by which an owner may make partial payments for delinquent regular or special assessments or any other amount owed, without accruing additional monetary penalties (reasonable costs of administering the plan and interest are not monetary penalties). Under §209.0062(b), the minimum term of a payment plan is three months. Under §209.0062(c), the association is not required to allow a plan that extends more than 18 months from the request, or to enter into a plan with an owner who failed to honor a previous plan in the preceding two years, or more than once in any 12-month period.';

export const ELECTION_FL =
  'If this is a homeowners\' association governed by Florida Statutes chapter 720, §720.306(9)(a) requires elections of directors to be conducted in accordance with the procedures in the governing documents, makes all members eligible to serve on the board except as §720.306(9)(b) provides, and lets a member nominate himself or herself at the meeting where the election is held unless the process allows candidates to be nominated in advance; any challenge to the election process must be commenced within 60 days after the results are announced. Under §720.306(2), the election, if one is required, must be held at or in conjunction with the annual meeting or as the governing documents provide. Under §720.306(5), unless the bylaws provide otherwise, all parcel owners and members must be given actual notice of membership meetings, mailed, delivered or electronically transmitted not less than 14 days before the meeting. Under §720.306(8)(a), a proxy must be dated, state the date, time and place of the meeting it was given for, and be signed, and it is effective only for that meeting.';

export const ELECTION_CA =
  'Under California Civil Code §5115, the association must give general notice of the procedure and deadline for submitting a nomination at least 30 days before the deadline, and at least 30 days before ballots are distributed must give notice of when and where ballots are to be returned, the date, time and place of the meeting at which the ballots will be counted, and the list of all candidates. Under §5105(a)(3), a nomination or election procedure is not reasonable if it disallows any member from nominating themself for the board. Under §5125, if there is a recount or other challenge to the election, the inspector of elections must, on written request, make the ballots available for inspection and review by a member, and under §5145 a member may bring a civil action for a violation of these rules within one year.';

/** 话题 → 州 → 段落。自由写信用；没有的州就不放法条。 */
export const LAW_NOTES = {
  tow: { California: TOW_CA, Florida: TOW_FL, Texas: TOW_TX },
  solar: { California: SOLAR_CA, Texas: SOLAR_TX, Florida: SOLAR_FL },
  assessment_increase: { California: ASSESSMENT_CA, Florida: ASSESSMENT_FL, 'North Carolina': ASSESSMENT_NC },
  records: { California: RECORDS_CA, Washington: RECORDS_WA },
  modification_review: { California: MODIFICATION_CA, Florida: MODIFICATION_FL, Texas: MODIFICATION_TX },
  rental: { California: RENTAL_CA, Florida: RENTAL_FL, Texas: RENTAL_TX },
  election: { California: ELECTION_CA, Florida: ELECTION_FL, Texas: ELECTION_TX },
  reserves: { California: RESERVES_CA, Florida: RESERVES_FL, 'North Carolina': RESERVES_NC },
  open_meetings: { California: MEETINGS_CA, Florida: MEETINGS_FL, Texas: MEETINGS_TX, 'North Carolina': MEETINGS_NC },
};
/** fine_hearing 的段落来自 fine-dispute-states.mjs（各州已核对）（自由写信已于 2026-12-18 撤掉，这条留给以后用到的功能）。 */
export const LAW_TOPICS = [...Object.keys(LAW_NOTES), 'fine_hearing'];
