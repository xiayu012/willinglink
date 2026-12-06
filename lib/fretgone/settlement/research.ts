import "server-only";

import type { SettlementSource } from "./analysis";

// Default review date for the curated catalog.
const REVIEWED_AT = "2026-12-05T00:00:00.000Z";
type Source = Omit<SettlementSource, "verifiedAt">;
export type SettlementResearchLead = {
  id: string;
  title: string;
  url: string;
  jurisdiction: string;
  retrievedAt: string;
};
export type SettlementResearchStatus = "disabled" | "unsupported" | "failed" | "no_matches" | "matches";

const TEXAS_SOURCES: Source[] = [
  {
    id: "tx_rosenberger_142400783",
    title: "Rosenberger v. Walden Pond Owners Association, No. 14-24-00783-CV (2025)",
    url: "https://search.txcourts.gov/SearchMedia.aspx?MediaVersionID=07613186-4cc3-4002-bc53-f60a09a8c2f3&coa=coa14&DT=Opinion&MediaID=6c341233-4845-4203-b9f7-e51399b76522#page=21",
    kind: "judgment",
    text: "The Texas Fourteenth Court of Appeals affirmed as modified. It credited the condo owner's $21,355.61 roof-leak damages against delinquent assessments, fees and interest, leaving a net recovery for the association. The appellate docket lists en banc reconsideration denied on November 17, 2026 and a Texas Supreme Court petition deadline of January 4, 2027. As checked on December 6, 2026, the review period remained open. Use this as context for separating damage awards from net recovery; keep the amount out of numerical calibration until the later docket is verified.",
  },
  {
    id: "tx_riverwalk_142500299",
    title: "Riverwalk Council of Co-Owners v. Mansour, No. 14-25-00299-CV (2026)",
    url: "https://search.txcourts.gov/SearchMedia.aspx?MediaVersionID=06b14279-44d6-47a2-bd16-3aed787d85fc&coa=coa14&DT=Opinion&MediaID=78944959-0b16-42f3-b688-a6aeaefa1c4b#page=5",
    kind: "judgment",
    text: "The Texas Fourteenth Court of Appeals affirmed a roof-leak judgment requiring repairs and awarding $94,124.24 in undivided actual damages, with fees separate. The claimed losses included prolonged lost rent, testing, and remediation. The court reviewed whether the evidence supported the combined award. The judgment did not assign a repair-only amount. Use it to distinguish documented rental losses from physical repair costs; do not apply the lump sum to a repair-only claim.",
  },
  {
    id: "tx_prop_82_107_112",
    title: "Texas Property Code §§ 82.002, 82.107 and 82.112",
    url: "https://tcss.legis.texas.gov/Docs/PR/htm/PR.82.htm",
    kind: "law",
    text: "Texas condominium law generally assigns upkeep of common elements to the association and upkeep of individual units to their owners, subject to the declaration and statutory exceptions. Section 82.112(d) separately addresses how limited-common-element expenses are assessed. Check the declaration, unit boundaries and applicability under section 82.002, especially for pre-1994 declarations. These provisions are not a general rule for non-condominium HOAs and do not establish damages or a settlement percentage.",
  },
  {
    id: "tx_mosaic_011600414",
    title: "Mosaic Residential North Condominium Association v. 5925 Almeda North Tower, No. 01-16-00414-CV (2018)",
    url: "https://law.justia.com/cases/texas/first-court-of-appeals/2018/01-16-00414-cv.html",
    kind: "judgment",
    text: "The Texas First Court of Appeals affirmed summary judgment in a condominium window-defect and water-intrusion suit brought by an association against construction parties. The appellate court addressed standing, including the difference between common interests and damages that vary by owner. This procedural outcome does not resolve who caused the leaks, who owes repairs under another declaration, or a comparable award.",
  },
];

const MICHIGAN_SOURCES: Source[] = [
  {
    id: "mi_bishop_313239",
    title: "Bishop v. Westchester Place Association, No. 313239 (2014, unpublished)",
    url: "https://www.courts.michigan.gov/siteassets/case-documents/uploads/opinions/final/coa/20140715_c313239_57_313239.opn.pdf#page=1",
    kind: "judgment",
    text: "After ice dams caused roof and attic leaks, the owner hired a contractor without permission. Case evaluation resolved the association's duty to reimburse the disputed repairs, which cost approximately $2,600. On a separate bylaw enforcement counterclaim the appeals court affirmed $10,801.26 in costs and reasonable attorney fees for the association. The fee award is separate from repair costs and does not establish a comparable damages award or confirmed payment. Check both the maintenance obligation and authority to commission work.",
  },
  {
    id: "mi_hering_187514",
    title: "Hering v. Wildwood Condominium Association, No. 187514 (1997, unpublished)",
    url: "https://www.courts.michigan.gov/siteassets/case-documents/uploads/opinions/final/COA/19970425_C187514%280031%29_187514.OPN.PDF#page=1",
    kind: "judgment",
    text: "A tenant claimed mold damage to furniture after a foundation leak. The appeals court reversed the $1,089.91 trial judgment, which included costs and interest, and directed entry of judgment for the association. The few photographs failed to establish a reasonable basis for valuing the claimed loss. The reversed award is not a compensation benchmark. Seek proportionate valuation evidence for personal property in addition to evidence of visible damage.",
  },
  {
    id: "mi_square_lake_360405",
    title: "Square Lake Hills Association v. Garland, No. 360405 (2023, unpublished)",
    url: "https://www.courts.michigan.gov/siteassets/case-documents/uploads/OPINIONS/FINAL/COA/20230323_C360405_42_360405.OPN.PDF#page=2",
    kind: "judgment",
    text: "The appeals court affirmed summary disposition against a condominium owner's contract and negligence claims concerning a water leak. Speculation about ventilation did not connect it to the damage in that unit, and the record did not support a finding that the earlier leak had been handled negligently. Examine evidence linking the specific maintenance failure to the specific loss, independent of whether preventive work was later performed.",
  },
  {
    id: "mi_mcl_559_169",
    title: "Michigan Compiled Laws § 559.169 — condominium common expenses",
    url: "https://legislature.mi.gov/Laws/MCL?objectName=mcl-559-169",
    kind: "law",
    text: "Michigan condominium law generally assesses limited-common-element repair and replacement expenses against the units to which the element was assigned when the expenses were incurred, subject to the condominium documents. Identify the assigned units and read the master deed and bylaws. A common expense assessment rule does not establish who controls the repairs, caused the loss, or owes consequential damages. Do not apply this condominium provision to an ordinary homeowners association without establishing applicability.",
  },
  {
    id: "mi_mcl_559_160",
    title: "Michigan Compiled Laws § 559.160 — association claims and settlements",
    url: "https://legislature.mi.gov/Laws/MCL?objectName=mcl-559-160",
    kind: "law",
    text: "A condominium association may assert, defend, or settle claims on behalf of all co-owners in connection with common elements. This authority does not establish the merits, release scope, or compensation amount for a particular claim.",
  },
];

