import { timingSafeEqual } from "node:crypto";
import postgres from "postgres";

// 章程样本的段落入库（scripts/ccr/index.mjs 在 GitHub 上跑，用共享密钥认人；仓库里没有数据库连接，所以经这里写）。
export const dynamic = "force-dynamic";
export const maxDuration = 60;

type Row = { id: string; state: string; doc: string; name: string; kind: string; url: string; body: string; v: number[] };
const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
const good = (r: Row) => /^[a-f0-9]{40}$/.test(r?.id) && /^[A-Z]{2}$/.test(r.state) && /^[a-f0-9]{12}$/.test(r.doc) && typeof r.body === "string" && r.body.length <= 3000 && Array.isArray(r.v) && r.v.length === 512 && r.v.every(Number.isFinite);

export async function POST(request: Request) {
  const secret = process.env.FEATURE_PIPELINE_SECRET?.trim();
  if (!secret || !same(request.headers.get("x-pipeline-secret") || "", secret)) return new Response("unauthorized", { status: 401 });
  const body = (await request.json().catch(() => ({}))) as { have?: boolean; rows?: Row[] };
  const url = process.env.POSTGRES_URL?.trim();
  if (!url) return new Response("no database", { status: 503 });
  const sql = postgres(url, { max: 1, idle_timeout: 5, prepare: false });
  try {
    if (body.have) return Response.json({ docs: (await sql`select distinct doc from fretgone.sample_passage`).map((r) => r.doc) });
    const rows = body.rows ?? [];
    if (!rows.length || rows.length > 200 || !rows.every(good)) return new Response("bad rows", { status: 400 });
    // 一份文件的段落在同一次请求里一起写：中途断了就整份没有，下次重做，不会留半份。
    await sql.begin(async (tx) => {
      for (const r of rows) await tx`insert into fretgone.sample_passage (id, state, doc, name, kind, url, body, v)
        values (${r.id}, ${r.state}, ${r.doc}, ${String(r.name).slice(0, 200)}, ${String(r.kind ?? "").slice(0, 80)}, ${String(r.url ?? "").slice(0, 500)}, ${r.body}, ${`[${r.v.join(",")}]`}::halfvec) on conflict (id) do nothing`;
    });
    return Response.json({ added: rows.length });
  } finally {
    await sql.end().catch(() => {});
  }
}
