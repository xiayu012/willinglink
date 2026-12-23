// 自动生成，不要手改。来源：这个文件夹里的每个说明书文件。重新生成：node scripts/gen-feature-index.mjs
// （pnpm dev 和 pnpm build 开头会自动跑；测试会检查它是不是最新。）
import { type FeatureManifest, type ListedFeature, withPlainDates } from "../types";
import { accessCutoff } from "./access-cutoff";
import { accountDispute } from "./account-dispute";
import { adr } from "./adr";
import { amendment } from "./amendment";
import { angryOwner } from "./angry-owner";
import { askOwners } from "./ask-owners";
import { assessmentIncrease } from "./assessment-increase";
import { authorityRequest } from "./authority-request";
import { bankAccess } from "./bank-access";
import { beforeYouBuy } from "./before-you-buy";
import { bindingOrder } from "./binding-order";
import { boardConduct } from "./board-conduct";
import { boardDuesNotice } from "./board-dues-notice";
import { boardElection } from "./board-election";
import { boardManager } from "./board-manager";
import { boardProposal } from "./board-proposal";
import { boardSeats } from "./board-seats";
import { boardSnowPlan } from "./board-snow-plan";
import { boardViolationNotice } from "./board-violation-notice";
import { boardWelcomeLetterFeature } from "./board-welcome-letter";
import { boughtBeforeAssessment } from "./bought-before-assessment";
import { changeRequest } from "./change-request";
import { conflictNotice } from "./conflict-notice";
import { contestLien } from "./contest-lien";
import { contractorBill } from "./contractor-bill";
import { contractor } from "./contractor";
import { courtRecords } from "./court-records";
import { crewDamage } from "./crew-damage";
import { damage } from "./damage";
import { decideWithoutMeeting } from "./decide-without-meeting";
import { developerTurnover } from "./developer-turnover";
import { directorRecord } from "./director-record";
import { displayRule } from "./display-rule";
import { drainage } from "./drainage";
import { emergency } from "./emergency";
import { encroachment } from "./encroachment";
import { entryNotice } from "./entry-notice";
import { entryRequest } from "./entry-request";
import { equalEnforcement } from "./equal-enforcement";
import { evCharger } from "./ev-charger";
import { exceptionRequest } from "./exception-request";
import { expenseDiscussion } from "./expense-discussion";
import { financialObligations } from "./financial-obligations";
import { fineDispute } from "./fine-dispute";
import { goodStanding } from "./good-standing";
import { groupAction } from "./group-action";
import { harassmentOrder } from "./harassment-order";
import { hoaAudit } from "./hoa-audit";
import { holdElection } from "./hold-election";
import { holdMeeting } from "./hold-meeting";
import { homeBusiness } from "./home-business";
import { idr } from "./idr";
import { injunctiveRelief } from "./injunctive-relief";
import { inspection } from "./inspection";
import { insuranceRequest } from "./insurance-request";
import { letters } from "./letters";
import { managementCompany } from "./management-company";
import { neighborLeak } from "./neighbor-leak";
import { neighborLetter } from "./neighbor-letter";
import { neighborRules } from "./neighbor-rules";
import { newOwner } from "./new-owner";
import { noBoardMeeting } from "./no-board-meeting";
import { oldRestrictions } from "./old-restrictions";
import { openMeetings } from "./open-meetings";
import { ownerRequest } from "./owner-request";
import { parkingSpace } from "./parking-space";
import { petRule } from "./pet-rule";
import { petition } from "./petition";
import { presuitOffer } from "./presuit-offer";
import { projectOversight } from "./project-oversight";
import { publicRecords } from "./public-records";
import { receiverNotice } from "./receiver-notice";
import { recordsReply } from "./records-reply";
import { records } from "./records";
import { rejectBudget } from "./reject-budget";
import { rentalRequest } from "./rental-request";
import { repair } from "./repair";
import { reportHazard } from "./report-hazard";
import { resaleDocs } from "./resale-docs";
import { reserveStudy } from "./reserve-study";
import { reverseRule } from "./reverse-rule";
import { rulesVote } from "./rules-vote";
import { setMonthlyDues } from "./set-monthly-dues";
import { sharedBill } from "./shared-bill";
import { shortTermRental } from "./short-term-rental";
import { specialAssessmentVote } from "./special-assessment-vote";
import { streetParking } from "./street-parking";
import { towNotice } from "./tow-notice";
import { treeHazard } from "./tree-hazard";
import { unauthorizedWork } from "./unauthorized-work";
import { urgentStop } from "./urgent-stop";
import { vehicleRule } from "./vehicle-rule";
import { violationResponse } from "./violation-response";
import { virginiaRecords } from "./virginia-records";
import { waterStart } from "./water-start";
import { whoHandles } from "./who-handles";
import { writtenAnswer } from "./written-answer";

