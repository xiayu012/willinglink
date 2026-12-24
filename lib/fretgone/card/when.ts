import type { Card, CardCell, CardHas } from "./card";

// 查表挑功能：卡上哪几格是什么时该走这个功能（2026-12-23）。先填 10 个最常用的，和读帖人当时走的路对照，
// 量“查表能替代多少 AI 挑功能”（when.test.ts）。现在网站不用它，AI 也看不到它（brain/project.ts 不开这个文件夹）。
// 没有写进 features/defs/<编号>.ts：那里的字网站 AI 搜得到。

/** 一种该走的情形：写了的格子都要对上，没写的不看。 */
export type CardWhen = { [K in CardCell]?: readonly Card[K][] } & { state?: readonly string[]; /** 有其中一样就算 */ has?: readonly CardHas[] };

export const LIVES_THERE = ["owner", "family_helper", "tenant", "seller", "buyer", "former_owner"] as const;
const HOA = ["board", "manager"] as const;

export const WHEN: Record<string, readonly CardWhen[]> = {
  "violation-response": [
    { who: LIVES_THERE, other: HOA, direction: ["they_demand_of_me"], stage: ["formal_notice_received", "hearing_set"], matter: ["rules_fines_or_selective_enforcement", "architectural_fence_landscape", "repair_or_maintenance_responsibility", "noise_or_neighbor_conduct", "parking_or_towing"] },
  ],
  "fine-dispute": [
    { who: LIVES_THERE, other: ["board", "manager", "collector_or_law_firm"], direction: ["they_demand_of_me"], money: ["small", "large"], matter: ["rules_fines_or_selective_enforcement", "noise_or_neighbor_conduct"] },
  ],
  "change-request": [
    { who: LIVES_THERE, other: ["board", "manager", "developer"], matter: ["architectural_fence_landscape"], stage: ["nothing_sent", "asked_no_answer", "refused", "partly_done", "other"] },
  ],
  repair: [
    { who: LIVES_THERE, other: HOA, direction: ["i_demand_of_them", "we_decide_together"], matter: ["repair_or_maintenance_responsibility"] },
  ],
  records: [
    { who: LIVES_THERE, other: HOA, matter: ["records_or_financial_transparency"] },
  ],
  // 选举和平时开会在卡上是同一个事由，靠“谁拍板”分开。
  "open-meetings": [
    { who: LIVES_THERE, other: HOA, matter: ["board_meetings_elections_or_votes"], decides: ["board", "court", "unclear"] },
  ],
  "board-election": [
    { who: LIVES_THERE, other: HOA, matter: ["board_meetings_elections_or_votes"], decides: ["all_owners", "agency"] },
  ],
  "account-dispute": [
    { who: LIVES_THERE, other: ["board", "manager", "collector_or_law_firm"], direction: ["they_demand_of_me"], matter: ["dues_billing_or_late_fees"] },
  ],
  "insurance-request": [
    { who: LIVES_THERE, other: HOA, direction: ["i_demand_of_them", "i_want_to_know"], matter: ["insurance"] },
  ],
  "neighbor-rules": [
    { who: LIVES_THERE, other: ["neighbor"], direction: ["i_demand_of_them"], matter: ["noise_or_neighbor_conduct", "rules_fines_or_selective_enforcement", "parking_or_towing", "legal_action_or_lawyer"] },
  ],
};

export const fits = (c: Card, w: CardWhen) =>
  Object.entries(w).every(([cell, wanted]) => {
    const list = wanted as readonly string[];
    return cell === "has" ? c.has.some((h) => list.includes(h)) : list.includes(c[cell as CardCell] as string);
  });

/** 这张卡该走哪几个功能（按表里的先后）；没有就是空的。 */
export const featuresFor = (c: Card): string[] => Object.keys(WHEN).filter((id) => WHEN[id].some((w) => fits(c, w)));