const MISSISSIPPI_SOURCES: Source[] = [
  {
    id: "ms_code_89_9_17",
    title: "Mississippi Code § 89-9-17 — condominium declaration and management",
    url: "https://law.justia.com/codes/mississippi/title-89/chapter-9/section-89-9-17/",
    kind: "law",
    text: "The recorded condominium declaration may give the management body responsibility for insurance, common-area maintenance and repair, post-casualty reconstruction costs and access for work. Review the actual declaration, bylaws and applicable insurance policy. The statute identifies matters the declaration may address; it does not by itself allocate every repair or insurance loss to the association.",
  },
  {
    id: "ms_mortera_2023_ca_01297",
    title: "Mortera v. Kona Villa Owners Association, No. 2023-CA-01297-COA (2025)",
    url: "https://www.courts.ms.gov/images/Opinions/CO182969.pdf#page=9",
    kind: "judgment",
    text: "After a water heater in an upstairs unit failed, the Mississippi Court of Appeals reversed summary judgment for the association and remanded. The bylaws placed water heater maintenance on owners, but a dispute remained about whether the association had a separate fiduciary duty to pursue an insurance claim under the policy and its insurance-trustee provisions. Compare maintenance duties, policy coverage and any claims-handling duties separately. The appeal awarded no damages and did not fix a responsibility percentage.",
  },
];

const NEW_JERSEY_SOURCES: Source[] = [
  {
    id: "nj_model_civil_charge_6_12",
    title: "New Jersey Model Civil Jury Charge 6.12 — concurrent causes",
    url: "https://www.njcourts.gov/sites/default/files/charges/6.12.pdf#page=1",
    kind: "jury_instruction",
    text: "In a negligence claim involving concurrent causes, ask whether the alleged negligent conduct actually contributed to the harm and was a substantial factor, alone or with another cause. Separate the original defect from additional loss attributable to delayed maintenance. The notes point to other charges for foreseeability and superseding causes. Use this as an issue-spotting reference when the theory and facts fit; it does not determine fault percentages or ordinary repair obligations.",
  },
  {
    id: "nj_condo_46_8b_14",
    title: "N.J.S.A. 46:8B-14(a) — association maintenance and repair duties",
    url: "https://www.nj.gov/dca/codes/codreg/pdf_regs/46_8B.pdf#page=57",
    kind: "law",
    text: "A condominium association is responsible for maintenance, repair and replacement of common elements. Use the master deed and bylaws to identify the affected element, and distinguish the duty to repair it from causation and liability for loss inside the unit.",
  },
  {
    id: "nj_condo_46_8b_18",
    title: "N.J.S.A. 46:8B-18 — work on common elements",
    url: "https://www.nj.gov/dca/codes/codreg/pdf_regs/46_8B.pdf#page=81",
    kind: "law",
    text: "The statute directs unit owners to arrange work on common elements through the association and its officers. Check notices, access, authorization and the circumstances of any owner-arranged work before treating an invoice as reimbursable.",
  },
  {
    id: "nj_lechler_a1095_16",
    title: "Lechler v. 303 Sunset Avenue Condominium Association, No. A-1095-16T3 (2017, published)",
    url: "https://www.njcourts.gov/system/files/court-opinions/2017/a1095-16.pdf#page=14",
    kind: "judgment",
    text: "The New Jersey Appellate Division recognized a statutory duty to maintain condominium common areas, including identifying and correcting dangerous conditions. The appeal concerned a resident's injury on common stairs. The court reversed the directed verdict and remanded for a new trial after finding sufficient evidence for the jury to consider. Check whether any applicable bylaw limits negligence claims. The opinion did not decide leak-related damages or award an amount.",
  },
];

