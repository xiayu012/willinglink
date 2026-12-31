// 搜过的直接拿出来（jimmy 2026-12-30 施工清单第 3 项）：同一个问题、同一个州，中间那块（关键点、查到的结论、查到的法条）存着直接拿，不再重查。
// 只认原话一字不差（不分大小写、标点、空格）：拿得到这份的人，自己打的就是同一段话，所以里面不会有他不知道的私事；不同的问题也不会混成一个。
// 只在一段对话的头一回、没带照片文件时存取（chat-road.ts）。过了两周当没有，重查；问话改了也重查。
import { createHash } from "node:crypto";
import postgres from "postgres";
import { ONE_POINT, SETTLE_IT, WHOLE_MATTER } from "./own-words";

export type Looked = { point: string; settled: string; law: string };
export type Asked = { get: (words: string, place: string) => Promise<Looked | undefined>; put: (words: string, place: string, got: Looked) => Promise<void> };

export const askedKey = (words: string, place: string) =>
  createHash("sha256").update(JSON.stringify([words.toLowerCase().replace(/[^\p{L}\p{N}$%§]+/gu, " ").trim(), place, WHOLE_MATTER, ONE_POINT, SETTLE_IT])).digest("hex");

async function db<T>(fallback: T, run: (sql: ReturnType<typeof postgres>) => Promise<T>): Promise<T> {
  const url = process.env.POSTGRES_URL?.trim();
  if (!url) return fallback;
  const sql = postgres(url, { max: 1, idle_timeout: 5, connect_timeout: 5 });
  try {
    return await run(sql);
  } catch (e) {
    console.warn("asked store failed", e instanceof Error ? e.message.slice(0, 120) : "unknown");
    return fallback;
  } finally {
    await sql.end().catch(() => {});
  }
}

export const asked: Asked = {
  get: (words, place) => db<Looked | undefined>(undefined, async (sql) => {
    const [r] = await sql`select detail from fretgone.funnel_event where flow = 'asked' and step = ${askedKey(words, place)} and created_at > now() - interval '14 days' order by id desc limit 1`;
    const got = r ? (JSON.parse(String(r.detail)) as Looked) : undefined;
    return got?.point && got.settled ? got : undefined;
  }),
  put: (words, place, got) => db(undefined, async (sql) => {
    await sql`insert into fretgone.funnel_event (flow, step, detail) values ('asked', ${askedKey(words, place)}, ${JSON.stringify(got)})`;
  }),
};
