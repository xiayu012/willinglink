import { after } from "next/server";
import { act, flushWho, Refused } from "@/lib/fretgone/who-handles/actions";
import { readVid } from "@/lib/fretgone/visit";
import { runDue } from "@/workers/gmail/who-handles.mjs";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return Response.json({ error: "Please try again." }, { status: 400 });
  try {
    const { said, ref, due } = await act(String(body.key || ""), body, readVid(request.headers));
    after(() => flushWho(ref).catch((e) => console.error("Who handles mail failed:", e instanceof Error ? e.message : "error")));
    after(() => runDue(due));
    return Response.json({ ok: true, said }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof Refused) return Response.json({ error: error.message }, { status: 400 });
    console.error("Who handles action failed:", error instanceof Error ? error.message : "error");
    return Response.json({ error: "This service is temporarily unavailable." }, { status: 503 });
  }
}