const UTAH_SOURCES: Source[] = [
  {
    id: "ut_code_57_8_7",
    title: "Utah Code § 57-8-7(7) — condominium maintenance and repair",
    url: "https://le.utah.gov/xcode/Title57/Chapter8/C57-8-S7_1800010120140701.pdf#page=2",
    kind: "law",
    text: "The default assigns condominium common-area maintenance, repair and replacement to the association and unit maintenance, repair and replacement to the unit owner, subject to the declaration and § 57-8-43. Read the declaration and plat to classify the failed component and distinguish the duty to repair it from the question of who pays for resulting damage.",
  },
  {
    id: "ut_code_57_8_43",
    title: "Utah Code § 57-8-43 — condominium insurance",
    url: "https://le.utah.gov/xcode/Title57/Chapter8/C57-8-S43_2014040320140513.pdf",
    kind: "law",
    text: "For a covered loss under both applicable condominium property policies, the association policy generally provides primary coverage. Deductible allocation depends on unit damage and notice. Subsection (9)(j) addresses losses reasonably expected to remain below the association deductible. Compare the policies, deductible notices and covered damage, and distinguish insurance allocation from maintenance duty and fault. Verify the version applicable to the loss and whether this condominium statute governs the community.",
  },
  {
    id: "ut_hoa_advisory_2026_19",
    title: "Utah Office of the HOA Ombudsman, Levine/Canyon Crossing, Advisory Opinion 2026-19",
    url: "https://commerce.utah.gov/wp-content/uploads/2026/05/Advisory-Opinion-2026-19.pdf#page=6",
    kind: "advisory_opinion",
    text: "In a nonjudicial advisory opinion about a broken line serving multiple condominium units, the office separated common-area pipe repair, restoration costs potentially covered by the association policy, and diagnosis costs the owner incurred to protect the unit. It did not treat all invoices as reimbursable or report a court award or settlement. Use it to identify repair scope, coverage and deductible issues in similar Utah condominium claims.",
  },
];

const NEW_YORK_SOURCES: Source[] = [
  {
    id: "ny_gottesman_2015_50570",
    title: "Gottesman v. Graham Apts., Inc., 2015 NY Slip Op 50570(U)",
    url: "https://www.nycourts.gov/reporter/3dseries/2015/2015_50570.htm",
    kind: "judgment",
    text: "In a cooperative apartment water-damage dispute, the Civil Court directed entry of $11,636.80 plus interest and costs against the cooperative. The principal combined rent abatement and contract damages under a proprietary lease. The court denied the personal property claim for lack of valuation evidence and distinguished the losses before and after repairs. The principal is not a comparable condominium repair award; use this decision to check notice, mitigation, and evidence of the value of damaged property.",
  },
  {
    id: "ny_rpp_339_m",
    title: "New York Real Property Law § 339-m — condominium common expenses",
    url: "https://www.nysenate.gov/legislation/laws/RPP/339-M",
    kind: "law",
    text: "Common expenses generally follow each unit's common interest. Special allocation based on exclusive use, availability or control may apply if authorized by the declaration and bylaws. Identify the applicable documents and component before treating an expense as unit-specific. Expense allocation does not on its own determine liability for resulting damage.",
  },
  {
    id: "ny_rpp_339_v",
    title: "New York Real Property Law § 339-v — condominium bylaws",
    url: "https://www.nysenate.gov/legislation/laws/RPP/339-V",
    kind: "law",
    text: "For condominiums covered by Article 9-B, the bylaws address board powers and duties, property operations, common expenses and rules concerning maintenance and use. Check the declaration and bylaws for who must arrange the specific repair and whether they authorize delegating that duty. The statute does not assign every repair to the board or establish a compensation amount.",
  },
  {
    id: "ny_golub_2009_30631",
    title: "Golub v. Board of Managers of Greentree at Murray Hill, 2009 NY Slip Op 30631(U)",
    url: "https://www.nycourts.gov/reporter/pdfs/2009/2009_30631.pdf#page=7",
    kind: "settlement",
    text: "In a later dispute about mediation and fees, the New York trial court recounted a $225,000 partial settlement at a JAMS session involving the condo owner, association and insurers. The later written agreement specifically carved out reimbursement for certain common-area roof and wall repairs, certain hallway water damage claims and fee disputes. The combined settlement does not reveal an association-only payment, a repair-only figure, a fault percentage, or proof of payment. Use this example to check the scope of releases and reserved repair obligations; no comparable compensation amount is established for a single repair claim.",
  },
];

