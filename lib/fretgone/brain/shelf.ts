import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import postgres from "postgres";
import { PDFDocument } from "pdf-lib";

// 用户自己的资料架（2026-12-22 jimmy：“你这个办法我同意”）：章程、细则、规则手册上传一次，切段嵌入，只属于这一个人。
// AI 像查州法一样先查它（read_my_documents），查不到才说“你们的文件里没找到”。隔离靠架子编号，编号带签名，只在这个人的会话里。
export type ShelfRef = { id: string; key: string; names: string[] };

const MODEL = "alibaba/qwen3-embedding-8b";
const DIM = 512;
const MAX_PASSAGES = 400;
const PAGES_PER_CHUNK = 6;
const MAX_CHUNKS = 14;
const GATEWAY = "https://ai-gateway.vercel.sh/v1";

const sign = (id: string) => createHmac("sha256", process.env.FEATURE_PIPELINE_SECRET?.trim() || "no-secret").update(`shelf:${id}`).digest("hex").slice(0, 24);
export const signedShelf = (s: unknown): s is ShelfRef => {
  const r = s as ShelfRef | null;
  if (!r || typeof r.id !== "string" || !/^[a-f0-9-]{36}$/.test(r.id) || typeof r.key !== "string" || !Array.isArray(r.names)) return false;
  const want = sign(r.id);
  return r.key.length === want.length && timingSafeEqual(Buffer.from(r.key), Buffer.from(want));
};
export const cleanShelf = (s: unknown): ShelfRef | undefined => (signedShelf(s) ? { id: s.id, key: s.key, names: s.names.filter((n) => typeof n === "string").map((n) => n.slice(0, 80)).slice(-8) } : undefined);

const authKey = () => process.env.AI_GATEWAY_API_KEY?.trim() || process.env.VERCEL_OIDC_TOKEN?.trim();
let db: ReturnType<typeof postgres> | undefined;
const sql = () => (db ??= postgres(process.env.POSTGRES_URL!.trim(), { max: 1, idle_timeout: 5, prepare: false }));

/** 按段落切，约一千四百字一段，标题行（“ARTICLE V”“Section 3.2”）跟着下一段走。 */
export function chunk(text: string): string[] {
  const paras = text.replace(/\r/g, "").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const out: string[] = [];
  let cur = "";
  for (const p of paras) {
    if (cur && (cur + "\n\n" + p).length > 1400) { out.push(cur); cur = ""; }
    if (p.length > 1800) {
      for (let i = 0; i < p.length; i += 1400) out.push((cur ? cur + "\n\n" : "") + p.slice(i, i + 1400)), (cur = "");
      continue;
    }
    cur = cur ? `${cur}\n\n${p}` : p;
  }
  if (cur) out.push(cur);
  return out;
}

export async function embed(inputs: string[]): Promise<number[][]> {
  const key = authKey();
  if (!key) throw new Error("no key");
  const out: number[][] = [];
  for (let i = 0; i < inputs.length; i += 32) {
    const res = await fetch(`${GATEWAY}/embeddings`, { method: "POST", headers: { authorization: `Bearer ${key}`, "content-type": "application/json" }, body: JSON.stringify({ model: MODEL, input: inputs.slice(i, i + 32) }), signal: AbortSignal.timeout(30_000) });
    if (!res.ok) throw new Error(`shelf embed ${res.status}`);
    const { data } = (await res.json()) as { data: { embedding: number[] }[] };
    for (const d of data) { const v = d.embedding.slice(0, DIM), n = Math.hypot(...v) || 1; out.push(v.map((x) => x / n)); }
  }
  return out;
}
const lit = (v: number[]) => `[${v.map((x) => x.toFixed(4)).join(",")}]`;