/** 说明书功能：页面、栏位、信都由说明书生成。按编号索引，新增文件后自动出现在这里。 */
export const MANIFEST_BY_ID = {
  "access-cutoff": accessCutoff,
  "account-dispute": accountDispute,
  "angry-owner": angryOwner,
  "assessment-increase": assessmentIncrease,
  "authority-request": authorityRequest,
  "before-you-buy": beforeYouBuy,
  "board-conduct": boardConduct,
  "board-dues-notice": boardDuesNotice,
  "board-election": boardElection,
  "board-manager": boardManager,
  "board-proposal": boardProposal,
  "board-snow-plan": boardSnowPlan,
  "board-violation-notice": boardViolationNotice,
  "board-welcome-letter": boardWelcomeLetterFeature,
  "bought-before-assessment": boughtBeforeAssessment,
  "change-request": changeRequest,
  "conflict-notice": conflictNotice,
  "contest-lien": contestLien,
  "contractor-bill": contractorBill,
  "contractor": contractor,
  "crew-damage": crewDamage,
  "developer-turnover": developerTurnover,
  "director-record": directorRecord,
  "display-rule": displayRule,
  "drainage": drainage,
  "encroachment": encroachment,
  "entry-notice": entryNotice,
  "entry-request": entryRequest,
  "equal-enforcement": equalEnforcement,
  "ev-charger": evCharger,
  "exception-request": exceptionRequest,
  "fine-dispute": fineDispute,
  "good-standing": goodStanding,
  "harassment-order": harassmentOrder,
  "home-business": homeBusiness,
  "insurance-request": insuranceRequest,
  "management-company": managementCompany,
  "new-owner": newOwner,
  "no-board-meeting": noBoardMeeting,
  "old-restrictions": oldRestrictions,
  "open-meetings": openMeetings,
  "owner-request": ownerRequest,
  "parking-space": parkingSpace,
  "pet-rule": petRule,
  "presuit-offer": presuitOffer,
  "project-oversight": projectOversight,
  "public-records": publicRecords,
  "receiver-notice": receiverNotice,
  "records-reply": recordsReply,
  "records": records,
  "rental-request": rentalRequest,
  "repair": repair,
  "report-hazard": reportHazard,
  "resale-docs": resaleDocs,
  "reserve-study": reserveStudy,
  "rules-vote": rulesVote,
  "shared-bill": sharedBill,
  "short-term-rental": shortTermRental,
  "special-assessment-vote": specialAssessmentVote,
  "street-parking": streetParking,
  "tow-notice": towNotice,
  "tree-hazard": treeHazard,
  "unauthorized-work": unauthorizedWork,
  "urgent-stop": urgentStop,
  "vehicle-rule": vehicleRule,
  "violation-response": violationResponse,
  "virginia-records": virginiaRecords,
  "written-answer": writtenAnswer,
} satisfies Record<string, FeatureManifest>;

/** 专用页面的功能：只登记进名单。按编号索引。 */
export const LISTED_BY_ID = {
  "adr": adr,
  "amendment": amendment,
  "ask-owners": askOwners,
  "bank-access": bankAccess,
  "binding-order": bindingOrder,
  "board-seats": boardSeats,
  "court-records": courtRecords,
  "damage": damage,
  "decide-without-meeting": decideWithoutMeeting,
  "emergency": emergency,
  "expense-discussion": expenseDiscussion,
  "financial-obligations": financialObligations,
  "group-action": groupAction,
  "hoa-audit": hoaAudit,
  "hold-election": holdElection,
  "hold-meeting": holdMeeting,
  "idr": idr,
  "injunctive-relief": injunctiveRelief,
  "inspection": inspection,
  "letters": letters,
  "neighbor-leak": neighborLeak,
  "neighbor-letter": neighborLetter,
  "neighbor-rules": neighborRules,
  "petition": petition,
  "reject-budget": rejectBudget,
  "reverse-rule": reverseRule,
  "set-monthly-dues": setMonthlyDues,
  "water-start": waterStart,
  "who-handles": whoHandles,
} satisfies Record<string, ListedFeature>;

export type ManifestId = keyof typeof MANIFEST_BY_ID;
export const MANIFESTS: FeatureManifest[] = Object.values(MANIFEST_BY_ID).map(withPlainDates);
export const LISTED: ListedFeature[] = Object.values(LISTED_BY_ID);
