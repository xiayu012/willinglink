import { Refused, noteSurveyTap, startSurvey } from "@/lib/fretgone/owner-survey/actions";
import { readTeam, readVid } from "@/lib/fretgone/visit";

export const runtime = "nodejs";
export const maxDuration = 60;

/** 董事写好问题和方案（或任何业主写好几档会费）：只给他自己发信，别的业主要等他在自己的页面上点发出。 */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return Response.json({ error: "Please try again." }, { status: 400 });
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  try {
    const ref = await startSurvey(body, ip, readTeam(request.headers));
    const vid = readVid(request.headers);
    if (vid) await noteSurveyTap(ref, vid);
    return Response.json({ ok: true }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof Refused) return Response.json({ error: error.message }, { status: 400 });
    console.error("Owner survey start failed:", error instanceof Error ? error.message : "error");
    return Response.json({ error: "This service is temporarily unavailable." }, { status: 503 });
  }
}