/** 一个文件变成文字：文本直接用；PDF 按页切成小块交给读图的模型逐字抄，再接起来。读不了返回空。 */
export async function fileText(f: { name?: string; type?: string; data?: string }): Promise<{ text: string; usd: number }> {
  const type = String(f.type ?? "").toLowerCase().split(";")[0];
  const data = String(f.data ?? "");
  if (!data) return { text: "", usd: 0 };
  if (/^text\//.test(type)) return { text: Buffer.from(data, "base64").toString("utf8"), usd: 0 };
  if (type !== "application/pdf") return { text: "", usd: 0 };
  const key = authKey();
  if (!key) return { text: "", usd: 0 };
  const src = await PDFDocument.load(Buffer.from(data, "base64"), { ignoreEncryption: true });
  const pages = src.getPageCount();
  const jobs: Promise<{ text: string; usd: number }>[] = [];
  for (let from = 0, n = 0; from < pages && n < MAX_CHUNKS; from += PAGES_PER_CHUNK, n++) {
    jobs.push((async () => {
      const part = await PDFDocument.create();
      const idx = Array.from({ length: Math.min(PAGES_PER_CHUNK, pages - from) }, (_, i) => from + i);
      (await part.copyPages(src, idx)).forEach((p) => part.addPage(p));
      const b64 = Buffer.from(await part.save()).toString("base64");
      const res = await fetch(`${GATEWAY}/chat/completions`, { method: "POST", headers: { authorization: `Bearer ${key}`, "content-type": "application/json" }, signal: AbortSignal.timeout(90_000), body: JSON.stringify({ model: process.env.FRETGONE_BRAIN_MODEL?.trim() || "openai/gpt-6-luna", max_tokens: 8000, messages: [{ role: "user", content: [{ type: "text", text: "Copy out the full text of these pages exactly as written, in reading order, keeping article and section numbers and headings. No commentary." }, { type: "file", file: { data: b64, media_type: "application/pdf", filename: "part.pdf" } }] }] }) });
      if (!res.ok) return { text: "", usd: 0 };
      const j = await res.json();
      return { text: String(j.choices?.[0]?.message?.content ?? "").trim(), usd: Number(j.usage?.cost ?? 0) };
    })().catch(() => ({ text: "", usd: 0 })));
  }
  const got = await Promise.all(jobs);
  return { text: got.map((g) => g.text).filter(Boolean).join("\n\n"), usd: got.reduce((n, g) => n + g.usd, 0) };
}

/** 把一份文件的文字放上这个人的架子。返回新的架子凭条；放不上返回原来的。 */
export async function shelfAdd(ref: ShelfRef | undefined, name: string, text: string): Promise<ShelfRef | undefined> {
  if (!process.env.POSTGRES_URL?.trim() || !authKey()) return ref;
  const clean = name.replace(/[\r\n\[\]]/g, " ").slice(0, 80) || "document";
  const parts = chunk(text).slice(0, MAX_PASSAGES);
  if (!parts.length) return ref;
  const id = ref?.id ?? randomUUID();
  try {
    const vs = await embed(parts);
    const s = sql();
    await s`delete from fretgone.user_shelf where shelf = ${id} and name = ${clean}`;
    for (let i = 0; i < parts.length; i++) await s`insert into fretgone.user_shelf (shelf, name, idx, body, v) values (${id}, ${clean}, ${i}, ${parts[i]}, ${lit(vs[i])}::halfvec)`;
    return { id, key: sign(id), names: [...new Set([...(ref?.names ?? []), clean])].slice(-8) };
  } catch (e) {
    console.warn("shelf add failed", e instanceof Error ? e.message.slice(0, 160) : "unknown");
    return ref;
  }
}

/** 在这个人自己的文件里找最接近这几句话的段落。 */
export async function shelfSearch(ref: ShelfRef, questions: string[]): Promise<{ name: string; text: string }[]> {
  const asked = questions.map((q) => q.trim().slice(0, 800)).filter(Boolean).slice(0, 3);
  if (!signedShelf(ref) || !asked.length || !process.env.POSTGRES_URL?.trim()) return [];
  const vs = await embed(asked);
  const found = new Map<string, { name: string; text: string }>();
  for (const v of vs) {
    const rows = await sql()`select name, idx, body from fretgone.user_shelf where shelf = ${ref.id} and expires_at > now() order by v <=> ${lit(v)}::halfvec limit 8`;
    for (const r of rows) found.set(`${r.name}:${r.idx}`, { name: String(r.name), text: String(r.body) });
  }
  return [...found.values()];
}
