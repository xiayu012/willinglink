import "server-only";

import { createHash } from "node:crypto";
import { gmailAttachment } from "@/lib/fretgone/gmail-attachment";
import { type Sql, withDb } from "@/lib/fretgone/violation/store";
import { byOwner } from "@/workers/gmail/owner-survey.mjs";
import { load, type Person, type Survey } from "./actions";

// 要来的原件给每一户看（2026-12-23）。只有摘要，邻居还得回信找他要，这一步就断在他手里。
// 原件不另存：还在邮箱里，谁点开就现取。
// 给不给、给哪几份由发起人一份份勾，默认都不给：账单里可能有别人的名字和账号，这不是我们能替他定的。取消勾选，立刻就打不开。
// 只有当初收到材料的那个邮箱能勾：链接被转走了，别人拿不到原件。邻居要先有自己的页面才打得开，转发的链接上只写有几份。
type Row = { id: string; filename: string; gmail_message_id: string; part: number; sha256: string | null };

/** 我们读成了的才给：加了密的、打不开的、网盘链接都不在内。 */
async function came(sql: Sql, s: Survey, people: Person[]): Promise<Row[]> {
  const from = people.find((p) => p.starter)?.email?.toLowerCase();
  if (!s.asker?.records || !from || !byOwner(s)) return [];
  return sql<Row[]>`select f.id::text as id, f.filename, f.gmail_message_id, f.part, f.sha256 from fretgone.received_file f
    join fretgone.received_case c on c.case_key=f.case_key
    where f.case_key=${s.asker.records} and lower(c.owner_email)=${from} and f.status='read' and f.part < 1000 order by f.id limit 40`;
}

const fileUrl = (key: string, id: string) => `/api/fretgone/owner-survey/file?key=${encodeURIComponent(key)}&id=${encodeURIComponent(id)}`;

/** 发起人看到全部、哪几份已经给了大家；别人只看到给了的。 */
export async function filesFor(sql: Sql, key: string, s: Survey, people: Person[], me: Person) {
  const given = s.asker?.files ?? [];
  if (!me.starter && !given.length) return [];
  return (await came(sql, s, people)).filter((f) => me.starter || given.includes(f.id)).map((f) => ({ id: f.id, name: f.filename, url: fileUrl(key, f.id), given: given.includes(f.id) }));
}

/** 勾选的结果里只留真是这一件收来的。 */
export async function pickFiles(sql: Sql, s: Survey, people: Person[], ids: string[]) {
  return (await came(sql, s, people)).map((f) => f.id).filter((id) => ids.includes(id));
}

/* 只有 PDF 和图片在浏览器里直接打开，其余一律下载，网页类的内容不会在我们的域名下跑起来。 */
const INLINE: Record<string, string> = { pdf: "application/pdf", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp" };

export async function openFile(key: string, id: string) {
  const f = await withDb(async (sql) => {
    const x = await load(sql, key);
    if (!x || x.s.stage === "cancelled") return null;
    if (!x.me.starter && !x.s.asker?.files?.includes(id)) return null;
    return (await came(sql, x.s, x.people)).find((r) => r.id === id) ?? null;
  });
  if (!f) return null;
  const bytes = await gmailAttachment(f.gmail_message_id, f.part);
  // 和当初读的那份对一下，对不上就不给，免得给错文件。
  if (!bytes.length || (f.sha256 && createHash("sha256").update(bytes).digest("hex") !== f.sha256)) throw new Error("Attachment does not match the file we read");
  return { bytes, name: f.filename, mime: INLINE[f.filename.split(".").pop()?.toLowerCase() ?? ""] ?? "" };
}