const FLORIDA_SOURCES: Source[] = [
  {
    id: "fl_stat_718_1255",
    title: "Florida Statutes § 718.1255(1) — scope of condominium dispute resolution",
    url: "https://www.flsenate.gov/laws/statutes/2026/718.1255",
    kind: "law",
    text: "This section excludes disputes primarily seeking damages to a unit based on an association's alleged failure to maintain common elements or condominium property from its definition of a dispute. Identify the primary relief sought before relying on this procedure. The exclusion explains why a dismissal in the Florida DBPR arbitration archive may say nothing about liability or damages. Private negotiation remains a distinct process.",
  },
  {
    id: "fl_sji_401_12",
    title: "Florida Standard Jury Instructions in Civil Cases § 401.12 — legal cause",
    url: "https://www-media.floridabar.org/uploads/2026/07/SJI-Civil-07-06-26.pdf#page=81",
    kind: "jury_instruction",
    text: "In a Florida negligence analysis, identify the conduct that caused or substantially contributed to the particular damage. The instructions separately address concurrent and intervening causes. Even when a defect or an earlier leak already existed, check what later conduct contributed to which loss and whether an intervening event was foreseeable. Use the instructions and notes as an analytical reference; determine whether negligence is the relevant theory before applying them.",
  },
  {
    id: "fl_stat_720_305",
    title: "Florida Statutes § 720.305(1) — HOA governing documents and remedies",
    url: "https://www.flsenate.gov/Laws/Statutes/2026/720.305",
    kind: "law",
    text: "For communities governed by Florida's HOA Act, section 720.305(1) permits actions to enforce applicable governing documents and provides for reasonable attorney fees and costs to the prevailing party in such litigation. Identify the specific maintenance covenant and whether the statute applies. A fee entitlement is separate from proving property damage, and neither fees nor damages are automatic consequences of declining a proposal.",
  },
  {
    id: "fl_coconut_key_4d170739",
    title: "Coconut Key Homeowner's Association v. Gonzalez, Nos. 4D17-739 and 17-1749 (2018)",
    url: "https://law.justia.com/cases/florida/fourth-district-court-of-appeal/2018/17-0739.html",
    kind: "judgment",
    text: "In a Florida HOA stormwater dispute, the jury found that the HOA breached its maintenance duties but did not legally cause the homeowner's claimed damage, so it awarded zero compensatory damages. The appeals court upheld an injunction requiring the HOA to address the ongoing drainage problem and held the homeowner was the prevailing party for fees and costs. Separate prospective repairs, past property losses, and litigation fees. The zero award reflects the case-specific finding on causation and is not a market benchmark.",
  },
  {
    id: "fl_stat_718_113",
    title: "Florida Statutes § 718.113(1) — condominium maintenance",
    url: "https://www.flsenate.gov/Laws/Statutes/2026/718.113",
    kind: "law",
    text: "For a condominium, the association generally maintains common elements. The declaration can assign maintenance of particular limited common elements to their users or to the association, with the cost shared as a common expense or among those users. Read the declaration for the specific component and verify the law effective when the events occurred. This condominium provision does not establish the duties of a non-condominium HOA or decide consequential damages.",
  },
  {
    id: "fl_mcllenan_4d20231269",
    title: "Mcllenan v. Cypress Chase North Condominium No. 4 Association, No. 4D2023-1269 (2024)",
    url: "https://4dca.flcourts.gov/content/download/2435456/opinion/Opinion_2023-1269.pdf#page=8",
    kind: "judgment",
    text: "Reversed summary judgment and remanded. Under that declaration and Florida condominium law, the association had to repair damaged common elements even though the leak originated inside an upstairs unit. Disputed facts about damage to the unit remained. This helps distinguish responsibility to repair the common elements from proof of causation and damages. The appellate opinion did not award damages.",
  },
  {
    id: "fl_escadote_3d190500",
    title: "Escadote I Corp. v. Ocean Three Condominium Association, No. 3D19-0500 (2020)",
    url: "https://3dca.flcourts.gov/content/download/676026/opinion/190500_DC05_10072020_103554_i.pdf",
    kind: "judgment",
    text: "Affirmed final judgment for the defendants in a later roof-leak suit. The record included an earlier settlement release covering consequential damage from the continuing leak and independent surveys supporting the association's position. Check the wording of any earlier release and whether later damage was separate. The appellate opinion gives no comparable settlement award for the new claim.",
  },
];

