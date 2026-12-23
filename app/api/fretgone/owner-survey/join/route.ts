import { after } from "next/server";
import { flushSurvey, joinSurvey, Refused } from "@/lib/fretgone/owner-survey/actions";
import { readTeam } from "@/lib/fretgone/visit";

export const runtime = "nodejs";
export const maxDuration = 60;

/** 邻居从转发的链接把自己家加进来：他自己的链接只寄到他填的邮箱，不在网页上给。 */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return Response.json({ error: "Please try again." }, { status: 400 });
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  try {
    const ref = await joinSurvey(String(body.key || ""), body, ip, readTeam(request.headers));
    after(() => flushSurvey(ref).catch((e) => console.error("Owner survey mail failed:", e instanceof Error ? e.message : "error")));
    return Response.json({ ok: true }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof Refused) return Response.json({ error: error.message }, { status: 400 });
    console.error("Owner survey join failed:", error instanceof Error ? error.message : "error");
    return Response.json({ error: "This service is temporarily unavailable." }, { status: 503 });
  }
}
