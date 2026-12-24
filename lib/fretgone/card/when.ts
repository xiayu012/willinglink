import { CARD_CELLS, type Card, type CardCell, type CardHas } from "./card";

// 查表挑功能：卡上哪几格是什么时该走这个功能（2026-12-23）。先填 10 个最常用的，和读帖人当时走的路对照，
// 量“查表能替代多少 AI 挑功能”（when.test.ts）。现在网站不用它，AI 也看不到它（brain/project.ts 不开这个文件夹）。
// 没有写进 features/defs/<编号>.ts：那里的字网站 AI 搜得到。

/** 一种该走的情形：写了的格子都要对上，没写的不看。 */
export type CardWhen = { [K in CardCell]?: readonly Card[K][] } & { state?: readonly string[]; /** 有其中一样就算 */ has?: readonly CardHas[] };

export const LIVES_THERE = ["owner", "family_helper", "tenant", "seller", "buyer", "former_owner"] as const;
const HOA = ["board", "manager"] as const;

const BOARD = ["board_member", "manager"] as const;
const BOTH = [...LIVES_THERE, ...BOARD] as const;
const ASK = ["i_demand_of_them", "we_decide_together"] as const;
const HIT = ["they_demand_of_me"] as const;
const WANT = ["i_demand_of_them"] as const;
const STUCK = ["asked_no_answer", "refused", "partly_done"] as const;
const GROUP = ["few_neighbors", "many_owners"] as const;
const [R, A, M, G, E, D, S, F, P, C, L, B, N, I, O] = CARD_CELLS.matter;
type M_ = Card["matter"];
/** 住在里面的人对协会。 */
const own = (matter: readonly M_[], more: CardWhen = {}): CardWhen[] => [{ who: LIVES_THERE, other: HOA, matter, ...more }];
/** 董事或经理这一侧。 */
const board = (matter: readonly M_[], more: CardWhen = {}): CardWhen[] => [{ who: BOARD, matter, ...more }];
const any = (matter: readonly M_[], more: CardWhen = {}): CardWhen[] => [{ who: BOTH, matter, ...more }];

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
  // 下面是其余功能（2026-12-24）。卡上没有“具体是哪件小事”这一格，只差小事的几样条件会一模一样：
  // 先后就是优先次序，越专的越靠后（尺子只取前三样）。letters 是目录页，没有条件。
  "written-answer": own([R, A, M, G, D, B, P, C], { direction: ["i_want_to_know"] }),
  "board-conduct": any([B]),
  "assessment-increase": own([S, D], { direction: ["they_demand_of_me", "i_want_to_know"] }),
  "board-violation-notice": board([R, A, N, P], { other: ["neighbor"], direction: WANT }),
  "answer-change-request": board([A], { direction: ["they_demand_of_me", "we_decide_together", "i_want_to_know"] }),
  "board-dues-notice": board([D], { direction: WANT }),
  "board-manager": board([C]),
  "records-reply": board([F], { direction: HIT }),
  "management-company": own([C], { other: ["manager"] }),
  "contest-lien": [{ who: LIVES_THERE, stage: ["lien_or_suit"], matter: [D, S, R] }],
  "court-records": own([F], { stage: STUCK }),
  "virginia-records": own([F], { stage: STUCK, state: ["VA"] }),
  "neighbor-letter": [{ who: LIVES_THERE, other: ["neighbor"], matter: [N, P, A, R, O], stage: ["nothing_sent"] }],
  "neighbor-leak": [{ who: LIVES_THERE, other: ["neighbor"], matter: [M, I] }],
  "two-home-repair": [{ who: LIVES_THERE, other: ["neighbor"], matter: [M], decides: ["the_other_person"] }],
  "tree-hazard": [{ who: LIVES_THERE, other: ["neighbor"], matter: [M, O] }],
  "drainage": [{ who: LIVES_THERE, other: ["neighbor", "developer"], matter: [M, O] }],
  "encroachment": [{ who: BOTH, other: ["neighbor"], matter: [A, O] }],
  "who-handles": [{ who: BOTH, other: ["developer", "insurer", "vendor", "other"], matter: [M, I, N] }],
  "group-action": [{ who: LIVES_THERE, together: GROUP, direction: ASK }],
  "petition": own([B, E], { together: GROUP, direction: ASK }),
  "ask-owners": [{ who: BOTH, decides: ["all_owners"], direction: ["we_decide_together", "i_want_to_know"] }],
  "set-monthly-dues": any([D], { decides: ["all_owners"] }),
  "special-assessment-vote": board([S]),
  "amendment": own([G], { direction: ASK }),
  "amendment-vote": board([G], { other: ["all_owners", "fellow_directors"] }),
  "rules-vote": own([R, G], { decides: ["all_owners"] }),
  "reverse-rule": own([R, G], { direction: WANT, together: GROUP }),
  "hold-meeting": own([E], { direction: ASK, decides: ["board", "court", "unclear"] }),
  "hold-election": own([E], { decides: ["all_owners"], stage: STUCK }),
  "no-board-meeting": own([E], { other: ["all_owners"] }),
  "receiver-notice": own([E, B], { other: ["fellow_directors"] }),
  "board-seats": any([E], { other: ["fellow_directors", "all_owners"] }),
  "decide-without-meeting": board([E, G, R, M], { other: ["fellow_directors"], direction: ["we_decide_together"] }),
  "board-proposal": any([G, R, O], { direction: ASK, stage: ["nothing_sent"] }),
  "board-role": any([B, E, C], { other: ["fellow_directors", "all_owners"], direction: ["we_decide_together", "i_want_to_know"] }),
  "leave-board": board([C, E], { other: ["fellow_directors"], stage: ["done_cost_dispute", "partly_done"] }),
  "meeting-order": board([E], { other: ["neighbor", "all_owners"] }),
  "staff-orders": board([B, C], { other: ["fellow_directors"] }),
  "director-record": any([E], { other: ["fellow_directors"], stage: STUCK }),
  "director-stake": board([B, L], { other: ["fellow_directors"] }),
  "director-conviction": any([B], { other: ["fellow_directors"] }),
  "missing-money": board([F, B]),
  "bank-access": board([F, C], { direction: WANT }),
  "vendor-refund": board([M, D, F, C], { other: ["vendor"] }),
  "compare-bids": board([M, I], { other: ["vendor"] }),
  "shop-insurance": board([I]),
  "angry-owner": board([B, N, L, O], { other: ["neighbor", "all_owners"] }),
  "entry-request": board([M, I], { other: ["neighbor"] }),
  "owner-contact": board([M], { clock: ["danger_now"] }),
  "board-snow-plan": board([O], { other: ["all_owners"] }),
  "board-welcome-letter": board([O], { other: ["buyer_or_seller", "neighbor"] }),
  "foreclosure-sale": board([D, L], { stage: ["lien_or_suit"] }),
  "idr": own([R, A, M, D, P], { direction: WANT, stage: STUCK }),
  "adr": own([R, A, M, D, P, N], { direction: WANT, stage: ["refused"] }),
  "owner-request": own([C, M], { other: ["manager"], stage: ["asked_no_answer"] }),
  "confirm-agreement": own([M, D, R, A], { direction: WANT, stage: ["partly_done"] }),
  "injunctive-relief": own([M, A, G, F, E], { direction: WANT, decides: ["court"], stage: STUCK }),
  "binding-order": [{ who: LIVES_THERE, decides: ["agency"], direction: WANT }],
  "presuit-offer": any([L], { direction: WANT }),
  "urgent-stop": [{ who: BOTH, matter: [A, M], direction: WANT, clock: ["danger_now"] }],
  "report-hazard": [{ who: LIVES_THERE, matter: [M, N], clock: ["danger_now"] }],
  "emergency": own([M], { clock: ["danger_now"] }),
  "water-start": own([M], { direction: ["i_want_to_know"], stage: ["nothing_sent"] }),
  "harassment-order": [{ who: BOTH, matter: [N, B], clock: ["danger_now"] }],
  "expense-discussion": own([S, M], { direction: ASK, decides: ["board"], stage: ["nothing_sent"] }),
  "project-oversight": own([S, M], { together: ["many_owners"], direction: ["i_want_to_know"] }),
  "reserve-study": own([S], { direction: WANT }),
  "financial-obligations": own([S, F], { direction: WANT, stage: STUCK }),
  "reject-budget": own([D, S], { decides: ["all_owners"] }),
  "hoa-audit": own([F, B], { money: ["large"], together: GROUP }),
  "conflict-notice": own([B, F], { money: ["large"] }),
  "developer-turnover": [{ who: BOTH, other: ["developer"], matter: [E, G, B, F, M] }],
  "end-receivership": any([L, B], { decides: ["court"] }),
  "good-standing": any([G, O], { other: ["government"] }),
  "public-records": [{ who: BOTH, other: ["government"], direction: ["i_demand_of_them", "i_want_to_know"] }],
  "county-complaints": [{ who: LIVES_THERE, other: ["government"], direction: HIT }],
  "rental-license": any([R], { other: ["government"] }),
  "contractor": [{ who: LIVES_THERE, other: ["vendor"], direction: WANT }],
  // 律师、催收催的是会费时走账目异议，不是工程账单（2026-12-24 线上：协会律师催收函的车里出现了它）。
  "contractor-bill": [{ who: LIVES_THERE, other: ["vendor"], matter: [M, D], direction: HIT }, { who: LIVES_THERE, other: ["collector_or_law_firm"], matter: [M], direction: HIT }],
  "unpaid-work": [{ who: ["vendor"], direction: WANT }],
  "crew-damage": own([M], { stage: ["done_cost_dispute"], direction: WANT }),
  "fell-on-mine": own([M, I], { money: ["small", "large"], stage: ["done_cost_dispute"] }),
  "damage": [{ who: LIVES_THERE, other: ["neighbor", "vendor"], matter: [M], stage: ["done_cost_dispute"] }],
  "unauthorized-work": own([A, M], { direction: WANT, stage: ["done_cost_dispute", "partly_done"] }),
  "paid-service": own([M, D], { direction: WANT, money: ["none", "small"] }),
  "inspection": own([M], { has: ["photos"], direction: HIT }),
  "association-deductible": own([I], { direction: HIT }),
  "dues-for-all": any([D], { together: ["many_owners"], direction: ASK }),
  "fines-for-all": own([R], { together: ["many_owners"] }),
  "equal-enforcement": own([R, A, P], { direction: HIT, together: GROUP }),
  "exception-request": own([R, A, P, N], { direction: WANT, stage: ["nothing_sent", "refused"] }),
  "billing-year": own([D], { direction: ["i_want_to_know"] }),
  "shared-bill": own([D], { direction: HIT }),
  "second-hoa-fee": [{ who: ["owner", "buyer"], matter: [D], membership: ["not_member", "voluntary"] }],
  "authority-request": [{ who: LIVES_THERE, matter: [G, D, R], membership: ["not_member", "voluntary"] }],
  "old-restrictions": [{ who: LIVES_THERE, matter: [G, R, A], membership: ["not_member"] }],
  "new-owner": [{ who: ["owner", "buyer"], matter: [C, D, O], stage: ["asked_no_answer"] }],
  "before-you-buy": [{ who: ["buyer"] }],
  "bought-before-assessment": [{ who: ["owner", "buyer"], matter: [S], other: ["buyer_or_seller"] }],
  "resale-docs": [{ who: ["seller"] }],
  "access-cutoff": own([P, D, O], { direction: HIT }),
  "pool-keys": any([D, O], { other: ["neighbor"], direction: WANT }),
  "parking-space": own([P], { direction: WANT }),
  "tow-notice": own([P], { stage: ["done_cost_dispute", "formal_notice_received"] }),
  "street-parking": own([P], { direction: HIT }),
  "vehicle-rule": own([P], { direction: HIT }),
  "entry-notice": own([M, O], { direction: HIT }),
  "ev-charger": own([A], { direction: WANT, stage: ["nothing_sent"] }),
  "display-rule": own([R, A], { direction: HIT }),
  "home-business": own([R], { direction: HIT }),
  "pet-rule": own([R, G], { direction: ["they_demand_of_me", "i_want_to_know"] }),
  "rental-request": own([R, G], { direction: ["they_demand_of_me", "i_demand_of_them"] }),
  "short-term-rental": own([R, G], { direction: ["they_demand_of_me", "i_demand_of_them"] }),
};

export const fits = (c: Card, w: CardWhen) =>
  Object.entries(w).every(([cell, wanted]) => {
    const list = wanted as readonly string[];
    return cell === "has" ? c.has.some((h) => list.includes(h)) : list.includes(c[cell as CardCell] as string);
  });

/** 只对某一件小事的功能（宠物、旗帜、居家办公、出租、车辆……）：卡上没有“哪件小事”这一格，所以只有别的都对不上时才轮到它们。 */
const NARROW = new Set(["pet-rule", "rental-request", "short-term-rental", "vehicle-rule", "street-parking", "display-rule", "home-business", "ev-charger", "access-cutoff", "parking-space", "rental-license", "director-conviction"]);

/** 这张卡该走哪几个功能（按表里的先后，购物车一次放得下的三样）；没有就是空的。 */
export function featuresFor(c: Card): string[] {
  const all = Object.keys(WHEN).filter((id) => WHEN[id].some((w) => fits(c, w)));
  const broad = all.filter((id) => !NARROW.has(id));
  return (broad.length ? broad : all).slice(0, 3);
}
