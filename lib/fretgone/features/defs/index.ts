// 自动生成，不要手改。来源：这个文件夹里的每个说明书文件。重新生成：node scripts/gen-feature-index.mjs
// （pnpm dev 和 pnpm build 开头会自动跑；测试会检查它是不是最新。）
import type { FeatureManifest } from "../types";
import { accessCutoff } from "./access-cutoff";
import { authorityRequest } from "./authority-request";
import { boardDuesNotice } from "./board-dues-notice";
import { developerTurnover } from "./developer-turnover";
import { equalEnforcement } from "./equal-enforcement";
import { projectOversight } from "./project-oversight";
import { rulesVote } from "./rules-vote";
import { streetParking } from "./street-parking";
import { unauthorizedWork } from "./unauthorized-work";

/** 功能名单：按编号索引。新增说明书文件后自动出现在这里。 */
export const MANIFEST_BY_ID = {
  "access-cutoff": accessCutoff,
  "authority-request": authorityRequest,
  "board-dues-notice": boardDuesNotice,
  "developer-turnover": developerTurnover,
  "equal-enforcement": equalEnforcement,
  "project-oversight": projectOversight,
  "rules-vote": rulesVote,
  "street-parking": streetParking,
  "unauthorized-work": unauthorizedWork,
} satisfies Record<string, FeatureManifest>;

export type ManifestId = keyof typeof MANIFEST_BY_ID;
export const MANIFESTS: FeatureManifest[] = Object.values(MANIFEST_BY_ID);