const CALIFORNIA_SOURCES: Source[] = [
  {
    id: "ca_ridley_h052560",
    title: "Ridley v. Rancho Palma Grande Homeowners Association, No. H052560 (2025, published)",
    url: "https://courts.ca.gov/opinion/published-extended-post/2025-09-29/h052560",
    kind: "judgment",
    text: "After flooding in an association-controlled common crawlspace, the Court of Appeal affirmed an injunction requiring supplemental repairs and compensation for specified expenses under the declaration. The court upheld rejection of the exculpation defense given the supported gross-negligence finding and rejected deference on this record of investigation and conduct. Examine what the association knew, investigated and controlled and which additional losses delay caused. The appeal concerned the injunction, not a review of all trial damages or a verified lump-sum payment.",
  },
  {
    id: "ca_ritter_b187840",
    title: "Ritter & Ritter, Inc. Pension & Profit Plan v. Churchill Condominium Association, 166 Cal. App. 4th 103 (2008)",
    url: "https://law.justia.com/cases/california/court-of-appeal/2008/b187840/",
    kind: "judgment",
    text: "In a dispute over unsealed common-area slab penetrations, the jury reported $4,620 in economic loss and allocated responsibility 75 percent to the association and 25 percent to the owners. The court separately ordered the association to pay for fire stopping adjacent to the owners' units, and the Court of Appeal affirmed the judgment. Keep gross economic loss, fault allocation, required remediation and litigation fees separate. The opinion is a useful analogy for separating these categories, with no verified net payment or comparable water-damage amount.",
  },
  {
    id: "ca_civ_4775",
    title:
      "California Civil Code § 4775 (California Department of Real Estate, 2026 compilation)",
    url: "https://dre.ca.gov/files/pdf/relaw/excerpts.pdf#page=258",
    kind: "law",
    text: "Section 4775 sets default responsibilities for common areas, separate interests, and exclusive use common areas, subject to the declaration and applicable exceptions. For appurtenant exclusive use common areas, distinguish owner maintenance from association repair and replacement. The 2026 compilation also addresses restoration of interrupted utility service that begins in common areas and can extend into a unit, with exceptions for declarations and utility-provider obligations. Check when the interruption and loss occurred, the governing declaration and the statutory text then in effect. A duty to restore utility service does not establish compensation for water damage.",
  },
  {
    id: "ca_caci_negligence",
    title:
      "California Judicial Council Civil Jury Instructions (CACI), 2026, Nos. 400, 405 and 430",
    url: "https://courts.ca.gov/system/files/file/judicial_council_of_california_civil_jury_instructions_2026.pdf",
    kind: "jury_instruction",
    text: "The instructions describe negligence elements, plaintiff comparative fault and substantial-factor causation when those issues are applicable. They guide analysis of harm attributable to conduct rather than allocating ordinary maintenance costs or proving that this specific owner was at fault.",
  },
  {
    id: "ca_affan_portofino",
    title: "Affan v. Portofino Cove Homeowners Assn., 189 Cal. App. 4th 930 (2010)",
    url: "https://static.case.law/cal-app-4th/189/html/0930-01.html",
    kind: "judgment",
    outcomeCents: 3_380_000,
    outcomeDescription: "The appellate disposition preserved a $33,800 award for unit remediation and restoration under this declaration and remanded other parts of the judgment. The California Supreme Court denied review.",
    text: "Following repeated sewage backups, the trial court awarded $33,800 for unit remediation and restoration under the declaration's casualty-loss obligation. The appellate disposition preserved that $33,800 finding and reversed and remanded the other parts of the judgment. The amount is preserved damages for documented restoration under those terms, not a settlement, a later remand result, or a market repair estimate. The court also found the record did not support deference to the HOA's maintenance decision.",
  },
  {
    id: "ca_dover_jennison",
    title: "Dover Village Assn. v. Jennison, 191 Cal. App. 4th 123 (2010)",
    url: "https://www.epsten.com/dover-village-assn-v-jennison/",
    kind: "judgment",
    text: "The court affirmed that the association bore the expense of repairing a pipe under the unit because the declaration classified it as common area. The roughly $17,000 figure described in the opinion was attorney fees and court costs, not a property-loss damages award. The opinion applied the governing documents and statutes then in effect.",
  },
  {
    id: "ca_lamden",
    title: "Lamden v. La Jolla Shores Clubdominium Homeowners Assn., 21 Cal. 4th 249 (1999)",
    url: "https://law.justia.com/cases/california/supreme-court/4th/21/249.html",
    kind: "judgment",
    text: "The California Supreme Court reversed the appellate judgment and upheld deference to the HOA board's choice of localized termite treatment given reasonable investigation, good faith and a choice within the board's maintenance discretion. The owner waived damages at trial and sought other relief. This example supports a defense about reasonable maintenance choices; the absence of damages is not a zero-dollar liability award.",
  },
];

const COLORADO_SOURCES: Source[] = [
  {
    id: "co_common_element_upkeep",
    title: "Colorado Revised Statutes §§ 38-33.3-307 and 38-33.3-315 (2024 compilation)",
    url: "https://content.leg.colorado.gov/sites/default/files/images/olls/crs2024-title-38.pdf#page=482",
    kind: "law",
    text: "Where the Colorado Common Interest Ownership Act applies, section 307 ordinarily assigns common-element upkeep to the association and unit upkeep to the owner, subject to the declaration and statutory exceptions. Section 315 separately addresses common expense assessments, including costs associated with limited common elements and allocation under the declaration. Check the applicable statutory version, community type, declaration and exceptions. Maintenance responsibility and assessment allocation are distinct.",
  },
  {
    id: "co_ganun_epic_roof",
    title: "GaNun v. Epic on the Park Owners Association, No. 23CA1667 (Colo. App. Aug. 15, 2024, unpublished)",
    url: "https://law.justia.com/cases/colorado/court-of-appeals/2024/23ca1667.html",
    kind: "judgment",
    text: "The Colorado Court of Appeals affirmed the judgment entered on the jury's verdicts for the HOA in a condominium dispute over allegedly inadequate roof repairs. It remanded for determination of the HOA’s reasonable appellate attorney fees. Use the unpublished decision as a fact-specific defense outcome and fee-risk example. It does not establish a homeowner damages figure or a rule that the HOA is never responsible for roof-related losses.",
  },
];

const OREGON_SOURCES: Source[] = [
  {
    id: "or_meritage_window_settlement",
    title: "Meritage Homeowners’ Association v. Bank of New York Mellon, No. 6:16-cv-00300-MC, ECF No. 491 (D. Or. Nov. 3, 2025)",
    url: "https://www.govinfo.gov/content/pkg/USCOURTS-ord-6_16-cv-00300/pdf/USCOURTS-ord-6_16-cv-00300-11.pdf",
    kind: "settlement",
    text: "In a federal receivership involving window defects and water intrusion in an Oregon planned community, the court approved a negotiated agreement. The HOA’s insurer was to contribute $75,000 and the bank that owned the unit was to contribute $99,000, both for window replacement. The bank also agreed to convey the unit to the HOA and the parties agreed to mutual releases. The order approved the package without adjudicating the cause or extent of all damage. Those payments funded a specific repair with a property transfer and do not establish homeowner damages, proof of payment, a general repair price, or an allocation rule.",
  },
  {
    id: "or_condominium_common_elements",
    title: "ORS 100.540 — Condominium common elements",
    url: "https://www.oregonlegislature.gov/bills_laws/ors/ors100.html",
    kind: "law",
    text: "For condominiums, the association ordinarily maintains, repairs and replaces common elements, and the cost is a common expense, unless the declaration or bylaws provide otherwise. Check component classification and the governing documents. This default does not determine who pays for damage inside a unit.",
  },
  {
    id: "or_planned_community_reserves",
    title: "ORS 94.595 — Planned community reserve accounts and maintenance plans",
    url: "https://www.oregonlegislature.gov/bills_laws/ors/ors094.html",
    kind: "law",
    text: "The planned community statute addresses reserves and maintenance planning for covered common property and property the association is obligated to maintain. Check applicability, exceptions and the governing documents before drawing conclusions about a component or any reimbursement claim.",
  },
  {
    id: "or_comparative_fault",
    title: "ORS 31.600 and 31.605 — Comparative fault",
    url: "https://www.oregonlegislature.gov/bills_laws/ors/ors031.html",
    kind: "law",
    text: "Where comparative fault applies, a claimant can recover if their fault is no greater than the combined fault counted under the statute, with damages reduced in proportion to their fault. This framework concerns recoverable damages and does not set routine maintenance shares or settlement percentages.",
  },
];

