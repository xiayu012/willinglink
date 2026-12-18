// 自动生成，不要手改。来源：这个文件夹里的每个说明书文件。重新生成：node scripts/gen-feature-index.mjs
// （pnpm dev 和 pnpm build 开头会自动跑；测试会检查它是不是最新。）
import type { FeatureManifest, ListedFeature } from "../types";
import { accessCutoff } from "./access-cutoff";
import { accountDispute } from "./account-dispute";
import { adr } from "./adr";
import { amendment } from "./amendment";
import { assessmentIncrease } from "./assessment-increase";
import { authorityRequest } from "./authority-request";
import { bankAccess } from "./bank-access";
import { boardDuesNotice } from "./board-dues-notice";
import { boardElection } from "./board-election";
import { boardSeats } from "./board-seats";
import { changeRequest } from "./change-request";
import { conflictNotice } from "./conflict-notice";
import { contractor } from "./contractor";
import { courtRecords } from "./court-records";
import { damage } from "./damage";
import { developerTurnover } from "./developer-turnover";
import { emergency } from "./emergency";
import { equalEnforcement } from "./equal-enforcement";
import { evCharger } from "./ev-charger";
import { expenseDiscussion } from "./expense-discussion";
import { fineDispute } from "./fine-dispute";
import { freeLetter } from "./free-letter";
import { groupAction } from "./group-action";
import { idr } from "./idr";
import { inspection } from "./inspection";
import { letters } from "./letters";
import { managementCompany } from "./management-company";
import { neighborLeak } from "./neighbor-leak";
import { neighborLetter } from "./neighbor-letter";
import { neighborRules } from "./neighbor-rules";
import { openMeetings } from "./open-meetings";
import { ownerRequest } from "./owner-request";
import { petition } from "./petition";
import { projectOversight } from "./project-oversight";
import { records } from "./records";
import { rentalRequest } from "./rental-request";
import { repair } from "./repair";
import { resaleDocs } from "./resale-docs";
import { reserveStudy } from "./reserve-study";
import { rulesVote } from "./rules-vote";
import { streetParking } from "./street-parking";
import { towNotice } from "./tow-notice";
import { unauthorizedWork } from "./unauthorized-work";
import { waterStart } from "./water-start";

/** 说明书功能：页面、栏位、信都由说明书生成。按编号索引，新增文件后自动出现在这里。 */
export const MANIFEST_BY_ID = {
  "access-cutoff": accessCutoff,
  "assessment-increase": assessmentIncrease,
  "authority-request": authorityRequest,
  "board-dues-notice": boardDuesNotice,
  "board-election": boardElection,
  "conflict-notice": conflictNotice,
  "developer-turnover": developerTurnover,
  "equal-enforcement": equalEnforcement,
  "management-company": managementCompany,
  "open-meetings": openMeetings,
  "project-oversight": projectOversight,
  "rental-request": rentalRequest,
  "repair": repair,
  "resale-docs": resaleDocs,
  "reserve-study": reserveStudy,
  "rules-vote": rulesVote,
  "street-parking": streetParking,
  "tow-notice": towNotice,
  "unauthorized-work": unauthorizedWork,
} satisfies Record<string, FeatureManifest>;

/** 专用页面的功能：只登记进名单。按编号索引。 */
export const LISTED_BY_ID = {
  "account-dispute": accountDispute,
  "adr": adr,
  "amendment": amendment,
  "bank-access": bankAccess,
  "board-seats": boardSeats,
  "change-request": changeRequest,
  "contractor": contractor,
  "court-records": courtRecords,
  "damage": damage,
  "emergency": emergency,
  "ev-charger": evCharger,
  "expense-discussion": expenseDiscussion,
  "fine-dispute": fineDispute,
  "free-letter": freeLetter,
  "group-action": groupAction,
  "idr": idr,
  "inspection": inspection,
  "letters": letters,
  "neighbor-leak": neighborLeak,
  "neighbor-letter": neighborLetter,
  "neighbor-rules": neighborRules,
  "owner-request": ownerRequest,
  "petition": petition,
  "records": records,
  "water-start": waterStart,
} satisfies Record<string, ListedFeature>;

export type ManifestId = keyof typeof MANIFEST_BY_ID;
export const MANIFESTS: FeatureManifest[] = Object.values(MANIFEST_BY_ID);
export const LISTED: ListedFeature[] = Object.values(LISTED_BY_ID);
