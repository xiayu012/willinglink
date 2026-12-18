// 自动生成，不要手改。来源：这个文件夹里的每个说明书文件。重新生成：node scripts/gen-feature-index.mjs
// （pnpm dev 和 pnpm build 开头会自动跑；测试会检查它是不是最新。）
import type { FeatureManifest } from "../types";
import { accessCutoff } from "./access-cutoff";
import { assessmentIncrease } from "./assessment-increase";
import { authorityRequest } from "./authority-request";
import { boardDuesNotice } from "./board-dues-notice";
import { boardElection } from "./board-election";
import { conflictNotice } from "./conflict-notice";
import { developerTurnover } from "./developer-turnover";
import { equalEnforcement } from "./equal-enforcement";
import { managementCompany } from "./management-company";
import { openMeetings } from "./open-meetings";
import { projectOversight } from "./project-oversight";
import { rentalRequest } from "./rental-request";
import { repair } from "./repair";
import { resaleDocs } from "./resale-docs";
import { reserveStudy } from "./reserve-study";
import { rulesVote } from "./rules-vote";
import { streetParking } from "./street-parking";
import { towNotice } from "./tow-notice";
import { unauthorizedWork } from "./unauthorized-work";

/** 功能名单：按编号索引。新增说明书文件后自动出现在这里。 */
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

export type ManifestId = keyof typeof MANIFEST_BY_ID;
export const MANIFESTS: FeatureManifest[] = Object.values(MANIFEST_BY_ID);