const HUD_SOURCES: Source[] = [
  {
    id: "hud_cna_useful_life",
    title: "HUD CNA e-Tool Estimated Useful Life Table, p. 6",
    url: "https://www.hud.gov/sites/documents/eul_for_cna_e_tool.pdf#page=6",
    kind: "valuation",
    text: "HUD's capital needs assessment planning table lists 25 years for balcony or porch wood framing (3.3.2.7.7), 40 years for steel or concrete framing (3.3.2.7.8), 20 years for wood decking (3.3.2.7.9), and 50 years for composite decking (3.3.2.7.10). These are reference lives for identified components. Actual age, condition, and remaining life require independent evidence. The table is not an HOA damages rule.",
  },
  {
    id: "hud_damage_proration",
    title: "HUD Special Claims Processing Guide §5-3(D)(5)",
    url: "https://www.glb.hud.gov/sites/documents/hsg-06-01gc5guid.pdf#page=5",
    kind: "valuation",
    text: "A HUD tenant damage example prorates a premature replacement by remaining life: two years remaining out of five yields two-fifths of replacement cost. This is an estimation analogy for early retirement, not an HOA liability or payment rule.",
  },
];

const WASHINGTON_SOURCES: Source[] = [
  {
    id: "wa_6490360",
    title: "RCW 64.90.360 — applicability to common interest communities",
    url: "https://app.leg.wa.gov/RCW/default.aspx?cite=64.90.360",
    kind: "law",
    text: "Creation date, election, and type of community matter to applicability. Before January 1, 2028, this chapter generally applies to communities created on or after July 1, 2018 and older communities that elected into it, subject to specified exceptions and provisions in RCW 64.90.365. Review the regime applicable to the loss and assessment dates.",
  },
  {
    id: "wa_6490440",
    title: "RCW 64.90.440 — maintenance, repair and replacement",
    url: "https://app.leg.wa.gov/RCW/default.aspx?cite=64.90.440",
    kind: "law",
    text: "When applicable, the association generally maintains, repairs and replaces common elements, including limited common elements, subject to the declaration and statutory exceptions. The owner generally maintains the unit. This section does not itself resolve how all related expenses must be assessed.",
  },
  {
    id: "wa_6490480",
    title: "RCW 64.90.480 — assessments and capital contributions",
    url: "https://app.leg.wa.gov/RCW/default.aspx?cite=64.90.480",
    kind: "law",
    text: "When applicable, common expenses follow common expense liabilities except as provided in this section. The declaration can specify allocation of certain limited common element expenses to assigned units. The section also addresses some damage-related expenses assessable against a particular unit, subject to its conditions.",
  },
  {
    id: "wa_6434328",
    title: "RCW 64.34.328 — upkeep of condominium",
    url: "https://app.leg.wa.gov/RCW/default.aspx?cite=64.34.328",
    kind: "law",
    text: "For condominiums within the legacy statute's scope, the association generally handles common element maintenance, repair and replacement and the owner handles the unit, subject to the declaration and statutory exceptions. Review RCW 64.34.360 separately for expense allocation. The official text lists repeal effective January 1, 2028.",
  },
  {
    id: "wa_6434360",
    title: "RCW 64.34.360 — assessments for common expenses",
    url: "https://app.leg.wa.gov/RCW/default.aspx?cite=64.34.360",
    kind: "law",
    text: "When the legacy chapter applies, the statute generally assigns limited common element expenses to the assigned units unless the declaration provides otherwise. It separately addresses costs that benefit fewer than all units and damage caused by misconduct. Compare the actual declaration language.",
  },
  {
    id: "wa_422015",
    title: "RCW 4.22.015 — comparative fault definition",
    url: "https://app.leg.wa.gov/RCW/default.aspx?cite=4.22.015",
    kind: "law",
    text: "Fault includes negligent or reckless acts or omissions and unreasonable failure to avoid injury or mitigate damages. Legal requirements of causal relation apply to both liability fault and contributory fault. Fault analysis does not by itself determine a settlement payment split.",
  },
  {
    id: "wa_422070",
    title: "RCW 4.22.070 — allocation of fault",
    url: "https://app.leg.wa.gov/RCW/default.aspx?cite=4.22.070",
    kind: "law",
    text: "In an action involving fault of more than one entity, the trier of fact generally determines percentage of total fault attributable to each entity that caused the claimant's damages, subject to statutory provisions and exceptions. Do not assume the provision governs a contractual expense allocation.",
  },
  {
    id: "wa_wpi_civil",
    title: "Washington Courts — civil pattern jury instructions",
    url: "https://www.courts.wa.gov/index.cfm?fa=home.contentDisplay&location=PatternJuryInstructions",
    kind: "jury_instruction",
    text: "The committee provides public access to civil instructions, notes on use and comments through its publisher index. Research the instructions on negligence, proximate cause, comparative fault and the applicable damages theory together with their notes on use. The index is a research aid and does not determine which instructions apply.",
  },
  {
    id: "wa_irongate_867172",
    title: "3710 Irongate v. Judson Plaza Condominium, No. 86717-2-I (2025)",
    url: "https://www.courts.wa.gov/opinions/pdf/867172.pdf",
    kind: "judgment",
    text: "Unpublished and nonbinding. Affirmed the association's summary judgment concerning allocation of a building-wide special assessment. The declaration treated specified limited common element repairs as common expenses; weatherproofing an exclusive-use deck could benefit units below. The project assessment was not homeowner damages or a settlement.",
  },
  {
    id: "wa_pike_834215",
    title:
      "Pike & Virginia v. Pike & Virginia Condominium Association, No. 83421-5-I (2023)",
    url: "https://www.courts.wa.gov/opinions/pdf/834215.pdf",
    kind: "judgment",
    text: "Unpublished and nonbinding. Affirmed dismissal because the particular condominium declaration's water damage exclusion covered the owners' claims. The language and loss categories matter; the opinion provides no comparable payment amount.",
  },
  {
    id: "wa_villas_561448",
    title: "Villas at Harbour Pointe Owners Association v. Mutual of Enumclaw, 154 P.3d 950 (2007)",
    url: "https://law.justia.com/cases/washington/court-of-appeals/2007/154-p3d-950.html",
    kind: "settlement",
    text: "A published Washington opinion reports about $5.7 million in mediation settlements in a 96-unit condominium construction-defect dispute. A separate settlement with the siding subcontractor included a $3.3 million stipulated judgment, a covenant against execution and assignment of insurance claims. The trial court later set $3 million as reasonable, a figure the parties did not challenge on appeal. These amounts reflect building-wide claims involving construction parties and insurance. They do not establish actual payment of the stipulated judgment, homeowner damages, or a comparable per-unit settlement range.",
  },
  {
    id: "wa_bullinger_684469",
    title: "Bullinger v. Lilla, No. 68446-9-I (2014)",
    url: "https://www.courts.wa.gov/opinions/pdf/684469.pdf#page=10",
    kind: "judgment",
    text: "Unpublished and nonbinding. Affirmed $28,700 in damages against a condo seller for failing to disclose existing water intrusion. The estimate represented the unit's projected share of the water intrusion assessment, excluding unrelated work. The case illustrates documenting and isolating an attributable cost. The award was against the seller, not the association, and establishes neither an HOA settlement amount nor a reusable payment percentage.",
  },
  {
    id: "wa_parisien_402673",
    title:
      "Parisien v. Eighty South Jackson Condominium Association, No. 40267-3-III (2025)",
    url: "https://www.courts.wa.gov/opinions/pdf/402673_ord.pdf#page=36",
    kind: "judgment",
    text: "Unpublished and nonbinding. Mixed disposition: among other rulings, reversed summary dismissal of the roof and undersized scupper maintenance claim and affirmed the seller's defense verdict. Washington's Supreme Court denied review. Remand did not establish fault or a final award against the association.",
  },
];

