import { isToken, newToken, withSql } from "@/lib/fretgone/handoff";
import { gateway } from "@/lib/fretgone/brain/gateway";
import { cleanShared, redact } from "@/lib/fretgone/share";
import { overLimit } from "@/lib/fretgone/violation/store";
import { readTeam, readVid } from "@/lib/fretgone/visit";

// 分享一段回答（lib/fretgone/share.ts）：preview 抹掉私事给他看，make 做出链接，open / asked 记带来了谁。
export const dynamic = "force-dynamic";

const no = (error: string, status = 400) => Response.json({ error }, { status });
const FULL = "That is the limit for today. Please try again tomorrow.";

export async function POST(request: Request) {
  const vid = readVid(request.headers), ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown", team = readTeam(request.headers);
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || !vid) return no("Bad request");
  const op = String(body.op ?? "");
  try {
    const over = (kind: string) => withSql((sql) => overLimit(sql, `share-${kind}:${ip}`, team ? 100 : 10));
    if (op === "preview") {
      if (await over("preview")) return no(FULL, 429);
      return Response.json(await redact(gateway, String(body.question ?? ""), String(body.text ?? "")));
    }
    if (op === "make") {
      const shared = cleanShared(body.shared);
      if (!shared) return no("There is nothing to share.");
      if (await over("make")) return no(FULL, 429);
      const token = newToken();
      await withSql((sql) => sql`insert into fretgone.funnel_event (flow, step, ref, detail, vid) values ('share', 'made', ${token}, ${JSON.stringify(shared)}, ${vid})`);
      return Response.json({ token });
    }
    if ((op === "open" || op === "asked") && isToken(body.token)) {
      const token = body.token;
      // 同一个浏览器同一样只记一次。
      await withSql((sql) => sql`insert into fretgone.funnel_event (flow, step, ref, vid) select 'share', ${op}, ${token}, ${vid} where not exists (select 1 from fretgone.funnel_event where flow = 'share' and step = ${op} and ref = ${token} and vid = ${vid})`);
      return Response.json({ ok: true });
    }
    return no("Bad request");
  } catch (e) {
    console.warn("share failed", e instanceof Error ? e.message.slice(0, 160) : "unknown");
    return no("Something went wrong on our side. Please try again in a few minutes.", 500);
  }
}
