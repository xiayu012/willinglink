import type { Card } from "./card";
import { fits, LIVES_THERE, type CardWhen } from "./when";

// 路上的第一批岔口（2026-12-24）：卡对上哪种情形时，这条路上缺哪一步，手里有哪些现成的功能和法条记录可接。
// 来自帖子库 path_need 按帖数排在最前的五个，加“信发了对方不理”。posts 是当时数到的帖数，只用来排先后。
// 只是料：网站现在不用它，AI 也看不到它。功能名和法条主题名由 forks.test.ts 对着仓库查。

export type Fork = {
  id: string;
  posts: number;
  /** 任一种情形对上就算到了这个岔口 */
  when: readonly CardWhen[];
  /** 这个岔口上该做、现在路上没有接好的一步 */
  missing: string;
  /** 已有功能里能接上一部分的 */
  features: readonly string[];
  /** workers/gmail/law-sweeps/ 里的主题，引法条从这里取原句 */
  laws: readonly string[];
};

const HOA = ["board", "manager"] as const;
const WITH_NEIGHBORS = ["few_neighbors", "many_owners"] as const;

export const FORKS: readonly Fork[] = [
  {
    // 想弄清或想要对方做，第一步都是书面问清依据（2026-12-24 尺子第一轮：代码什么都不给的帖里这类最多）。排最前：发到各户、拉邻居都在它之后。
    id: "ask-the-board",
    posts: 790,
    when: [{ who: LIVES_THERE, other: HOA, direction: ["i_want_to_know", "i_demand_of_them"], matter: ["rules_fines_or_selective_enforcement", "repair_or_maintenance_responsibility", "governing_documents_or_amendment", "dues_billing_or_late_fees", "board_misconduct_or_conflict_of_interest", "noise_or_neighbor_conduct", "parking_or_towing", "management_company", "special_assessment_or_reserves", "records_or_financial_transparency"] }],
    missing: "书面问清依据哪一条、要对方书面答复，再谈下一步",
    features: ["written-answer", "records"],
    laws: ["records-inspection-right", "state-complaint-office"],
  },
  {
    id: "show-me-the-rule",
    posts: 52,
    when: [{ who: LIVES_THERE, other: [...HOA, "collector_or_law_firm"], direction: ["they_demand_of_me"] }],
    missing: "先要条款原文和通过记录、核通知和日期、指出程序错误要求重来，不先申请或认账",
    features: ["violation-response", "fine-dispute", "account-dispute", "records"],
    laws: ["fining-power", "fine-notice-hearing-right", "hearing-notice-days", "cured-before-fine", "enforcement-standard", "records-inspection-right"],
  },
  {
    id: "board-writes-it-down",
    posts: 51,
    when: [{ who: ["board_member"], direction: ["i_demand_of_them", "we_decide_together"] }],
    missing: "起草决议：标准对人人一样、写谁办哪天办完、表决并记进纪要",
    features: ["board-violation-notice", "board-proposal", "hold-meeting", "decide-without-meeting"],
    laws: ["board-written-consent", "meeting-comments", "director-conflicts"],
  },
  {
    id: "put-it-to-every-home",
    posts: 48,
    // 两种：本来就归全体定的；或要花大钱、改章程，却停在董事会手里的。单户的账单争议不算。
    when: [
      { who: [...LIVES_THERE, "board_member"], decides: ["all_owners"], matter: ["special_assessment_or_reserves", "governing_documents_or_amendment", "dues_billing_or_late_fees"] },
      { who: [...LIVES_THERE, "board_member"], other: ["board", "fellow_directors", "all_owners"], decides: ["board", "unclear"], matter: ["special_assessment_or_reserves", "governing_documents_or_amendment"] },
    ],
    missing: "把两三个方案和每户要出的钱、后果发到每一户，让全体表态或表决，再带结果回董事会",
    features: ["ask-owners", "rules-vote", "special-assessment-vote", "amendment-vote"],
    laws: ["special-assessments", "budget-no-quorum", "amendment-share"],
  },
  {
    id: "others-have-it-too",
    posts: 43,
    when: [{ who: LIVES_THERE, together: WITH_NEIGHBORS }],
    missing: "先问邻居各自的事实和日期、怕的人先匿名，凑够再合成一份交出",
    features: ["group-action", "ask-owners", "petition"],
    laws: ["owner-contact", "records-inspection-right"],
  },
  {
    id: "run-the-vote",
    posts: 40,
    when: [{ matter: ["board_meetings_elections_or_votes"], decides: ["all_owners"] }],
    missing: "查名单、按户收委托书、追还没投的人、封存选票、监票、续会日期",
    features: ["board-election", "hold-election", "petition"],
    laws: ["board-elections", "proxies-and-quorum", "board-meeting-call", "director-removal"],
  },
  {
    id: "they-did-not-answer",
    posts: 19,
    when: [{ stage: ["asked_no_answer", "refused"] }],
    missing: "查登记找到能签收的人、寄给董事或注册代理人、限期后走州机构或法院",
    features: ["written-answer", "idr", "adr"],
    laws: ["state-complaint-office", "office-court", "dispute-channel"],
  },
];

/** 这张卡到了哪几个岔口（按帖数先后）；没有就是空的。 */
export const forksFor = (c: Card): Fork[] => FORKS.filter((f) => f.when.some((w) => fits(c, w)));
