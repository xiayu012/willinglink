import { readTeam, readVid } from "@/lib/fretgone/visit";
import { Refused, startCase } from "@/lib/fretgone/violation/actions";
import { startEvidence } from "@/lib/fretgone/violation/evidence";

export const runtime = "nodejs";

/** 董事从违规通知那一页开一个案子，或业主从“请法院叫停”开一本证据册（evidence: true）：都先只给他自己发信。 */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return Response.json({ error: "Please try again." }, { status: 400 });
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  try {
    if (body.evidence === true) await startEvidence(body, ip, readTeam(request.headers), readVid(request.headers));
    else await startCase(body, ip, readTeam(request.headers));
    return Response.json({ ok: true }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof Refused) return Response.json({ error: error.message }, { status: 400 });
    console.error("Violation start failed:", error instanceof Error ? error.message : "error");
    return Response.json({ error: "This service is temporarily unavailable." }, { status: 503 });
  }
}
