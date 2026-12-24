import "server-only";

import { type Sql, today, withDb } from "@/lib/fretgone/violation/store";
import { caseFromKey } from "@/workers/gmail/every-home-link.mjs";
import { everyHomeDraft, loadCase } from "@/workers/gmail/received-records.mjs";
import { OWN_CHOICES } from "./own-draft";

// 查账那封信接到“问问每一户”（2026-12-23）：链接里只有编号和签名，内容在这里现取，见 workers/gmail/every-home-link.mjs。
export type RecordsDraft = { from: string; hoaName: string; name: string; home: string; email: string; question: string; choices: string[]; background: string; /** 从聊天里他自己的信带过来的，不是查账。 */ own?: boolean };

async function find(sql: Sql, key: string) {
  const id = caseFromKey(key);
  if (!id) return null;
  // 没编号的邮件线（TH）只在 received_case 里有；有编号的回原来的案子取，没来过文件的也取得到。
  if (!id.startsWith("TH:")) return loadCase(sql, id);
  const [c] = await sql`select case_key, owner_email, to_emails, subject, letter, items, to_char(sent_on,'YYYY-MM-DD') as sent from fretgone.received_case where case_key=${id}`;
  return c ?? null;
}

/** 链接是哪次索取；链接不对是空的。自写信带过来的（OL:）不是索取。 */
export const recordsCase = (key: string) => {
  const id = key ? caseFromKey(key) ?? "" : "";
  return id.startsWith("OL:") ? "" : id;
};

export async function recordsDraft(key: string): Promise<RecordsDraft | null> {
  const id = caseFromKey(key);
  if (!id) return null;
  return withDb(async (sql) => {
    if (id.startsWith("OL:")) {
      const [r] = await sql`select detail from fretgone.funnel_event where flow = 'own_survey' and step = ${id} order by id desc limit 1`;
      if (!r) return null;
      const { question = "" } = JSON.parse(String(r.detail)) as { question?: string };
      return { from: key, hoaName: "", name: "", home: "", email: "", question, choices: OWN_CHOICES, background: "", own: true };
    }
    const c = await find(sql, key);
    if (!c) return null;
    const files = await sql`select filename, mime_type, status, error_code, reading from fretgone.received_file where case_key=${c.case_key} and status in ('read', 'unread') order by id`;
    return { from: key, ...everyHomeDraft(c, files, today()) };
  });
}

/** 查账信当初寄给了谁：结束后请董事进来时先填好。向政府部门要的（PR）不是董事会，不填。 */
export async function boardOf(sql: Sql, key: string): Promise<string[]> {
  const id = caseFromKey(key);
  if (!id || id.startsWith("PR:") || id.startsWith("OL:")) return [];
  const c = await find(sql, key).catch(() => null);
  return ((c?.to_emails ?? []) as string[]).filter((e) => e !== c?.owner_email).slice(0, 6);
}
