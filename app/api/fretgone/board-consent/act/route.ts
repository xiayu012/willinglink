import { after } from "next/server";
import { act, type Due } from "@/lib/fretgone/board-consent/actions";
import { Refused } from "@/lib/fretgone/violation/actions";
import { readVid } from "@/lib/fretgone/visit";
import { askDueStep } from "@/workers/gmail/due-step-call.mjs";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return Response.json({ error: "Please try again." }, { status: 400 });
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  try {
    const step = (due: Due) => after(() => askDueStep(due).catch((e: Error) => console.error("Consent step not run:", due.id, e.message)));
    return Response.json({ ok: true, ...(await act(String(body.key || ""), body, ip, { vid: readVid(request.headers), step })) }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof Refused) return Response.json({ error: error.message }, { status: 400 });
    console.error("Board consent action failed:", error instanceof Error ? error.message : "error");
    return Response.json({ error: "This service is temporarily unavailable." }, { status: 503 });
  }
}
