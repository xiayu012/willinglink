// 卡：把一个人说的事读成固定的格子（2026-12-23 jimmy：功能这层要打散，只剩轮子；四层是轮子、知识、路、看）。
// 这里只有格子、每格能填什么、和校验，不调模型、不碰数据库。谁来填卡（读帖人、以后的大脑）都过同一道校验。
// 格子宁可少而准。每一格都收 other：真填不进才用，它本身就是“格子不够”的记号（otherCells 列出来）。

export const CARD_CELLS = {
  /** 说话的人 */
  who: ["owner", "tenant", "board_member", "manager", "buyer", "seller", "former_owner", "outside_neighbor", "vendor", "other"],
  /** 对方 */
  other: ["board", "manager", "neighbor", "developer", "vendor", "collector_or_law_firm", "insurer", "government", "buyer_or_seller", "fellow_directors", "all_owners", "other"],
  /** 最后谁拍板 */
  decides: ["board", "all_owners", "court", "agency", "the_other_person", "insurer", "unclear", "other"],
  /** 方向：谁向谁要 */
  direction: ["they_demand_of_me", "i_demand_of_them", "we_decide_together", "i_want_to_know", "other"],
  /** 事由：和帖子库 post_fact 的 topic 同一套值 */
  matter: [
    "rules_fines_or_selective_enforcement", "architectural_fence_landscape", "repair_or_maintenance_responsibility",
    "governing_documents_or_amendment", "board_meetings_elections_or_votes", "dues_billing_or_late_fees",
    "special_assessment_or_reserves", "records_or_financial_transparency", "parking_or_towing", "management_company",
    "legal_action_or_lawyer", "board_misconduct_or_conflict_of_interest", "noise_or_neighbor_conduct", "insurance", "other",
  ],
  /** 走到哪一步 */
  stage: ["nothing_sent", "asked_no_answer", "refused", "partly_done", "formal_notice_received", "hearing_set", "lien_or_suit", "done_cost_dispute", "other"],
  /** 期限 */
  clock: ["none", "their_deadline_on_me", "my_deadline_running", "danger_now", "other"],
  housing: ["condo", "planned_community", "coop", "townhome", "unknown", "other"],
  /** large：超过当地小额法庭上限，或数千美元以上 */
  money: ["none", "small", "large", "other"],
  /** 几个人 */
  together: ["alone", "few_neighbors", "many_owners", "other"],
} as const;

/** 手里有什么（可以多样） */
export const CARD_HAS = ["governing_docs", "written_notice", "photos", "emails", "approval_on_paper", "none", "other"] as const;

/** 56 个辖区的两位字母。 */
export const CARD_STATES = "AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY DC PR GU VI MP AS".split(" ");

type Cells = typeof CARD_CELLS;
export type CardCell = keyof Cells;
export type CardHas = (typeof CARD_HAS)[number];
export type Card = { [K in CardCell]: Cells[K][number] } & { /** 两位字母，或 unknown */ state: string; has: CardHas[] };

const CELLS = Object.keys(CARD_CELLS) as CardCell[];

/** 校验一张卡：每一处不对各说一句。对了就给出干净的卡（has 去重，州转大写）；不猜、不补。 */
export function checkCard(raw: unknown): { card: Card; problems: [] } | { card: null; problems: string[] } {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { card: null, problems: ["card: not an object"] };
  const r = raw as Record<string, unknown>;
  const problems: string[] = [];
  const out: Record<string, unknown> = {};
  for (const cell of CELLS) {
    const v = r[cell];
    if (v === undefined || v === null || v === "") problems.push(`${cell}: missing`);
    else if (!(CARD_CELLS[cell] as readonly unknown[]).includes(v)) problems.push(`${cell}: "${String(v)}" is not one of the choices`);
    else out[cell] = v;
  }

  const state = typeof r.state === "string" ? r.state.trim() : "";
  if (!state) problems.push("state: missing");
  else if (state.toLowerCase() === "unknown") out.state = "unknown";
  else if (CARD_STATES.includes(state.toUpperCase())) out.state = state.toUpperCase();
  else problems.push(`state: "${state}" is not a two-letter code or unknown`);

  if (!Array.isArray(r.has) || r.has.length === 0) problems.push("has: expected a list; use none when there is nothing");
  else {
    const has = [...new Set(r.has)];
    for (const h of has) if (!(CARD_HAS as readonly unknown[]).includes(h)) problems.push(`has: "${String(h)}" is not one of the choices`);
    if (has.length > 1 && has.includes("none")) problems.push("has: none cannot stand next to something else");
    out.has = has;
  }

  const known = new Set<string>([...CELLS, "state", "has"]);
  for (const k of Object.keys(r)) if (!known.has(k)) problems.push(`${k}: no such cell`);
  return problems.length ? { card: null, problems } : { card: out as Card, problems: [] };
}

/** 填了 other 的格子：这些就是“格子不够用”的地方。 */
export const otherCells = (c: Card): string[] => [...CELLS.filter((k) => c[k] === "other"), ...(c.has.includes("other") ? ["has"] : [])];