// Court IDs are provider identifiers, not postal abbreviations.
const COURTS: Readonly<Record<string, readonly string[]>> = {
  AL: ["ala", "alacivapp"],
  AK: ["alaska", "alaskactapp"],
  AZ: ["ariz", "arizctapp"],
  AR: ["ark", "arkctapp"],
  CA: ["cal", "calctapp"],
  CO: ["colo", "coloctapp"],
  CT: ["conn", "connappct"],
  DE: ["del", "delch"],
  DC: ["dc"],
  FL: ["fla", "fladistctapp"],
  GA: ["ga", "gactapp"],
  HI: ["haw", "hawapp"],
  ID: ["idaho", "idahoctapp"],
  IL: ["ill", "illappct"],
  IN: ["ind", "indctapp"],
  IA: ["iowa", "iowactapp"],
  KS: ["kan", "kanctapp"],
  KY: ["ky", "kyctapp"],
  LA: ["la", "lactapp"],
  ME: ["me"],
  MD: ["md", "mdctspecapp"],
  MA: ["mass", "massappct"],
  MI: ["mich", "michctapp"],
  MN: ["minn", "minnctapp"],
  MS: ["miss", "missctapp"],
  MO: ["mo", "moctapp"],
  MT: ["mont"],
  NE: ["neb", "nebctapp"],
  NV: ["nev", "nevapp"],
  NH: ["nh"],
  NJ: ["nj", "njsuperctappdiv"],
  NM: ["nm", "nmctapp"],
  NY: ["ny", "nyappdiv"],
  NC: ["nc", "ncctapp"],
  ND: ["nd"],
  OH: ["ohio", "ohioctapp"],
  OK: ["okla", "oklacivapp"],
  OR: ["or", "orctapp"],
  PA: ["pa", "pasuperct", "pacommwct"],
  RI: ["ri"],
  SC: ["sc", "scctapp"],
  SD: ["sd"],
  TN: ["tenn", "tennctapp"],
  TX: ["tex", "texapp"],
  UT: ["utah", "utahctapp"],
  VT: ["vt"],
  VA: ["va", "vactapp"],
  WA: ["wash", "washctapp"],
  WV: ["wva"],
  WI: ["wis", "wisctapp"],
  WY: ["wyo"],
};

