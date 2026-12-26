import postgres from "postgres";
import { isBill } from "@/lib/fretgone/brain/law-search";
import { parseCites, pickPassage, type Cite, type Passage } from "@/lib/fretgone/brain/route-law";
import { routeText, type Step } from "@/lib/fretgone/brain/route-text";
import { MODEL, nearRoutes, pickRoutes, unit } from "@/lib/fretgone/brain/similar-routes";
import { readTeam } from "@/lib/fretgone/visit";
import { embeddings } from "@/scripts/paid-batch.mjs";

// 走法库的一次性装载（2026-12-26）：云端没有网关钥匙，所以由网站从研究库读（用项目里本来就配好的连接）、整理、对上法条库、编码、写进 route_book。
// ?after=<帖子编号> 一批 100 行往后走；已经装过的不再编码。GET ?q= 看一句话取到哪几条，定门槛用。装完这个接口就删。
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
  const after = new URL(request.url).searchParams.get("after") ?? "";
  const open = (u: string) => postgres(u, { max: 1, idle_timeout: 5, prepare: false });
  const sql = open(url);
  let from: ReturnType<typeof open> | undefined;
  try {
    for (const u of [process.env.DB_POSTGRES_URL?.trim(), url]) {
      if (!u) continue;
      const tried = open(u);
      if ((await tried`select to_regclass('public.post_chain') as t`)[0].t) { from = tried; break; }
      await tried.end().catch(() => {});
    }
    if (!from) return new Response("no research library", { status: 503 });
    const rows = await from`select c.post_id, c.ends_when, c.steps, left(coalesce(p.title, '') || ' ' || coalesce(p.body, ''), 4000) as words
      from public.post_chain c join public.post p on p.id = c.post_id
      where c.post_id > ${after} and c.reader is distinct from '作废' and coalesce(c.ends_when, '') <> '' and jsonb_typeof(c.steps) = 'array'
      order by c.post_id limit 100`;
    const had = new Set(rows.length ? (await sql`select source from fretgone.route_book where source in ${sql(rows.map((r) => `post:${r.post_id}`))}`).map((r) => r.source as string) : []);
    const ready = rows.flatMap((r) => {
      const source = `post:${r.post_id}`;
      const text = had.has(source) ? undefined : routeText(r.ends_when as string, (typeof r.steps === "string" ? JSON.parse(r.steps) : r.steps) as Step[]);
      return text && String(r.words).trim() ? [{ source, words: String(r.words), ...text }] : [];
    });
    // 条号去法条库里找以它开头的段落；同一批里问过的不再问。
    const found = new Map<string, string>();
    const lookup = async (c: Cite) => {
      const key = `${c.state} ${c.act ?? ""} ${c.sec}`;
      if (!found.has(key)) {
        const some = (await sql`select id, url, body from fretgone.law_passage where state = ${c.state} and strpos(body, ${c.sec}) > 0 limit 200`) as unknown as Passage[];
        found.set(key, pickPassage(c, some.filter((p) => !isBill(p.url ?? "")))?.id ?? "");
      }
      return found.get(key)!;
    };
    let usd = 0;
    if (ready.length) {
      const embed = embeddings as unknown as (input: string[], o: { model: string; token?: string }) => Promise<unknown>;
      const j = (await embed(ready.map((r) => r.words), { model: MODEL, token: process.env.AI_GATEWAY_API_KEY?.trim() || process.env.VERCEL_OIDC_TOKEN?.trim() })) as { data: { embedding: number[] }[]; usage?: { cost?: number } };
      usd = Number(j.usage?.cost ?? 0);
      for (const [i, r] of ready.entries()) {
        const known = [...new Set(r.laws.flatMap((l) => parseCites(l).map((c) => c.state)).filter((s) => s !== "US"))];
        const cites = [];
        for (const [line, law] of r.laws.entries()) {
          for (const c of parseCites(law, known.length === 1 ? known[0] : "")) {
            const id = await lookup(c);
            if (id) cites.push({ line, ...c, id });
          }
        }
        await sql`insert into fretgone.route_book (source, ends_when, steps, cites, vec) values (${r.source}, ${r.endsWhen}, ${r.steps}, ${JSON.stringify(cites)}::jsonb, ${`[${unit(j.data[i].embedding).join(",")}]`}::halfvec) on conflict (source) do nothing`;
      }
    }
    return Response.json({ read: rows.length, added: ready.length, next: rows.length === 100 ? rows.at(-1)!.post_id : "", usd });
  } finally {
    await from?.end().catch(() => {});
    await sql.end().catch(() => {});
  }
}
