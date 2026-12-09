import { recordStep } from "@/lib/fretgone/funnel";

export const runtime = "nodejs";
// 浏览器端检查点，只收白名单流程和步骤。
const FLOWS: Record<string, { steps: Set<string>; ref: RegExp }> = {
  board_meeting: { steps: new Set(["draft_open", "draft_click"]), ref: /^[0-9a-f-]{36}$/ },
  // HOA 罚款异议：选了哪个州、点没点开邮件（detail 只记"州 + hoa/condo"）。
  fine_dispute: { steps: new Set(["state_chosen", "draft_click"]), ref: /^[a-z0-9]{6,12}$/ },
};

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const flow = String(body?.flow || "board_meeting");
  const step = String(body?.step || "");
  const ref = String(body?.ref || "");
  const rule = FLOWS[flow];
  if (!rule || !rule.steps.has(step) || !rule.ref.test(ref)) return new Response(null, { status: 400 });
  const detail = flow === "fine_dispute" ? String(body?.detail || "").replace(/[^A-Za-z .]/g, "").slice(0, 40) || null : null;
  await recordStep(flow, step, ref, detail);
  return new Response(null, { status: 204 });
}
