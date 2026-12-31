// 佛州 HOA（720 章）一条法一张卡（jimmy 2026-12-31 批的计划）。law 是从州参议院官网 2026 版原文里照抄的那几句；结论里每一句都要能在里面或紧邻原文指出来。
// 独栋/联排用 720 章的卡，他明说是 condo 的用 718 章的卡（listen.ts）。由 D:/tmp/premade/gencards.py 生成过一次，以后直接改这里。
import type { Card } from "../listen";

export const FLORIDA: Card[] = [
 {
  "id": "fine-power",
  "about": "Can the association fine at all, including when its own documents do not say it can fine?",
  "need": {},
  "result": "The statute itself says a homeowners association may levy reasonable fines for violations of the declaration, bylaws or reasonable rules; it does not require the documents to grant that power first.",
  "todo": "",
  "cite": "Fla. Stat. 720.305",
  "url": "https://www.flsenate.gov/Laws/Statutes/2026/720.305",
  "law": "(2) An association may levy reasonable fines for violations of the declaration, association bylaws, or reasonable rules of the association.",
  "when": [
   "about_fines"
  ]
 },
 {
  "id": "fine-cap",
  "about": "How much can a fine be, and can a small fine become a lien?",
  "need": {},
  "result": "A fine may not exceed $100 per violation, or $1,000 in total for a continuing one, unless the governing documents provide otherwise. A fine of less than $1,000 may not become a lien on the home.",
  "todo": "",
  "cite": "Fla. Stat. 720.305",
  "url": "https://www.flsenate.gov/Laws/Statutes/2026/720.305",
  "law": "A fine may not exceed $100 per violation against any member or any member’s tenant, guest, or invitee for the failure of the owner of the parcel or its occupant, licensee, or invitee to comply with any provision of the declaration, the association bylaws, or reasonable rules of the association unless otherwise provided in the governing documents. A fine may be levied by the board for each day of a continuing violation, with a single notice and opportunity for hearing, except that the fine may not exceed $1,000 in the aggregate unless otherwise provided in the governing documents. A fine of less than $1,000 may not become a lien against a parcel.",
  "when": [
   "about_fines"
  ]
 },
 {
  "id": "fine-hearing",
  "about": "What has to happen before a fine or suspension can be imposed?",
  "need": {
   "hearing_held": "no"
  },
  "result": "A fine or suspension may not be imposed unless the board first gives at least 14 days' written notice of the right to a hearing, and the hearing is held within 90 days before a committee of at least three members who are not officers, directors, employees or their close relatives.",
  "todo": "Ask that any fine go through that written notice and hearing.",
  "cite": "Fla. Stat. 720.305",
  "url": "https://www.flsenate.gov/Laws/Statutes/2026/720.305",
  "law": "(b) A fine or suspension levied by the board of administration may not be imposed unless the board first provides at least 14 days’ written notice of the parcel owner’s right to a hearing to the parcel owner at his or her designated mailing or e-mail address in the association’s official records and, if applicable, to any occupant, licensee, or invitee of the parcel owner, sought to be fined or suspended. Such hearing must be held within 90 days after issuance of the notice before a committee of at least three members appointed by the board who are not officers, directors, or employees of the association, or the spouse, parent, child, brother, or sister of an officer, director, or employee.",
  "letter": "A fine may not be imposed unless the board first gives at least 14 days' written notice of my right to a hearing before an independent committee (Florida Statutes 720.305(2)(b)). Please confirm that no fine will be imposed or accrue without that notice and hearing.",
  "when": [
   "about_fines"
  ]
 },
 {
  "id": "fine-notice-content",
  "about": "What must the hearing notice contain, and may they attend by phone?",
  "need": {
   "hearing_notice": "yes",
   "hearing_held": "no"
  },
  "result": "The hearing notice must describe the alleged violation, the action required to cure it if any, and the hearing date, place and access information. The owner may attend by telephone or other electronic means.",
  "todo": "Check the notice for each of those items.",
  "cite": "Fla. Stat. 720.305",
  "url": "https://www.flsenate.gov/Laws/Statutes/2026/720.305",
  "law": "The notice must include a description of the alleged violation; the specific action required to cure such violation, if applicable; and the hearing date, location, and access information if held by telephone or other electronic means.",
  "when": [
   "about_fines"
  ]
 },
 {
  "id": "fine-cured",
  "about": "Does fixing the violation stop the fine?",
  "need": {},
  "result": "A violation cured before the hearing, or in the way the written notice says, cannot be fined or suspended for.",
  "todo": "Fix what can be fixed, and send dated photos in writing.",
  "cite": "Fla. Stat. 720.305",
  "url": "https://www.flsenate.gov/Laws/Statutes/2026/720.305",
  "law": "(e) If a violation has been cured before the hearing or in the manner specified in the written notice required in paragraph (b) or paragraph (d), a fine or suspension may not be imposed.",
  "letter": "[What you have fixed, with dates and photos.] Under Florida Statutes 720.305(2)(e), a fine or suspension may not be imposed if the violation is cured before the hearing or in the manner the written notice specifies.",
  "when": [
   "about_fines"
  ]
 },
 {
  "id": "fine-committee-rejects",
  "about": "What if the hearing committee does not agree with the fine?",
  "need": {},
  "result": "If the committee does not approve a proposed fine by majority vote, it may not be imposed.",
  "todo": "",
  "cite": "Fla. Stat. 720.305",
  "url": "https://www.flsenate.gov/Laws/Statutes/2026/720.305",
  "law": "(c) If the committee, by majority vote, does not approve a proposed fine or suspension, the proposed fine or suspension may not be imposed. The role of the committee is limited to determining whether to confirm or reject the fine or suspension levied by the board.",
  "when": [
   "about_fines"
  ]
 },
 {
  "id": "fine-after-approval",
  "about": "What happens after the committee approves a fine: written findings, payment date, cure?",
  "need": {
   "hearing_held": "yes"
  },
  "result": "Within 7 days after the hearing the committee must give written notice of its findings, including any fine approved and how to cure, or the date to pay.",
  "todo": "Ask for the written findings if none came.",
  "cite": "Fla. Stat. 720.305",
  "url": "https://www.flsenate.gov/Laws/Statutes/2026/720.305",
  "law": "(d) Within 7 days after the hearing, the committee shall provide written notice to the parcel owner at his or her designated mailing or e-mail address in the association’s official records and, if applicable, any occupant, licensee, or invitee of the parcel owner, of the committee’s findings related to the violation, including any applicable fines or suspensions that the committee approved or rejected, and how the parcel owner or any occupant, licensee, or invitee of the parcel owner may cure the violation, if applicable, or fulfill a suspension, or the date by which a fine must be paid.",
  "letter": "Please send me the committee's written findings, which Florida Statutes 720.305(2)(d) requires within 7 days after the hearing, including how the violation may be cured or the date by which payment is due.",
  "when": [
   "about_fines"
  ]
 },
 {
  "id": "fine-attorney-fees",
  "about": "Can they add attorney fees to a fine or violation before a decision?",
  "need": {},
  "result": "The date to pay a fine is at least 30 days after the committee's written notice is delivered, and attorney fees may not be awarded against the owner for what the board did before that date.",
  "todo": "",
  "cite": "Fla. Stat. 720.305",
  "url": "https://www.flsenate.gov/Laws/Statutes/2026/720.305",
  "law": "(f) If a violation is not cured and the proposed fine or suspension levied by the board is approved by the committee by a majority vote, the committee must set a date by which the fine must be paid, which date must be at least 30 days after delivery of the written notice required in paragraph (d). Attorney fees and costs may not be awarded against the parcel owner based on actions taken by the board before the date set for the fine to be paid.",
  "when": [
   "about_fines"
  ]
 },
 {
  "id": "fine-no-garbage-holiday",
  "about": "Can they fine for trash cans at the curb or holiday decorations?",
  "need": {},
  "result": "Whatever the documents say, no fine or suspension for trash cans at the curb or end of the driveway within 24 hours before or after collection, or for holiday decorations left longer than allowed unless they stay up more than a week after written notice.",
  "todo": "",
  "cite": "Fla. Stat. 720.305",
  "url": "https://www.flsenate.gov/Laws/Statutes/2026/720.305",
  "law": "(7) Notwithstanding any provision to the contrary in an association’s governing documents, an association may not levy a fine or impose a suspension for any of the following: (a) Leaving garbage receptacles at the curb or end of the driveway within 24 hours before or after the designated garbage collection day or time. (b) Leaving holiday decorations or lights on a structure or other improvement on a parcel longer than indicated in the governing documents, unless such decorations or lights are left up for longer than 1 week after the association provides written notice of the violation to the parcel owner.",
  "when": [
   "about_fines"
  ]
 },
 {
  "id": "suspend-use",
  "about": "Can they stop them using common facilities or take away voting?",
  "need": {},
  "result": "Use of common areas can be suspended for money more than 90 days overdue, and voting can be suspended likewise; neither may block access to and from their own home, including parking.",
  "todo": "",
  "cite": "Fla. Stat. 720.305",
  "url": "https://www.flsenate.gov/Laws/Statutes/2026/720.305",
  "law": "(3) If a member is more than 90 days delinquent in paying any fee, fine, or other monetary obligation due to the association, the association may suspend the rights of the member, or the member’s tenant, guest, or invitee, to use common areas and facilities until the fee, fine, or other monetary obligation is paid in full. This subsection does not apply to that portion of common areas used to provide access or utility services to the parcel. A suspension may not prohibit an owner or tenant of a parcel from having vehicular and pedestrian ingress to and egress from the parcel, including, but not limited to, the right to park.",
  "when": [
   "about_fines"
  ]
 },
 {
  "id": "arc-authority",
  "about": "Does the association have authority over how their home or lot looks or what they build, plant or change?",
  "need": {},
  "result": "The association may control the look, size or place of an improvement only where the declaration or published guidelines it authorizes state or reasonably imply it, and must apply those standards reasonably and equitably to all owners.",
  "todo": "Ask for the exact provision.",
  "cite": "Fla. Stat. 720.3035",
  "url": "https://www.flsenate.gov/Laws/Statutes/2026/720.3035",
  "law": "(1)(a) The authority of an association or any architectural, construction improvement, or other such similar committee of an association to review and approve plans and specifications for the location, size, type, or appearance of any structure or other improvement on a parcel, or to enforce standards for the external appearance of any structure or improvement located on a parcel, shall be permitted only to the extent that the authority is specifically stated or reasonably inferred as to such location, size, type, or appearance in the declaration of covenants or other published guidelines and standards authorized by the declaration of covenants. An association or any architectural, construction improvement, or similar committee of an association must reasonably and equitably apply and enforce on all parcel owners",
  "letter": "Please identify the exact provision of the declaration or published guideline you rely on. Florida Statutes 720.3035(1)(a) limits architectural enforcement to authority stated or reasonably inferred there, applied reasonably and equitably to all owners.",
  "when": [
   "own_change"
  ]
 },
 {
  "id": "arc-denial",
  "about": "What must they give when they refuse an application?",
  "need": {
   "application_denied": "yes"
  },
  "result": "A refusal must be in writing and state the specific rule relied on and the specific part of the proposal that does not conform.",
  "todo": "Ask for that in writing.",
  "cite": "Fla. Stat. 720.3035",
  "url": "https://www.flsenate.gov/Laws/Statutes/2026/720.3035",
  "law": "must provide written notice to the parcel owner stating with specificity the rule or covenant on which the association or committee relied when denying the request or application and the specific aspect or part of the proposed improvement that does not conform to such rule or covenant.",
  "letter": "Florida Statutes 720.3035(4)(a) requires written notice stating with specificity the rule or covenant relied on and the specific part of the proposal that does not conform. Please send me that notice.",
  "when": [
   "own_change"
  ]
 },
 {
  "id": "arc-interior",
  "about": "Can they regulate the inside of the home, or air conditioning equipment that cannot be seen?",
  "need": {},
  "result": "The association may not limit the interior of a structure that cannot be seen from the frontage, a neighbouring lot, common area or golf course.",
  "todo": "",
  "cite": "Fla. Stat. 720.3035",
  "url": "https://www.flsenate.gov/Laws/Statutes/2026/720.3035",
  "law": "1. Limits or places requirements on the interior of a structure that is not visible from the parcel’s frontage or an adjacent parcel, an adjacent common area, or a community golf course.",
  "when": [
   "own_change"
  ]
 },
 {
  "id": "landscaping",
  "about": "Can they ban a plant, tree or landscaping, including for water saving or native plants?",
  "need": {},
  "result": "The documents may not prohibit, or be enforced to prohibit, Florida-friendly landscaping as defined in s. 373.185. Whether a particular plant counts is not settled by this sentence.",
  "todo": "",
  "cite": "Fla. Stat. 720.3075",
  "url": "https://www.flsenate.gov/Laws/Statutes/2026/720.3075",
  "law": "(b) Homeowners’ association documents, including declarations of covenants, articles of incorporation, or bylaws, may not prohibit or be enforced so as to prohibit any property owner from implementing Florida-friendly landscaping, as defined in s. 373.185 , on his or her land or create any requirement or limitation in conflict with any provision of part II of chapter 373 or a water shortage order, other order, consumptive use permit, or rule adopted or issued pursuant to part II of chapter 373.",
  "when": [
   "own_change"
  ]
 },
 {
  "id": "flags",
  "about": "Can they stop them flying a flag or putting up a flagpole?",
  "need": {},
  "result": "An owner may display up to two portable flags of the listed kinds, no larger than 4.5 by 6 feet, and may put up a flagpole of up to 20 feet that does not block intersection sightlines or sit on an easement, whatever the documents say.",
  "todo": "",
  "cite": "Fla. Stat. 720.304",
  "url": "https://www.flsenate.gov/Laws/Statutes/2026/720.304",
  "law": "(2)(a) If any covenant, restriction, bylaw, rule, or requirement of an association prohibits a homeowner from displaying flags permitted under this paragraph, the homeowner may still display in a respectful manner up to two of the following portable, removable flags, not larger than 4 1 / 2 feet by 6 feet: 1. The United States flag."
 },
 {
  "id": "records-right",
  "about": "Can they see the association’s records, contracts or finances, and how?",
  "need": {},
  "result": "Official records must be available within 10 business days after the board or its designee receives a written request.",
  "todo": "Send a written request naming the records, by certified mail with return receipt.",
  "cite": "Fla. Stat. 720.303",
  "url": "https://www.flsenate.gov/Laws/Statutes/2026/720.303",
  "law": "Unless otherwise provided by law or the governing documents of the association, the official records must be maintained within this state for at least 7 years and be made available to a parcel owner for inspection or photocopying within 45 miles of the community or within the county in which the association is located within 10 business days after receipt by the board or its designee of a written request from the parcel owner.",
  "letter": "Under Florida Statutes 720.303(5), I request to inspect and copy these official records: [which records, what period]. Please make them available within 10 business days of receiving this request.",
  "when": [
   "wants_records"
  ]
 },
 {
  "id": "records-no-reason",
  "about": "Can they demand a reason before showing records, or charge fees?",
  "need": {},
  "result": "The association may not require a proper purpose or any reason, and the owner may photograph or scan records with their own device at no fee.",
  "todo": "",
  "cite": "Fla. Stat. 720.303",
  "url": "https://www.flsenate.gov/Laws/Statutes/2026/720.303",
  "law": "but may not require a parcel owner to demonstrate any proper purpose for the inspection, state any reason for the inspection, or limit a parcel owner’s right to inspect records to less than one 8-hour business day per month.",
  "when": [
   "wants_records"
  ]
 },
 {
  "id": "records-penalty",
  "about": "What can they do when records are not provided in time?",
  "need": {
   "records_requested": "yes"
  },
  "result": "After 10 business days, a member denied access may claim actual damages or minimum damages of $50 per calendar day up to 10 days for willful failure; a request sent by certified mail with return receipt creates a presumption it was willful.",
  "todo": "",
  "cite": "Fla. Stat. 720.303",
  "url": "https://www.flsenate.gov/Laws/Statutes/2026/720.303",
  "law": "(b) The failure of an association to provide access to the records within 10 business days after receipt of a written request submitted by certified mail, return receipt requested, creates a rebuttable presumption that the association willfully failed to comply with this subsection. (c) A member denied access to official records is entitled to the actual damages or minimum damages for the association’s willful failure to comply with this subsection. The minimum damages are to be $50 per calendar day up to 10 days, the calculation to begin on the 11th business day after receipt of the written request.",
  "letter": "A member denied access is entitled to actual damages, or minimum damages of $50 per calendar day up to 10 days, for a willful failure (Florida Statutes 720.303(5)).",
  "when": [
   "wants_records"
  ]
 },
 {
  "id": "dues-interest",
  "about": "What interest and late fees can be charged on unpaid assessments?",
  "need": {},
  "result": "Interest runs from the due date until paid at the rate in the declaration or bylaws, or 18 percent a year simple if none, never compound; a late fee only if the documents provide it, up to the greater of $25 or 5 percent of the installment.",
  "todo": "",
  "cite": "Fla. Stat. 720.3085",
  "url": "https://www.flsenate.gov/Laws/Statutes/2026/720.3085",
  "law": "(3) Assessments and installments on assessments that are not paid when due bear interest from the due date until paid at the rate provided in the declaration of covenants or the bylaws of the association, which rate may not exceed the rate allowed by law. If no rate is provided in the declaration or bylaws, simple interest accrues at the rate of 18 percent per year. Notwithstanding the declaration or bylaws, compound interest may not accrue on assessments and installments on assessments that are not paid when due. (a) If the declaration or bylaws so provide, the association may also charge an administrative late fee not to exceed the greater of $25 or 5 percent of the amount of each installment that is paid past the due date.",
  "when": [
   "owes_money"
  ]
 },
 {
  "id": "dues-payment-order",
  "about": "How is a payment applied to what they owe?",
  "need": {},
  "result": "Payments go first to interest, then late fees, then collection costs and attorney fees, then the assessment, whatever is written on the check.",
  "todo": "",
  "cite": "Fla. Stat. 720.3085",
  "url": "https://www.flsenate.gov/Laws/Statutes/2026/720.3085",
  "law": "(b) Any payment received by an association and accepted shall be applied first to any interest accrued, then to any administrative late fee, then to any costs and reasonable attorney fees incurred in collection, and then to the delinquent assessment.",
  "when": [
   "owes_money"
  ]
 },
 {
  "id": "dues-attorney-fees",
  "about": "Can they charge attorney fees for collecting overdue assessments?",
  "need": {},
  "result": "Attorney fees on a past due assessment cannot be required without first a written notice of late assessment giving a chance to pay without those fees.",
  "todo": "Ask for the date and copy of that notice.",
  "cite": "Fla. Stat. 720.3085",
  "url": "https://www.flsenate.gov/Laws/Statutes/2026/720.3085",
  "law": "(d) An association may not require payment of attorney fees related to a past due assessment without first delivering a written notice of late assessment to the parcel owner which specifies the amount owed the association and provides the parcel owner an opportunity to pay the amount owed without the assessment of attorney fees.",
  "letter": "Under Florida Statutes 720.3085(3)(d), attorney fees may not be required without a prior written notice of late assessment. Please send me a copy and the date it was mailed, with an itemized statement of my account.",
  "when": [
   "owes_money"
  ]
 },
 {
  "id": "lien-notice",
  "about": "What must happen before they record a lien for unpaid assessments?",
  "need": {
   "lien_recorded": "no"
  },
  "result": "No lien may be recorded without a written demand giving 45 days to pay, sent by registered or certified mail with return receipt and by first-class mail.",
  "todo": "Count 45 days and check both mailings.",
  "cite": "Fla. Stat. 720.3085",
  "url": "https://www.flsenate.gov/Laws/Statutes/2026/720.3085",
  "law": "(4) A homeowners’ association may not file a record of lien against a parcel for unpaid assessments unless a written notice or demand for past due assessments as well as any other amounts owed to the association pursuant to its governing documents has been made by the association. The written notice or demand must: (a) Provide the owner with 45 days following the date the notice is deposited in the mail to make payment for all amounts due, including, but not limited to, any attorney’s fees and actual costs associated with the preparation and delivery of the written demand.",
  "letter": "Please send an itemized statement. Under Florida Statutes 720.3085(4), a lien may not be recorded without a written demand giving 45 days to pay, sent by registered or certified mail and by first-class mail.",
  "when": [
   "owes_money"
  ]
 },
 {
  "id": "foreclosure-notice",
  "about": "What must happen before they foreclose?",
  "need": {
   "lien_recorded": "yes"
  },
  "result": "A foreclosure action may not be brought until 45 days after notice of intent to foreclose.",
  "todo": "Get a payoff statement and see a lawyer before the 45 days end.",
  "cite": "Fla. Stat. 720.3085",
  "url": "https://www.flsenate.gov/Laws/Statutes/2026/720.3085",
  "law": "The action to foreclose the lien may not be brought until 45 days after the parcel owner has been provided notice of the association’s intent to foreclose and collect the unpaid amount.",
  "when": [
   "owes_money"
  ]
 },
 {
  "id": "board-meeting-open",
  "about": "May owners attend and speak at board meetings?",
  "need": {},
  "result": "Members may attend all board meetings and speak on all designated items, apart from attorney meetings on litigation and personnel meetings.",
  "todo": "",
  "cite": "Fla. Stat. 720.303",
  "url": "https://www.flsenate.gov/Laws/Statutes/2026/720.303",
  "law": "(b) Members have the right to attend all meetings of the board. The right to attend such meetings includes the right to speak at such meetings with reference to all designated items."
 },
 {
  "id": "board-meeting-notice",
  "about": "What notice and agenda must a board meeting have?",
  "need": {},
  "result": "Board meeting notices must identify agenda items and be posted at least 48 hours ahead (or mailed 7 days ahead), except in an emergency.",
  "todo": "",
  "cite": "Fla. Stat. 720.303",
  "url": "https://www.flsenate.gov/Laws/Statutes/2026/720.303",
  "law": "1. Notices of all board meetings must specifically identify agenda items for the meetings and must be posted in a conspicuous place in the community at least 48 hours in advance of a meeting, except in an emergency."
 },
 {
  "id": "assessment-meeting-notice",
  "about": "What notice is needed before a special assessment or a change to use rules?",
  "need": {},
  "result": "A meeting that will consider special assessments or changes to parcel-use rules needs written notice and posting at least 14 days ahead.",
  "todo": "",
  "cite": "Fla. Stat. 720.303",
  "url": "https://www.flsenate.gov/Laws/Statutes/2026/720.303",
  "law": "Written notice of any meeting at which special assessments will be considered or at which amendments to rules regarding parcel use will be considered must be mailed, delivered, or electronically transmitted to the members and parcel owners and posted conspicuously on the property or broadcast on closed-circuit cable television not less than 14 days before the meeting."
 },
 {
  "id": "agenda-petition",
  "about": "How can owners force the board to take up an item?",
  "need": {},
  "result": "If 20 percent of voting interests petition, the board must put the item on the agenda within 60 days. It has to take it up, not approve it.",
  "todo": "",
  "cite": "Fla. Stat. 720.303",
  "url": "https://www.flsenate.gov/Laws/Statutes/2026/720.303",
  "law": "(d) If 20 percent of the total voting interests petition the board to address an item of business, the board shall at its next regular board meeting or at a special meeting of the board, but not later than 60 days after the receipt of the petition, take the petitioned item up on an agenda.",
  "letter": "The undersigned, holding at least 20 percent of the total voting interests, petition the board to address: [the item] (Florida Statutes 720.303(2)(d))."
 },
 {
  "id": "email-vote",
  "about": "May directors vote by email or by proxy?",
  "need": {},
  "result": "Directors may use e-mail to communicate but may not cast a vote on an association matter by e-mail.",
  "todo": "",
  "cite": "Fla. Stat. 720.303",
  "url": "https://www.flsenate.gov/Laws/Statutes/2026/720.303",
  "law": "(a) Members of the board of administration may use e-mail as a means of communication but may not cast a vote on an association matter via e-mail."
 },
 {
  "id": "member-meeting-speak",
  "about": "May owners speak at membership meetings, and for how long?",
  "need": {},
  "result": "Owners may attend all membership meetings and speak at least 3 minutes on any item, whatever the documents say.",
  "todo": "",
  "cite": "Fla. Stat. 720.306",
  "url": "https://www.flsenate.gov/Laws/Statutes/2026/720.306",
  "law": "(6) RIGHT TO SPEAK. — Members and parcel owners have the right to attend all membership meetings and to speak at any meeting with reference to all items opened for discussion or included on the agenda. Notwithstanding any provision to the contrary in the governing documents or any rules adopted by the board or by the membership, a member and a parcel owner have the right to speak for at least 3 minutes on any item."
 },
 {
  "id": "member-meeting-notice",
  "about": "What notice must a membership meeting have?",
  "need": {},
  "result": "Members must get actual notice of every membership meeting at least 14 days ahead.",
  "todo": "",
  "cite": "Fla. Stat. 720.306",
  "url": "https://www.flsenate.gov/Laws/Statutes/2026/720.306",
  "law": "The association shall give all parcel owners and members actual notice of all membership meetings, which shall be mailed, delivered, or electronically transmitted to the members not less than 14 days prior to the meeting."
 },
 {
  "id": "quorum",
  "about": "What quorum and vote does a members’ meeting need?",
  "need": {},
  "result": "Unless the bylaws set lower, quorum is 30 percent of voting interests; decisions generally need a majority of those present in person or by proxy.",
  "todo": "",
  "cite": "Fla. Stat. 720.306",
  "url": "https://www.flsenate.gov/Laws/Statutes/2026/720.306",
  "law": "(1) QUORUM; AMENDMENTS. — (a) Unless a lower number is provided in the bylaws, the percentage of voting interests required to constitute a quorum at a meeting of the members shall be 30 percent of the total voting interests. Unless otherwise provided in this chapter or in the articles of incorporation or bylaws, decisions that require a vote of the members must be made by the concurrence of at least a majority of the voting interests present, in person or by proxy, at a meeting at which a quorum has been attained."
 },
 {
  "id": "amend-share",
  "about": "What share of owners must approve an amendment to the documents?",
  "need": {},
  "result": "Unless the documents or law provide otherwise, amending a governing document takes two-thirds of the voting interests.",
  "todo": "",
  "cite": "Fla. Stat. 720.306",
  "url": "https://www.flsenate.gov/Laws/Statutes/2026/720.306",
  "law": "(b) Unless otherwise provided in the governing documents or required by law, and other than those matters set forth in paragraph (c), any governing document of an association may be amended by the affirmative vote of two-thirds of the voting interests of the association."
 },
 {
  "id": "election-who-can-run",
  "about": "Who may run for or stay on the board?",
  "need": {},
  "result": "All members may run, except a person delinquent in any money owed on the last day to be nominated, and certain felons.",
  "todo": "",
  "cite": "Fla. Stat. 720.306",
  "url": "https://www.flsenate.gov/Laws/Statutes/2026/720.306",
  "law": "(b) A person who is delinquent in the payment of any fee, fine, or other monetary obligation to the association on the day that he or she could last nominate himself or herself or be nominated for the board may not seek election to the board, and his or her name shall not be listed on the ballot."
 },
 {
  "id": "election-challenge",
  "about": "How and by when can an election be challenged?",
  "need": {},
  "result": "A challenge to an election must be started within 60 days after the results are announced; election disputes go to arbitration or court, not presuit mediation.",
  "todo": "",
  "cite": "Fla. Stat. 720.306",
  "url": "https://www.flsenate.gov/Laws/Statutes/2026/720.306",
  "law": "Any challenge to the election process must be commenced within 60 days after the election results are announced."
 },
 {
  "id": "presuit-mediation",
  "about": "Must there be mediation before a lawsuit, and which disputes does it cover?",
  "need": {},
  "result": "Disputes over use or changes to the lot or common areas, other covenant enforcement, amendments, meetings (not elections) and records access require a presuit mediation demand before court; collection of assessments, fines and fees is not covered.",
  "todo": "",
  "cite": "Fla. Stat. 720.311",
  "url": "https://www.flsenate.gov/Laws/Statutes/2026/720.311",
  "law": "(2)(a) Disputes between an association and a parcel owner regarding use of or changes to the parcel or the common areas and other covenant enforcement disputes, disputes regarding amendments to the association documents, disputes regarding meetings of the board and committees appointed by the board, membership meetings not including election meetings, and access to the official records of the association shall be the subject of a demand for presuit mediation served by an aggrieved party before the dispute is filed in court. Presuit mediation proceedings must be conducted in accordance with the applicable Florida Rules of Civil Procedure, and these proceedings are privileged and confidential to the same extent as court-ordered mediation. Disputes subject to presuit mediation under this section shall not include the collection of any assessment, fine, or other financial obligation, including attorney’s fees and costs, claimed to be due or any action to enforce a prior mediation settlement agreement between the parties."
 },
 {
  "id": "common-areas",
  "about": "Do they have a right to use common areas, gather there or invite candidates?",
  "need": {},
  "result": "Common areas must be available to owners and guests for their intended use under reasonable rules; the association may not unreasonably restrict peaceable assembly or inviting officials and candidates to speak there.",
  "todo": "",
  "cite": "Fla. Stat. 720.304",
  "url": "https://www.flsenate.gov/Laws/Statutes/2026/720.304",
  "law": "(1) All common areas and recreational facilities serving any homeowners’ association shall be available to parcel owners in the homeowners’ association served thereby and their invited guests for the use intended for such common areas and recreational facilities. The entity or entities responsible for the operation of the common areas and recreational facilities may adopt reasonable rules and regulations pertaining to the use of such common areas and recreational facilities. No entity or entities shall unreasonably restrict any parcel owner’s right to peaceably assemble or right to invite public officers or candidates for public office to appear and speak in common areas and recreational facilities."
 },
 {
  "id": "member-can-sue",
  "about": "Can an owner sue the association, a director or a neighbour for breaking the rules or the law?",
  "need": {},
  "result": "A member may sue the association, another member, a director or officer who willfully and knowingly fails to comply, or tenants and guests, for failing to comply with chapter 720, the governing documents or rules; the prevailing party recovers reasonable attorney fees.",
  "todo": "",
  "cite": "Fla. Stat. 720.305",
  "url": "https://www.flsenate.gov/Laws/Statutes/2026/720.305",
  "law": "(1) Each member and the member’s tenants, guests, and invitees, and each association, are governed by, and must comply with, this chapter, the governing documents of the community, and the rules of the association. Actions at law or in equity, or both, to redress alleged failure or refusal to comply with these provisions may be brought by the association or by any member against: (a) The association; (b) A member; (c) Any director or officer of an association who willfully and knowingly fails to comply with these provisions; and (d) Any tenants, guests, or invitees occupying a parcel or using the common areas."
 },
 {
  "id": "fidelity",
  "about": "Must the association insure against theft by whoever handles its money?",
  "need": {},
  "result": "The association must carry fidelity insurance or a bond covering everyone who controls its funds, unless a majority of voting interests present waives it each year.",
  "todo": "",
  "cite": "Fla. Stat. 720.3033",
  "url": "https://www.flsenate.gov/Laws/Statutes/2026/720.3033",
  "law": "(5) The association shall maintain insurance or a fidelity bond for all persons who control or disburse funds of the association."
 },
 {
  "id": "c-fine",
  "about": "Condo fines",
  "need": {},
  "result": "A condominium association may levy reasonable fines for breaking the declaration, bylaws or reasonable rules; no more than $100 per violation or $1,000 in total, and a fine can never become a lien on the unit.",
  "todo": "",
  "cite": "Fla. Stat. 718.303",
  "url": "https://www.flsenate.gov/Laws/Statutes/2026/718.303",
  "law": "The association may levy reasonable fines for the failure of the owner of the unit or its occupant, licensee, or invitee to comply with any provision of the declaration, the association bylaws, or reasonable rules of the association. A fine may not become a lien against a unit. A fine may be levied by the board on the basis of each day of a continuing violation, with a single notice and opportunity for hearing before a committee as provided in paragraph (b). However, the fine may not exceed $100 per violation, or $1,000 in the aggregate.",
  "when": [
   "about_fines"
  ]
 },
 {
  "id": "c-fine-hearing",
  "about": "Condo fine hearing",
  "need": {
   "hearing_held": "no"
  },
  "result": "A condominium fine or suspension needs at least 14 days' written notice and a chance for a hearing before a committee of at least three people who are not officers, directors, employees or their close relatives; if the committee does not approve it, it cannot be imposed.",
  "todo": "",
  "cite": "Fla. Stat. 718.303",
  "url": "https://www.flsenate.gov/Laws/Statutes/2026/718.303",
  "law": "(b) A fine or suspension levied by the board of administration may not be imposed unless the board first provides at least 14 days’ written notice to the unit owner and, if applicable, any tenant, licensee, or invitee of the unit owner sought to be fined or suspended, and an opportunity for a hearing before a committee of at least three members appointed by the board who are not officers, directors, or employees of the association, or the spouse, parent, child, brother, or sister of an officer, director, or employee. The role of the committee is limited to determining whether to confirm or reject the fine or suspension levied by the board. If the committee does not approve the proposed fine or suspension by majority vote, the fine or suspension may not be imposed.",
  "when": [
   "about_fines"
  ],
  "letter": "A fine may not be imposed unless the board first provides at least 14 days' written notice and an opportunity for a hearing before an independent committee (Florida Statutes 718.303(3)(b)). Please confirm no fine will be imposed without it."
 },
 {
  "id": "c-fine-payment",
  "about": "Condo fine payment date",
  "need": {
   "hearing_held": "yes"
  },
  "result": "A condominium fine approved by the committee is due 5 days after notice of the approved fine is given to the owner.",
  "todo": "",
  "cite": "Fla. Stat. 718.303",
  "url": "https://www.flsenate.gov/Laws/Statutes/2026/718.303",
  "law": "If the proposed fine or suspension is approved by the committee, the fine payment is due 5 days after notice of the approved fine is provided to the unit owner",
  "when": [
   "about_fines"
  ]
 },
 {
  "id": "c-records",
  "about": "Condo records",
  "need": {},
  "result": "Condominium records must be available to a unit owner within 10 working days after the board or its designee receives a written request.",
  "todo": "",
  "cite": "Fla. Stat. 718.111",
  "url": "https://www.flsenate.gov/Laws/Statutes/2026/718.111",
  "law": "The records of the association shall be made available to a unit owner within 45 miles of the condominium property or within the county in which the condominium property is located within 10 working days after receipt of a written request by the board or its designee.",
  "when": [
   "wants_records"
  ],
  "letter": "Under Florida Statutes 718.111(12), I request to inspect and copy these official records: [which records, what period], within 10 working days."
 },
 {
  "id": "c-records-penalty",
  "about": "Condo records penalty",
  "need": {},
  "result": "The association may not require any purpose or reason. After 10 working days a denied owner may claim actual damages, or $50 a day for up to 10 days for willful failure.",
  "todo": "",
  "cite": "Fla. Stat. 718.111",
  "url": "https://www.flsenate.gov/Laws/Statutes/2026/718.111",
  "law": "but may not require a member to demonstrate any purpose or state any reason for the inspection. The failure of an association to provide the records within 10 working days after receipt of a written request creates a rebuttable presumption that the association willfully failed to comply with this paragraph. A unit owner who is denied access to official records is entitled to the actual damages or minimum damages for the association’s willful failure to comply. Minimum damages are $50 per calendar day for up to 10 days, beginning on the 11th working day after receipt of the written request.",
  "when": [
   "wants_records"
  ]
 },
 {
  "id": "c-interest",
  "about": "Condo late charges",
  "need": {},
  "result": "Unpaid condo assessments bear interest at the declaration rate (18 percent a year if none) from the due date until paid; a late fee only if the declaration or bylaws provide it, up to the greater of $25 or 5 percent. Payments go to interest, late fee, collection costs and fees, then the assessment.",
  "todo": "",
  "cite": "Fla. Stat. 718.116",
  "url": "https://www.flsenate.gov/Laws/Statutes/2026/718.116",
  "law": "(3) Assessments and installments on assessments which are not paid when due bear interest at the rate provided in the declaration, from the due date until paid. The rate may not exceed the rate allowed by law, and, if no rate is provided in the declaration, interest accrues at the rate of 18 percent per year. If provided by the declaration or bylaws, the association may, in addition to such interest, charge an administrative late fee of up to the greater of $25 or 5 percent of each delinquent installment for which the payment is late. Any payment received by an association must be applied first to any interest accrued by the association, then to any administrative late fee, then to any costs and reasonable attorney fees incurred in collection, and then to the delinquent assessment.",
  "when": [
   "owes_money"
  ]
 },
 {
  "id": "c-foreclosure",
  "about": "Condo foreclosure",
  "need": {},
  "result": "No condo foreclosure judgment may be entered until at least 45 days after written notice of intent to foreclose.",
  "todo": "",
  "cite": "Fla. Stat. 718.116",
  "url": "https://www.flsenate.gov/Laws/Statutes/2026/718.116",
  "law": "No foreclosure judgment may be entered until at least 45 days after the association gives written notice to the unit owner of its intention to foreclose its lien to collect the unpaid assessments.",
  "when": [
   "owes_money"
  ]
 },
 {
  "id": "c-board-meetings",
  "about": "Condo board meetings",
  "need": {},
  "result": "A residential condo board of more than 10 units must meet at least quarterly and take members' questions at least four times a year; meetings with a quorum are open to owners, who may record them; directors may not vote by e-mail.",
  "todo": "",
  "cite": "Fla. Stat. 718.112",
  "url": "https://www.flsenate.gov/Laws/Statutes/2026/718.112",
  "law": "(c) Board of administration meetings. — In a residential condominium association of more than 10 units, the board of administration shall meet at least once each quarter. At least four times each year, the meeting agenda must include an opportunity for members to ask questions of the board. Meetings of the board of administration at which a quorum of the members is present are open to all unit owners. Members of the board of administration may use e-mail as a means of communication but may not cast a vote on an association matter via e-mail."
 },
 {
  "id": "c-assessment-notice",
  "about": "Condo assessment meeting",
  "need": {},
  "result": "Notice of a meeting that will consider regular or special assessments must say so and give the estimated cost and purpose.",
  "todo": "",
  "cite": "Fla. Stat. 718.112",
  "url": "https://www.flsenate.gov/Laws/Statutes/2026/718.112",
  "law": "Notice of any meeting in which regular or special assessments against unit owners are to be considered must specifically state that assessments will be considered and provide the estimated cost and description of the purposes for such assessments."
 },
 {
  "id": "c-budget",
  "about": "Condo budget meeting",
  "need": {},
  "result": "Each owner must get notice of the budget meeting and a copy of the proposed budget at least 14 days before it.",
  "todo": "",
  "cite": "Fla. Stat. 718.112",
  "url": "https://www.flsenate.gov/Laws/Statutes/2026/718.112",
  "law": "At least 14 days before such a meeting, the board shall hand deliver to each unit owner, mail to each unit owner at the address last furnished to the association by the unit owner, or electronically transmit to the location furnished by the unit owner for that purpose a notice of such meeting and a copy of the proposed annual budget."
 },
 {
  "id": "c-recall",
  "about": "Condo recall",
  "need": {},
  "result": "Any condo director can be removed with or without cause by a majority of all voting interests, by vote or written agreement; 10 percent can call the recall meeting.",
  "todo": "",
  "cite": "Fla. Stat. 718.112",
  "url": "https://www.flsenate.gov/Laws/Statutes/2026/718.112",
  "law": "(l) Recall of board members. — Subject to s. 718.301 , any member of the board of administration may be recalled and removed from office with or without cause by the vote or agreement in writing by a majority of all the voting interests. A special meeting of the unit owners to recall a member or members of the board of administration may be called by 10 percent of the voting interests giving notice of the meeting as required for a meeting of unit owners, and the notice shall state the purpose of the meeting."
 },
 {
  "id": "c-developer",
  "about": "Condo turnover",
  "need": {},
  "result": "Once owners other than the developer hold 15 percent of units they elect at least a third of the condo board, and a majority at the latest three years after half, or three months after 90 percent, of units are sold.",
  "todo": "",
  "cite": "Fla. Stat. 718.301",
  "url": "https://www.flsenate.gov/Laws/Statutes/2026/718.301",
  "law": "(1) If unit owners other than the developer own 15 percent or more of the units in a condominium that will be operated ultimately by an association, the unit owners other than the developer are entitled to elect at least one-third of the members of the board of administration of the association. Unit owners other than the developer are entitled to elect at least a majority of the members of the board of administration of an association, upon the first to occur of any of the following events: (a) Three years after 50 percent of the units that will be operated ultimately by the association have been conveyed to purchasers;"
 },
 {
  "id": "c-alterations",
  "about": "Condo common element changes",
  "need": {},
  "result": "Material alterations of common elements need the approval procedure in the declaration, or 75 percent of all voting interests if it has none.",
  "todo": "",
  "cite": "Fla. Stat. 718.113",
  "url": "https://www.flsenate.gov/Laws/Statutes/2026/718.113",
  "law": "(2)(a) Except as otherwise provided in this section, there shall be no material alteration or substantial additions to the common elements or to real property which is association property, except in a manner provided in the declaration as originally recorded or as amended under the procedures provided therein. If the declaration as originally recorded or as amended under the procedures provided therein does not specify the procedure for approval of material alterations or substantial additions, 75 percent of the total voting interests of the association must approve the alterations or additions before the material alterations or substantial additions are commenced."
 },
 {
  "id": "c-reserve-study",
  "about": "Condo reserve study",
  "need": {},
  "result": "A residential condo needs a structural integrity reserve study at least every 10 years for each building three habitable stories or higher.",
  "todo": "",
  "cite": "Fla. Stat. 718.112",
  "url": "https://www.flsenate.gov/Laws/Statutes/2026/718.112",
  "law": "1. A residential condominium association must have a structural integrity reserve study completed at least every 10 years after the condominium’s creation for each building on the condominium property that is three habitable stories or higher in height"
 },
 {
  "id": "c-lawsuit",
  "about": "Condo suits",
  "need": {},
  "result": "An owner may sue the association, another owner or a director who willfully and knowingly fails to comply with chapter 718, the declaration or bylaws; the prevailing party recovers reasonable attorney fees.",
  "todo": "",
  "cite": "Fla. Stat. 718.303",
  "url": "https://www.flsenate.gov/Laws/Statutes/2026/718.303",
  "law": "(1) Each unit owner, tenant and other invitee, and association is governed by, and must comply with the provisions of, this chapter, the declaration, the documents creating the association, and the association bylaws which are expressly incorporated into any lease of a unit. Actions at law or in equity, or both, for failure to comply with these provisions may be brought by the association or by a unit owner against: (a) The association. (b) A unit owner. (c) Directors designated by the developer, for actions taken by them before control of the association is assumed by unit owners other than the developer. (d) Any director who willfully and knowingly fails to comply with these provisions. (e) Any tenant leasing a unit, and any other invitee occupying a unit. The prevailing party in any such action or in any action in which the purchaser claims a right of voidability based upon contractual provisions as required in s. 718.503 (1)(a) is entitled to recover reasonable attorney fees."
 },
 {
  "id": "turnover",
  "about": "HOA turnover",
  "need": {},
  "result": "In an HOA, owners elect a majority of the board at the earliest of: three months after 90 percent of parcels are sold, an event in the documents, the developer abandoning the community, a developer bankruptcy filing and other listed events.",
  "todo": "",
  "cite": "Fla. Stat. 720.307",
  "url": "https://www.flsenate.gov/Laws/Statutes/2026/720.307",
  "law": "(1) Members other than the developer are entitled to elect at least a majority of the members of the board of directors of the homeowners’ association when the earlier of the following events occurs: (a) Three months after 90 percent of the parcels in all phases of the community that will ultimately be operated by the homeowners’ association have been conveyed to members other than the developer; (b) Such other percentage of the parcels has been conveyed to members, or such other date or event has occurred, as is set forth in the governing documents in order to comply with the requirements of any governmentally chartered entity with regard to the mortgage financing of parcels; (c) Upon the developer abandoning or deserting its responsibility to maintain and complete the amenities or infrastructure as disclosed in the governing documents. There is a rebuttable presumption that the developer has abandoned and deserted the property if the developer has unpaid assessments or guaranteed amounts under s. 720.308 for a period of more than 2 years; (d) Upon the developer filing a petition"
 },
 {
  "id": "recall",
  "about": "HOA recall",
  "need": {},
  "result": "Any HOA director can be removed with or without cause by a majority of all voting interests, whatever the documents say (subject to developer control rules).",
  "todo": "",
  "cite": "Fla. Stat. 720.303",
  "url": "https://www.flsenate.gov/Laws/Statutes/2026/720.303",
  "law": "(10) RECALL OF DIRECTORS. — (a)1. Regardless of any provision to the contrary contained in the governing documents, subject to the provisions of s. 720.307 regarding transition of association control, any member of the board of directors may be recalled and removed from office with or without cause by a majority of the total voting interests."
 },
 {
  "id": "budget-copy",
  "about": "HOA budget",
  "need": {},
  "result": "An HOA must prepare an annual budget with estimated revenue, expenses and surplus or deficit, and give each member a copy or notice that one is free on request.",
  "todo": "",
  "cite": "Fla. Stat. 720.303",
  "url": "https://www.flsenate.gov/Laws/Statutes/2026/720.303",
  "law": "(6) BUDGETS. — (a) The association shall prepare an annual budget that sets out the annual operating expenses. The budget must reflect the estimated revenues and expenses for that year and the estimated surplus or deficit as of the end of the current year. The budget must set out separately all fees or charges paid for by the association for recreational amenities, whether owned by the association, the developer, or another person. The association shall provide each member with a copy of the annual budget or a written notice that a copy of the budget is available upon request at no charge to the member."
 }
];
