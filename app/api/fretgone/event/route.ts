import { recordStep } from "@/lib/fretgone/funnel";

export const runtime = "nodejs";
// 浏览器端检查点，只收白名单步骤。
const STEPS = new Set(["draft_open", "draft_click"]);

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const step = String(body?.step || "");
  const ref = String(body?.ref || "");
  if (!STEPS.has(step) || !/^[0-9a-f-]{36}$/.test(ref)) return new Response(null, { status: 400 });
  await recordStep("board_meeting", step, ref);
  return new Response(null, { status: 204 });
}
