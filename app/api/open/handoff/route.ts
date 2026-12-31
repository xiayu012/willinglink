import { cleanHanded, isToken, look, newToken, withSql } from "@/lib/fretgone/handoff";
import { notSent, signedBy } from "@/lib/fretgone/brain/hands/connect";
import { run as sendLetter } from "@/lib/fretgone/brain/hands/send-letter";
import { overLimit } from "@/lib/fretgone/violation/store";
import { readTeam, readVid } from "@/lib/fretgone/visit";

// 转手给本人的链接（lib/fretgone/handoff.ts）：做一个、认领、收回、查走到哪了、替本人寄（发确认信，回 YES 才寄出）。
export const dynamic = "force-dynamic";

const no = (error: string, status = 400) => Response.json({ error }, { status });

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token"), vid = readVid(request.headers);
  if (!isToken(token)) return no("Bad request");
  const got = await withSql((sql) => look(sql, token)).catch(() => undefined);
  if (!got?.handed) return no("not_found", 404);
  const mine = Boolean(vid) && got.maker === vid, taken = Boolean(vid) && got.taker === vid;
  // 没认领之前只说是谁写的；内容认领了才给，给认领的那一个浏览器。
  return Response.json({ status: got.status, mine, taken, from: got.handed.from, zh: got.handed.zh, ...(taken && got.status !== "revoked" ? { handed: got.handed } : {}) }, { headers: { "cache-control": "no-store" } });
}

export async function POST(request: Request) {
  const vid = readVid(request.headers), ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown", team = readTeam(request.headers);
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || !vid) return no("Bad request");
  const op = String(body.op ?? "");
  try {
    if (op === "make") {
      const handed = cleanHanded(body.handed);
      if (!handed) return no("There is no letter to send.");
      const token = newToken();
      const full = await withSql(async (sql) => {
        if (await overLimit(sql, `handoff:${ip}`, team ? 100 : 10)) return true;
        await sql`insert into fretgone.funnel_event (flow, step, ref, detail, vid) values ('handoff', 'made', ${token}, ${JSON.stringify(handed)}, ${vid})`;
        return false;
      });
      return full ? no("That is the limit for today. Please try again tomorrow.", 429) : Response.json({ token });
    }
    const token = body.token;
    if (!isToken(token)) return no("Bad request");
    if (op === "claim" || op === "revoke" || op === "sent") {
      const done = await withSql((sql) => sql.begin(async (tx) => {
        // 同一个链接一次只让一个人动：认领只成一次。
        await tx`select pg_advisory_xact_lock(hashtext(${token}))`;
        const got = await look(tx as never, token);
        const add = (step: string) => tx`insert into fretgone.funnel_event (flow, step, ref, vid) values ('handoff', ${step}, ${token}, ${vid})`;
        if (!got.handed || got.status === "revoked") return false;
        if (op === "revoke") { if (got.maker !== vid || got.taker) return false; await add("revoked"); return true; }
        if (op === "claim") { if (got.maker === vid || (got.taker && got.taker !== vid)) return false; if (!got.taker) await add("claimed"); return true; }
        if (got.taker !== vid) return false;
        if (got.status !== "sent") await add("sent");
        return true;
      }));
      return done ? Response.json({ ok: true }) : no("This link can no longer do that.", 409);
    }
    if (op === "send") {
      const got = await withSql((sql) => look(sql, token));
      if (!got.handed || got.taker !== vid || got.status === "revoked") return no("This link can no longer do that.", 409);
      const to = String(body.to ?? "").split(/[,;\s]+/).filter(Boolean).slice(0, 5), email = String(body.email ?? "").trim().toLowerCase(), name = String(body.name ?? "").trim();
      // 落款那一格“[Your name]”用他填的名字，不让他同一个名字填两遍。
      const letter = name ? signedBy(String(body.letter ?? ""), name) : String(body.letter ?? "");
      const out = await sendLetter({ to, subject: String(body.subject ?? ""), letter, their_name: name, their_email: email }, { key: `web:${vid}`, said: `${email} ${to.join(" ")}`, ip, team, cid: token.slice(0, 12), exact: true, unchecked: false });
      return out.sent_to ? Response.json({ sentTo: out.sent_to }) : no(notSent(out, got.handed.zh));
    }
    return no("Bad request");
  } catch (e) {
    console.warn("handoff failed", e instanceof Error ? e.message.slice(0, 160) : "unknown");
    return no("Something went wrong on our side. Please try again in a few minutes.", 500);
  }
}
