import { isToken, withSql } from "@/lib/fretgone/handoff";
import { gateway } from "@/lib/fretgone/brain/gateway";
import { cleanShared, redact } from "@/lib/fretgone/share";
import { overLimit } from "@/lib/fretgone/violation/store";
import { readTeam, readVid } from "@/lib/fretgone/visit";

// 分享一段回答（lib/fretgone/share.ts）：make 抹掉私事、做出链接，open / asked 记带来了谁。
// 链接的串是浏览器先定好的（他点了就能复制），这里先记一笔 making，抹完再记 made；抹不成记 failed，那一页打不开。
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
    if (op === "make") {
      const token = body.token, shared = cleanShared(body.shared);
      if (!isToken(token)) return no("Bad request");
      if (!shared) return no("There is nothing to share.");
      if (await over("make")) return no(FULL, 429);
      const note = (step: "making" | "made" | "failed", detail: string | null) => withSql((sql) => sql`insert into fretgone.funnel_event (flow, step, ref, detail, vid) values ('share', ${step}, ${token}, ${detail}, ${vid})`);
      // 这个串用过就不再收：别人的链接改不了。
      const taken = await withSql((sql) => sql`select 1 from fretgone.funnel_event where flow = 'share' and ref = ${token} limit 1`);
      if (taken.length) return no("Bad request");
      await note("making", null);
      let seen = await redact(gateway, shared.text, shared.found);
      if (!seen.checked) seen = await redact(gateway, shared.text, shared.found);
      if (!seen.checked) {
        await note("failed", null);
        return no("That link did not work. Please share again.", 502);
      }
      await note("made", JSON.stringify({ ...shared, title: seen.title, text: seen.text, found: seen.found }));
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
