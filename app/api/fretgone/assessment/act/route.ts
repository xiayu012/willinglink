import { after } from "next/server";
import { act, Refused } from "@/lib/fretgone/assessment/actions";
import { readVid } from "@/lib/fretgone/visit";
import { askDueStep } from "@/workers/gmail/due-step-call.mjs";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return Response.json({ error: "Please try again." }, { status: 400 });
  try {
    return Response.json({ ok: true, ...(await act(String(body.key || ""), body, readVid(request.headers) ?? "", (due) => after(() => askDueStep(due).catch((e: Error) => console.error("Special assessment step not run:", due.id, e.message))))) }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof Refused) return Response.json({ error: error.message }, { status: 400 });
    console.error("Special assessment action failed:", error instanceof Error ? error.message : "error");
    return Response.json({ error: "This service is temporarily unavailable." }, { status: 503 });
  }
}
