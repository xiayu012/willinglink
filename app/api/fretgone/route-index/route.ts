import postgres from "postgres";
import { routeText, type Step } from "@/lib/fretgone/brain/route-text";
import { MODEL, nearRoutes, pickRoutes, unit } from "@/lib/fretgone/brain/similar-routes";
import { readTeam } from "@/lib/fretgone/visit";
import { embeddings } from "@/scripts/paid-batch.mjs";

// 走法库的一次性装载（2026-12-26）：云端没有网关钥匙，所以把待装的行放进临时表 route_staging，由网站整理、编码、写进 route_book。
// 每行只做一次（做完就从临时表删掉），没有临时行就什么也不花。GET ?q= 看一句话取到哪几条，定门槛用。装完这个接口就删。
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request: Request) {
  if (!readTeam(request.headers)) return new Response("not found", { status: 404 });
  const q = new URL(request.url).searchParams.get("q") ?? "";
  const found = await nearRoutes(q);
  const picked = new Set(pickRoutes(found).map((f) => f.steps));
  return Response.json(found.map((f) => ({ d: Math.round(f.d * 1000) / 1000, picked: picked.has(f.steps), endsWhen: f.endsWhen, steps: f.steps })));
}

export async function POST(request: Request) {
  if (!readTeam(request.headers)) return new Response("not found", { status: 404 });
  const url = process.env.POSTGRES_URL?.trim();
  if (!url) return new Response("no database", { status: 503 });
  const sql = postgres(url, { max: 1, idle_timeout: 5, prepare: false });
  try {
    if (!(await sql`select to_regclass('fretgone.route_staging') as t`)[0].t) return Response.json({ added: 0, left: 0 });
    const rows = await sql`select source, ends_when, steps, words from fretgone.route_staging order by source limit 100`;
    const ready = rows.flatMap((r) => {
      const text = routeText(r.ends_when as string, (typeof r.steps === "string" ? JSON.parse(r.steps) : r.steps) as Step[]);
      return text && String(r.words ?? "").trim() ? [{ source: r.source as string, words: String(r.words).slice(0, 4000), ...text }] : [];
    });
    let usd = 0;
    if (ready.length) {
      const embed = embeddings as unknown as (input: string[], o: { model: string; token?: string }) => Promise<unknown>;
      const j = (await embed(ready.map((r) => r.words), { model: MODEL, token: process.env.AI_GATEWAY_API_KEY?.trim() || process.env.VERCEL_OIDC_TOKEN?.trim() })) as { data: { embedding: number[] }[]; usage?: { cost?: number } };
      usd = Number(j.usage?.cost ?? 0);
      for (const [i, r] of ready.entries()) await sql`insert into fretgone.route_book (source, ends_when, steps, vec) values (${r.source}, ${r.endsWhen}, ${r.steps}, ${`[${unit(j.data[i].embedding).join(",")}]`}::halfvec) on conflict (source) do nothing`;
    }
    if (rows.length) await sql`delete from fretgone.route_staging where source in ${sql(rows.map((r) => r.source as string))}`;
    const [{ n }] = await sql`select count(*)::int as n from fretgone.route_staging`;
    return Response.json({ added: ready.length, skipped: rows.length - ready.length, left: n, usd });
  } finally {
    await sql.end().catch(() => {});
  }
}
