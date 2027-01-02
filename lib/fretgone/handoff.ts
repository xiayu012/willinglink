// 转手给本人（jimmy 2026-12-30 施工清单第 5 项）：朋友替别人问的，把链接发给本人，本人点开就是写好的信。为的是把人拉进来。
// 本人只看到事情经过（里面是查出来的结论）和信，看不到朋友和 AI 的原话。链接只认领一次，认领前朋友可以收回。本人点头前什么都不寄。
// 存在 funnel_event：flow='handoff'，ref 是链接里的那串，step 是 made / claimed / revoked / sent，vid 是做这一步的浏览器。
import { randomBytes } from "node:crypto";
import postgres from "postgres";
import { checkedSources, type Source } from "./brain/sources";

export type Handed = { from: string; zh: boolean; matter: string; letter: { subject: string; body: string; to: string }; sources?: Source[] };
export type Status = "open" | "claimed" | "sent" | "revoked";

export const newToken = () => randomBytes(12).toString("hex");
export const isToken = (x: unknown): x is string => typeof x === "string" && /^[a-f0-9]{24}$/.test(x);

const clean = (v: unknown, most: number) => String(v ?? "").replace(/\r\n?/g, "\n").trim().slice(0, most);
/** 事情经过里的链接拿掉：这一页在我们的网址上，不替人挂外链。 */
const noLinks = (v: string) => v.replace(/https?:\/\/\S+/g, "").replace(/\bwww\.\S+/g, "");

/** 页面交上来的那一份：只留这几样，超长截掉。没有信不收。 */
export function cleanHanded(raw: unknown): Handed | undefined {
  const r = (raw ?? {}) as { from?: unknown; zh?: unknown; matter?: unknown; sources?: unknown; letter?: { subject?: unknown; body?: unknown; to?: unknown } };
  const body = clean(r.letter?.body, 8000);
  if (body.length < 40) return undefined;
  const sources = checkedSources(r.sources);
  return { ...(sources.length ? { sources } : {}), from: noLinks(clean(r.from, 60).replace(/\n/g, " ")), zh: r.zh === true, matter: noLinks(clean(r.matter, 4000)), letter: { subject: clean(r.letter?.subject, 140).replace(/\n/g, " "), body, to: clean(r.letter?.to, 200).replace(/\n/g, " ") } };
}

export type Row = { step: string; vid: string | null; detail: string | null };
/** 从这个链接的几行记录里看它走到哪了。 */
export function read(rows: Row[]) {
  const made = rows.find((x) => x.step === "made");
  const claimed = rows.find((x) => x.step === "claimed");
  const revoked = !claimed && rows.some((x) => x.step === "revoked");
  const status: Status = revoked ? "revoked" : rows.some((x) => x.step === "sent") ? "sent" : claimed ? "claimed" : "open";
  return { made, maker: made?.vid ?? "", taker: claimed?.vid ?? "", status };
}

/** 以前做的链接里还存着法条原文：拿掉，不往页面上给。 */
export function cleanStored(detail: string): Handed {
  const { law: _old, ...kept } = JSON.parse(detail) as Handed & { law?: string };
  return kept;
}

type Sql = ReturnType<typeof postgres>;
export async function withSql<T>(run: (sql: Sql) => Promise<T>): Promise<T> {
  const url = process.env.POSTGRES_URL?.trim();
  if (!url) throw new Error("Storage is unavailable");
  const sql = postgres(url, { max: 1, idle_timeout: 5 });
  try {
    return await run(sql);
  } finally {
    await sql.end().catch(() => {});
  }
}

/** 这个链接现在的样子。他走我们代寄、回了 YES 的，也算寄出了。 */
export async function look(sql: Sql, token: string) {
  const rows = await sql<Row[]>`select step, vid, detail from fretgone.funnel_event where flow = 'handoff' and ref = ${token} and created_at > now() - interval '60 days' order by id`;
  const got = read(rows);
  if (got.status === "claimed") {
    const key = `"key":${JSON.stringify(`web:${got.taker}`)},`, cid = `"cid":${JSON.stringify(token.slice(0, 12))}`;
    const [sent] = await sql`select 1 from fretgone.funnel_event where flow = 'hand_letter' and step = 'sent' and strpos(detail, ${key}) > 0 and strpos(detail, ${cid}) > 0 limit 1`;
    if (sent) got.status = "sent";
  }
  return { ...got, handed: got.made ? cleanStored(String(got.made.detail)) : undefined };
}