function topicQuery(statement: string) {
  // Derive search terms from a fixed vocabulary. Do not send case text to the index.
  const topics: string[] = [];
  if (/\b(?:balcon\w*|deck\w*|rot\w*)\b/i.test(statement)) {
    topics.push("balcony", "deck", "rot");
  }
  if (/\b(?:roof\w*|flashing|shingl\w*|gutter\w*)\b/i.test(statement)) {
    topics.push("roof", "flashing", "waterproofing");
  }
  if (/\b(?:pipe\w*|plumb\w*|sewag\w*|sprinkler\w*|drain\w*)\b/i.test(statement)) {
    topics.push("plumbing", '"supply line"', '"sewer backup"', "drainage");
  }
  if (/\b(?:wall\w*|siding|facade|façade|stucco|window\w*)\b/i.test(statement)) {
    topics.push('"exterior wall"', "siding", "windows");
  }
  if (!topics.length && /\b(?:leak\w*|water|flood\w*|mold)\b/i.test(statement)) {
    topics.push('"water intrusion"', "roof", "leak");
  }
  if (!topics.length && /\b(?:assessment\w*|repair\w*|maintenance)\b/i.test(statement)) {
    topics.push('"limited common element"', "maintenance", "assessment");
  }
  return [
    '("condominium association" OR "homeowners association" OR "common elements")',
    `(${(topics.length ? topics : ['"property damage"', "maintenance", "repair"]).join(" OR ")})`,
  ].join(" AND ");
}

async function courtListenerLeads(
  state: string,
  statement: string
): Promise<{ researchLeads: SettlementResearchLead[]; researchStatus: SettlementResearchStatus }> {
  const token = process.env.COURTLISTENER_API_TOKEN?.trim();
  const courts = Object.hasOwn(COURTS, state) ? COURTS[state] : undefined;
  if (!courts) return { researchLeads: [], researchStatus: "unsupported" };
  if (!token) return { researchLeads: [], researchStatus: "disabled" };

  const url = new URL("https://www.courtlistener.com/api/rest/v4/search/");
  url.searchParams.set("type", "o");
  const courtQuery = courts.map((court) => `court_id:${court}`).join(" OR ");
  url.searchParams.set("q", `${topicQuery(statement)} AND (${courtQuery})`);
  url.searchParams.set("page_size", "5");
  try {
    const response = await fetch(url, {
      headers: { Authorization: `Token ${token}`, Accept: "application/json" },
      signal: AbortSignal.timeout(5_000),
      redirect: "error",
      cache: "no-store",
    });
    if (!response.ok) return { researchLeads: [], researchStatus: "failed" };
    const body = (await response.json()) as { results?: unknown };
    if (!Array.isArray(body.results)) return { researchLeads: [], researchStatus: "failed" };
    const retrievedAt = new Date().toISOString();
    const leads: SettlementResearchLead[] = [];
    for (const item of body.results.slice(0, 5)) {
      if (!item || typeof item !== "object") continue;
      const { absolute_url: path, caseName, court_id: courtId } = item;
      if (
        typeof caseName !== "string" ||
        !caseName.trim() ||
        typeof courtId !== "string" ||
        !courts.includes(courtId) ||
        typeof path !== "string" ||
        path.length > 300
      )
        continue;
      const match = path.match(/^\/opinion\/(\d{1,12})\/[a-z0-9_-]+\/$/i);
      if (!match) continue;
      const id = `courtlistener_lead_${match[1]}`;
      if (leads.some((lead) => lead.id === id)) continue;
      leads.push({
        id,
        title: `Search lead — ${caseName.trim().slice(0, 160)}`,
        url: `https://www.courtlistener.com${path}`,
        jurisdiction: state,
        retrievedAt,
      });
    }
    return { researchLeads: leads, researchStatus: leads.length ? "matches" : "no_matches" };
  } catch {
    return { researchLeads: [], researchStatus: "failed" };
  }
}

export async function researchSettlement(
  state: string,
  statement: string
) {
  const relevantState =
    state.trim().toUpperCase() === "WASHINGTON"
      ? "WA"
      : state.trim().toUpperCase();
  const stateSources: Readonly<Record<string, Source[]>> = {
    WA: WASHINGTON_SOURCES,
    CA: CALIFORNIA_SOURCES,
    OR: OREGON_SOURCES,
    CO: COLORADO_SOURCES,
    TX: TEXAS_SOURCES,
    FL: FLORIDA_SOURCES,
    MI: MICHIGAN_SOURCES,
    NY: NEW_YORK_SOURCES,
    UT: UTAH_SOURCES,
    NJ: NEW_JERSEY_SOURCES,
    MS: MISSISSIPPI_SOURCES,
  };
  const localSources = (Object.hasOwn(stateSources, relevantState)
    ? stateSources[relevantState]
    : []).map((source) => ({
    ...source,
    jurisdiction: relevantState,
    verifiedAt: ["TX", "FL", "MI", "NY", "UT", "NJ", "MS"].includes(relevantState)
      ? "2026-12-06T00:00:00.000Z"
      : REVIEWED_AT,
  }));
  const hud = HUD_SOURCES.map((source) => ({
    ...source,
    verifiedAt: REVIEWED_AT,
  }));
  return {
    sources: [...localSources, ...hud],
    ...await courtListenerLeads(relevantState, statement),
  };
}
