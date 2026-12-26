/**
 * 跟他这件事最像的几条走法（fretgone.route_book，读帖积累的；以后我们自己走成的线也写进同一张表，source 以 run: 开头）。
 * 只给内行参考，不是法条。算不出来或没有够像的就返回空，不影响回话。还没接进 brain.ts。
 */
import postgres from "postgres";

export const MODEL = "openai/text-embedding-3-small";
export const DIM = 512;
/** 余弦距离超过这个就算不像。 */
export const FAR = 0.55;
/** 两条走法彼此这么近，当同一件事（同一个人重发），只留一条。 */
const SAME = 0.95;

export const unit = (v: number[]) => {
  const cut = v.slice(0, DIM), n = Math.hypot(...cut) || 1;
  return cut.map((x) => +(x / n).toFixed(4));
};
const cosine = (a: number[], b: number[]) => a.reduce((t, x, i) => t + x * b[i], 0) / (Math.hypot(...a) * Math.hypot(...b) || 1);

export type Found = { endsWhen: string; steps: string; v: number[]; d: number };

export function pickRoutes(found: Found[], far = FAR, most = 3): Found[] {
  const kept: Found[] = [];
  for (const f of [...found].sort((a, b) => a.d - b.d)) {
    if (f.d > far || kept.some((k) => k.steps === f.steps || cosine(k.v, f.v) > SAME)) continue;
    kept.push(f);
    if (kept.length === most) break;
  }
  return kept;
}

export const routeLines = (f: { endsWhen: string; steps: string }) => `${f.steps}\n走到头：${f.endsWhen}`;

let db: ReturnType<typeof postgres> | undefined;

export async function nearRoutes(said: string): Promise<Found[]> {
  const key = process.env.AI_GATEWAY_API_KEY?.trim() || process.env.VERCEL_OIDC_TOKEN?.trim();
  const url = process.env.POSTGRES_URL?.trim();
  const words = said.trim().slice(0, 4000);
  if (!words || !key || !url) return [];
  const res = await fetch("https://ai-gateway.vercel.sh/v1/embeddings", { method: "POST", headers: { authorization: `Bearer ${key}`, "content-type": "application/json" }, body: JSON.stringify({ model: MODEL, input: words }), signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`route embed ${res.status}`);
  const { data } = (await res.json()) as { data: { embedding: number[] }[] };
  const q = `[${unit(data[0].embedding).join(",")}]`;
  db ??= postgres(url, { max: 1, idle_timeout: 5, prepare: false });
  const rows = await db`select ends_when, steps, vec::text as vec, vec <=> ${q}::halfvec as d from fretgone.route_book order by vec <=> ${q}::halfvec limit 12`;
  return rows.map((r) => ({ endsWhen: r.ends_when as string, steps: r.steps as string, v: JSON.parse(r.vec as string) as number[], d: Number(r.d) }));
}

export async function similarRoutes(said: string): Promise<string[]> {
  try {
    return pickRoutes(await nearRoutes(said)).map(routeLines);
  } catch (e) {
    console.warn("similar routes failed", e instanceof Error ? e.message.slice(0, 200) : "unknown");
    return [];
  }
}
