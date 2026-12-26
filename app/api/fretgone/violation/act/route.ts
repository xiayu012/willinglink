import { after } from "next/server";
import { act, Refused } from "@/lib/fretgone/violation/actions";
import { readVid } from "@/lib/fretgone/visit";
import { askDueStep } from "@/workers/gmail/due-step-call.mjs";

export const runtime = "nodejs";
// 业主回应时在后台叫 AI 在董事的对话里走一步，可能要几分钟。
export const maxDuration = 300;

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return Response.json({ error: "Please try again." }, { status: 400 });
  const due: { vid: string; id: number }[] = [];
  after(() => Promise.all(due.map((d) => askDueStep(d).catch((e) => console.error("Violation reply step not run:", d.id, e instanceof Error ? e.message : "error")))));
  try {
    return Response.json({ ok: true, ...(await act(String(body.key || ""), body, { vid: readVid(request.headers), step: (d) => due.push(d) })) }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof Refused) return Response.json({ error: error.message }, { status: 400 });
    console.error("Violation action failed:", error instanceof Error ? error.message : "error");
    return Response.json({ error: "This service is temporarily unavailable." }, { status: 503 });
  }
}
