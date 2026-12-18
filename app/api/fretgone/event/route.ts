import { MANIFESTS } from "@/lib/fretgone/features/defs";
import { flowOf } from "@/lib/fretgone/features/registry";
import { recordStep } from "@/lib/fretgone/funnel";
import { readVid } from "@/lib/fretgone/visit";

export const runtime = "nodejs";
// 浏览器端检查点，只收白名单流程和步骤。
const FLOWS: Record<string, { steps: Set<string>; ref: RegExp }> = {
  board_meeting: { steps: new Set(["draft_open", "draft_click"]), ref: /^[0-9a-f-]{36}$/ },
  // HOA 罚款异议：选了哪个州、点没点开邮件（detail 只记"州 + hoa/condo"）。
  fine_dispute: { steps: new Set(["state_chosen", "draft_click"]), ref: /^[a-z0-9]{6,12}$/ },
  // 2026-12-10：联名请愿开特别会议、纠正 HOA 账户、紧急维修值班（detail 只记州或勾选的问题类型）。
  special_meeting: { steps: new Set(["state_chosen", "draft_click"]), ref: /^[a-z0-9]{6,12}$/ },
  // 2026-12-13：补齐董事会空位（detail 只记州）。
  board_seats: { steps: new Set(["state_chosen", "draft_click"]), ref: /^[a-z0-9]{6,12}$/ },
  account_dispute: { steps: new Set(["state_chosen", "draft_click"]), ref: /^[a-z0-9]{6,12}$/ },
  emergency_plan: { steps: new Set(["draft_click"]), ref: /^[a-z0-9]{6,12}$/ },
  // 直接告诉承包商（没有后台流程，ref 固定为 home；detail 只记哪种情况）。
  contractor_notice: { steps: new Set(["situation_chosen", "draft_click"]), ref: /^home$/ },
  follow_up: { steps: new Set(["state_chosen", "draft_click"]), ref: /^[a-z0-9]{6,12}$/ },
  ev_charger: { steps: new Set(["state_chosen", "draft_click"]), ref: /^[a-z0-9]{6,12}$/ },
  repair: { steps: new Set(["state_chosen", "draft_click"]), ref: /^[a-z0-9]{6,12}$/ },
  // 2026-12-16：邻居家漏水到我家（业主对业主，没有后台流程；detail 只记州）。
  // 2026-12-16：“水进来了，从哪开始”入口（ref 固定为 home；detail 只记选了哪一项）。
  water_start: { steps: new Set(["choice_made", "go_click"]), ref: /^home$/ },
  // 2026-12-16：邻居不守规矩（噪音、烟味、施工时间、租客、垃圾；没有后台流程，detail 只记州）。
  neighbor_rules: { steps: new Set(["state_chosen", "draft_click"]), ref: /^[a-z0-9]{6,12}$/ },
  // 2026-12-16：卖房要 HOA 文件（没有后台流程，detail 只记州）。
  resale_docs: { steps: new Set(["state_chosen", "draft_click"]), ref: /^[a-z0-9]{6,12}$/ },
  // 2026-12-16：申请批准修改自己的单元（没有后台流程，detail 只记州）。
  change_request: { steps: new Set(["state_chosen", "draft_click"]), ref: /^[a-z0-9]{6,12}$/ },
  // 2026-12-16：董事或管理公司与承包商有利益关系（没有后台流程，detail 只记州）。
  conflict_notice: { steps: new Set(["state_chosen", "draft_click"]), ref: /^[a-z0-9]{6,12}$/ },
  // 2026-12-16：首页搜索框（Ask 机器人搬过来；detail 不记用户输入，只记是点了例子还是自己提交）。
  ask_search: { steps: new Set(["submit", "chip", "answer", "skip", "cart_toggle", "cart_start", "cart_next"]), ref: /^home$/ },
  // 2026-12-16：想出租房子，HOA 有租赁上限（没有后台流程，detail 只记州）。
  rental_request: { steps: new Set(["state_chosen", "draft_click"]), ref: /^[a-z0-9]{6,12}$/ },
  // 2026-12-16：会费涨幅/特别摊派（没有后台流程，detail 只记州）。
  assessment_increase: { steps: new Set(["state_chosen", "draft_click"]), ref: /^[a-z0-9]{6,12}$/ },
  // 2026-12-16：HOA 拖了我的车（没有后台流程，detail 只记州）。
  tow_notice: { steps: new Set(["state_chosen", "draft_click"]), ref: /^[a-z0-9]{6,12}$/ },
  // 2026-12-16：管理公司不作为（没有后台流程，detail 只记州）。
  management_company: { steps: new Set(["state_chosen", "draft_click"]), ref: /^[a-z0-9]{6,12}$/ },
  // 2026-12-17：要求 HOA 出示权力来源（没有后台流程）。
  authority_request: { steps: new Set(["typed_email", "draft_click"]), ref: /^[a-z0-9]{6,12}$/ },
  // 2026-12-17：自由写信（不记写的内容，detail 只记收信人类型）。
  free_letter: { steps: new Set(["write_click", "draft_click"]), ref: /^[a-z0-9]{6,12}$/ },
  // 2026-12-17：董事会不开会不通知（没有后台流程，detail 只记州）。
  open_meetings: { steps: new Set(["state_chosen", "draft_click"]), ref: /^[a-z0-9]{6,12}$/ },
  // 2026-12-17：没经同意动了我的房子（没有后台流程，不记内容）。
  // 2026-12-17：储备金研究和预算（没有后台流程，detail 只记州）。
  reserve_study: { steps: new Set(["state_chosen", "draft_click"]), ref: /^[a-z0-9]{6,12}$/ },
  // 2026-12-17：董事会选举（没有后台流程，detail 只记州）。
  board_election: { steps: new Set(["state_chosen", "draft_click"]), ref: /^[a-z0-9]{6,12}$/ },
  // 2026-12-17：业主一起解散或修改章程（没有后台流程，detail 只记目标或收件人类别）。
  group_action: { steps: new Set(["goal_chosen", "draft_click"]), ref: /^[a-z0-9]{6,12}$/ },
  // 2026-12-17：开发商控制 HOA，要求移交（没有后台流程，不记内容）。
  developer_turnover: { steps: new Set(["draft_click"]), ref: /^[a-z0-9]{6,12}$/ },
  // 2026-12-17：选择性执法（没有后台流程，不记内容）。
  // 2026-12-17：街上停车的授权（没有后台流程，不记内容）。
  // 2026-12-17：门禁等被停用（没有后台流程，不记内容）。
  access_cutoff: { steps: new Set(["draft_click"]), ref: /^[a-z0-9]{6,12}$/ },
  // 2026-12-17：大工程先看合同和报价（没有后台流程，不记内容）。
  project_oversight: { steps: new Set(["draft_click"]), ref: /^[a-z0-9]{6,12}$/ },
  // 2026-12-17：没投票就改规则（没有后台流程，不记内容）。
  rules_vote: { steps: new Set(["draft_click"]), ref: /^[a-z0-9]{6,12}$/ },
  // 2026-12-17：董事给逾期业主的提醒（没有后台流程，不记内容）。
  board_dues_notice: { steps: new Set(["draft_click"]), ref: /^[a-z0-9]{6,12}$/ },
  neighbor_leak: { steps: new Set(["state_chosen", "draft_click"]), ref: /^[a-z0-9]{6,12}$/ },
  // 2026-12-12：要求 HOA 履行财务义务（走联名信）、Injunctive relief（请法院命令 HOA）。detail 只记州。
  financial_obligations: { steps: new Set(["state_chosen", "draft_click"]), ref: /^[a-z0-9]{6,12}$/ },
  injunctive_relief: { steps: new Set(["state_chosen", "draft_click"]), ref: /^[a-z0-9]{6,12}$/ },
  // 2026-12-12 xia：六个「有推动力」的功能（owner-powers.mjs）。detail 只记州（和勾了几项）。
  ...Object.fromEntries(
    ["reverse_rule", "hold_meeting", "hold_election", "reject_budget", "hoa_audit", "binding_order"].map((f) => [f, { steps: new Set(["state_chosen", "draft_click"]), ref: /^[a-z0-9]{6,12}$/ }]),
  ),  // 说明书功能（lib/fretgone/features/defs）：每个自动有“选了州、点开了邮件”两步，加功能不用来这里登记。
  ...Object.fromEntries(MANIFESTS.map((m) => [flowOf(m), { steps: new Set(["state_chosen", "draft_click"]), ref: /^[a-z0-9]{6,12}$/ }])),
};

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const flow = String(body?.flow || "board_meeting");
  const step = String(body?.step || "");
  const ref = String(body?.ref || "");
  const rule = FLOWS[flow];
  if (!rule || !rule.steps.has(step) || !rule.ref.test(ref)) return new Response(null, { status: 400 });
  const detail = ["fine_dispute", "board_seats", "special_meeting", "account_dispute", "financial_obligations", "injunctive_relief", "reverse_rule", "hold_meeting", "hold_election", "reject_budget", "hoa_audit", "binding_order"].includes(flow) ? String(body?.detail || "").replace(/[^A-Za-z .,]/g, "").slice(0, 60) || null : null;
  await recordStep(flow, step, ref, detail, readVid(request.headers));
  return new Response(null, { status: 204 });
}
