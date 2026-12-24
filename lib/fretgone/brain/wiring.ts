// 把卡和第二层小表填出的格子接到功能信的栏位上（2026-12-24：信是空白默认版，根子是格子没接到栏位）。
// 离线实验 scripts/slim-ideal.ts 和团队测试开关 autodraft.ts 共用。填表只给格子名、选项和功能里现成的栏位说明。
import { gateway } from "./gateway";
import { stateCode } from "./law-search";
import { stateNamed } from "./states";
import { manifestById } from "@/lib/fretgone/features/registry";
import { MEETING_STATES } from "@/workers/gmail/special-meeting-states.mjs";

/** 州先认他点名的那一个，认不出用卡上那一格；都没有就是不知道。 */
export function stateFor(said: string, cards: unknown[] | null | undefined): string | undefined {
  const named = stateNamed(said);
  const coded = (cards as { state?: string }[] | undefined)?.map((c) => c.state).find((c) => c && c !== "unknown" && c !== "other");
  return (named.length === 1 ? MEETING_STATES.find((s) => s.toLowerCase() === named[0]) : undefined) ?? (coded ? MEETING_STATES.find((s) => stateCode(s) === coded) : undefined);
}

// 第二层小表：格子和选项照抄帖子库 post_fact.facts 里实际在用的（2026-12-24 查的），只要有固定选项的格子。
// 库里只有漏水那一类有专门的栏位，其它事由用各堆通用的那几格；表里没有的事由只用第一层的卡。
const YES_NO = ["yes", "no", "unknown"];
const HOA = ["accepted", "partially_accepts", "denies", "slow_or_ignores", "no_contact_yet", "unknown"];
const COMMON = { hoa_position: HOA, written_notice_given: YES_NO, process_defect_alleged: ["no_notice", "no_hearing", "no_evidence", "no_written_response", "none", "unknown"] };
const REPAIR = {
  water_source: ["common_pipe_or_roof", "exterior_envelope", "ground_drainage", "hoa_contractor_work", "neighbor_unit", "own_unit_pipe_or_appliance", "sewer_shared", "unknown"],
  repair_status: ["not_started", "in_progress_stalled", "stopped_leak", "done_cost_dispute", "unknown"],
  insurance: ["hoa_claim", "neighbor_claim", "own_claim_open", "own_claim_denied", "no_claim", "unknown"],
  damage_location: ["own_unit", "neighbor_unit", "common_area", "exterior_property", "vehicle", "none_yet", "unknown"],
  blamed: ["hoa", "manager", "contractor", "neighbor", "self", "nobody", "unknown"],
  poster_being_charged: YES_NO,
  mold_or_health_risk: YES_NO,
  written_notice_given: YES_NO,
  hoa_position: HOA,
};
const RECORDS = ["financial_records", "governing_documents", "meeting_minutes", "contracts", "insurance_policy", "membership_list", "other", "unknown"];
export const TABLES: Record<string, Record<string, string[]>> = {
  repair_or_maintenance_responsibility: REPAIR,
  insurance: REPAIR,
  rules_fines_or_selective_enforcement: { ...COMMON, poster_being_charged: YES_NO },
  dues_billing_or_late_fees: { ...COMMON, poster_being_charged: YES_NO },
  special_assessment_or_reserves: { ...COMMON, poster_being_charged: YES_NO },
  records_or_financial_transparency: { ...COMMON, records_involved: RECORDS },
  architectural_fence_landscape: COMMON,
  governing_documents_or_amendment: COMMON,
  board_meetings_elections_or_votes: COMMON,
  // 被停的是哪一样出入（卡上的事由没有门禁这一项，线上卡的选项没动）。
  parking_or_towing: { ...COMMON, access_or_entry: ["door", "garage", "mail", "amenities", "permit", "none", "unknown"] },
  management_company: COMMON,
  legal_action_or_lawyer: COMMON,
  board_misconduct_or_conflict_of_interest: COMMON,
  noise_or_neighbor_conduct: COMMON,
};

