import { startConsent } from "@/lib/fretgone/board-consent/actions";
import { Refused } from "@/lib/fretgone/violation/actions";
import { readTeam } from "@/lib/fretgone/visit";

export const runtime = "nodejs";
export const maxDuration = 60;

/** 董事列好事项：只给他自己发信，别的董事要等他在自己的页面上点发出。 */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return Response.json({ error: "Please try again." }, { status: 400 });
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  try {
    await startConsent(body, ip, readTeam(request.headers));
    return Response.json({ ok: true }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof Refused) return Response.json({ error: error.message }, { status: 400 });
    console.error("Board consent start failed:", error instanceof Error ? error.message : "error");
    return Response.json({ error: "This service is temporarily unavailable." }, { status: 503 });
  }
}