export async function fillDetail(post: string, matters: string[], { call = gateway } = {}): Promise<{ detail: Record<string, string> | null; usd: number }> {
  const cells: Record<string, string[]> = Object.assign({}, ...matters.map((m) => TABLES[m] ?? {}));
  if (!Object.keys(cells).length) return { detail: {}, usd: 0 };
  const tool = { type: "function", function: { name: "fill_form", description: "Fill this form.", parameters: { type: "object", properties: Object.fromEntries(Object.entries(cells).map(([k, v]) => [k, { type: "string", enum: v }])), required: Object.keys(cells) } } };
  const got = await call({ system: "", note: "", messages: [{ role: "user", content: post.slice(-6000) }], tools: [tool], toolChoice: "fill_form", timeout: 20_000, maxTokens: 1500 });
  try {
    const raw = JSON.parse(got?.message.tool_calls?.[0]?.function.arguments ?? "null");
    // 不在选项里的、认不出的不上页。
    return { detail: Object.fromEntries(Object.entries(cells).filter(([k, v]) => v.includes(raw[k]) && raw[k] !== "unknown").map(([k]) => [k, raw[k]])), usd: got?.usd ?? 0 };
  } catch {
    return { detail: null, usd: got?.usd ?? 0 };
  }
}

// 接线表：卡和第二层小表里的哪一格取哪个值 → 哪个功能的哪个栏位取什么值。to 为 "*" 是凡有这个栏位的功能。
export const WIRES: { cell: string; is: string; to: string; set: Record<string, unknown> }[] = [
  { cell: "housing", is: "condo", to: "*", set: { condo: true } },
  ...["door", "garage", "mail", "amenities", "permit"].map((v) => ({ cell: "access_or_entry", is: v, to: "access-cutoff", set: { what: [v] } })),
  { cell: "stage", is: "asked_no_answer", to: "written-answer", set: { silent: true } },
  { cell: "hoa_position", is: "slow_or_ignores", to: "written-answer", set: { silent: true } },
  { cell: "mold_or_health_risk", is: "yes", to: "repair", set: { urgent: true } },
  { cell: "clock", is: "danger_now", to: "repair", set: { urgent: true } },
];
export const wired = (id: string, cells: Record<string, string>) => {
  const has = new Set((manifestById(id)?.fields ?? []).map((f) => f.key));
  return Object.assign({}, ...WIRES.filter((w) => cells[w.cell] === w.is && (w.to === "*" || w.to === id)).map((w) => Object.fromEntries(Object.entries(w.set).filter(([k]) => has.has(k))))) as Record<string, unknown>;
};

/** 接线表没接上的栏位：针对这封信让小模型填它自己的栏位。栏位清单用功能里现成的（about、选项原样给），不另写说明。 */
export async function fillFields(post: string, id: string, done: Record<string, unknown>, { call = gateway } = {}): Promise<{ fields: Record<string, unknown> | null; usd: number }> {
  const props: Record<string, unknown> = {};
  for (const f of manifestById(id)?.fields ?? []) {
    // 州另有来路；称呼落款那几格不影响信里要什么。
    if (f.kind === "state" || ["name", "hoaName", "home"].includes(f.key) || f.key in done) continue;
    const description = ("about" in f && f.about) || f.label;
    props[f.key] = f.kind === "check" ? { type: "boolean", description } : f.kind === "choice" ? { type: "string", description, enum: f.options.map((o) => o.id) } : f.kind === "choices" ? { type: "array", description, items: { type: "string", enum: f.options.map((o) => o.id) } } : { type: "string", description };
  }
  if (!Object.keys(props).length) return { fields: {}, usd: 0 };
  const tool = { type: "function", function: { name: "fill_form", description: "Fill this form.", parameters: { type: "object", properties: props } } };
  const got = await call({ system: "", note: "", messages: [{ role: "user", content: post.slice(-6000) }], tools: [tool], toolChoice: "fill_form", timeout: 30_000, maxTokens: 2000 });
  try {
    const raw = JSON.parse(got?.message.tool_calls?.[0]?.function.arguments ?? "null") as Record<string, unknown>;
    return { fields: Object.fromEntries(Object.entries(raw).filter(([k, v]) => k in props && v !== false && v !== "" && v != null && !(Array.isArray(v) && !v.length))), usd: got?.usd ?? 0 };
  } catch {
    return { fields: null, usd: got?.usd ?? 0 };
  }
}
