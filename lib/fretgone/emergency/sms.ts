import "server-only";

import { sqlClient } from "@/lib/fretgone/emergency/store";
import { parseTextReply, toE164 } from "@/workers/gmail/ai-call.mjs";
import { callNextDirector } from "@/workers/gmail/emergency-repair.mjs";
import { recordVendorAnswer } from "@/workers/gmail/health.mjs";

// 紧急维修短信的回复（2026-12-10 jimmy："先发短信，两分钟没回复再打电话"）。
// 我们的 Twilio 号码收到的短信本来都交给合租房聊天程序；这里先看：这个号码 24 小时内
// 收过一条还没结的紧急维修短信吗？是的话这条回复归紧急维修（YES 接单 / NO 不接），不交给合租房。
// 返回要回给对方的一句话；不归我们就返回 null。

type Alert = { token: string; plan_ref: string; report_number: number; role: "vendor" | "director"; position: number };

export async function handleEmergencySms(from: string, body: string): Promise<string | null> {
  const phone = toE164(from);
  if (!phone || !process.env.POSTGRES_URL) return null;
  const sql = sqlClient();
  try {
    const [a] = await sql<Alert[]>`select a.token, a.plan_ref, a.report_number, a.role, a.position from fretgone.emergency_alert a
      join fretgone.emergency_report r on r.reference=a.plan_ref and r.number=a.report_number
      where a.phone=${phone} and a.texted_at > now() - interval '24 hours' and a.result is null and r.status in ('open', 'dispatched')
      order by a.texted_at desc limit 1`;
    // 没有未结的紧急维修短信：也许是修理公司在回每月那句「还接我们的紧急维修吗」（health.mjs）。
    if (!a) return await recordVendorAnswer(sql, { phone, body });
    const reply = parseTextReply(body);
    if (reply === "yes") {
      if (a.role === "vendor") {
        await sql`update fretgone.emergency_report set status='confirmed', confirmed_at=now(), confirmed_via='text' where reference=${a.plan_ref} and number=${a.report_number} and status in ('open', 'dispatched')`;
      } else {
        const [d] = await sql`select email from fretgone.emergency_plan_director where reference=${a.plan_ref} order by position offset ${a.position} limit 1`;
        if (d) await sql`update fretgone.emergency_report set status='taken', taken_by=${d.email}, taken_at=now(), confirmed_via='text' where reference=${a.plan_ref} and number=${a.report_number} and status in ('open', 'dispatched') and taken_by is null`;
      }
      await sql`update fretgone.emergency_alert set result='accepted by text', called_at=coalesce(called_at, now()) where token=${a.token}`;
      return "Thanks, it's yours. We'll let the owner know.";
    }
    if (reply === "no") {
      await sql`update fretgone.emergency_alert set result='declined by text', called_at=coalesce(called_at, now()) where token=${a.token}`;
      const directors = await sql`select email, name, phone, position from fretgone.emergency_plan_director where reference=${a.plan_ref} order by position`;
      await callNextDirector(sql, a.plan_ref, a.report_number, directors, a.role === "vendor" ? -1 : a.position).catch((e: Error) => console.error("next director alert failed:", e.message));
      return "Thanks, we'll find someone else.";
    }
    return "Reply YES to take it, or NO.";
  } finally {
    await sql.end();
  }
}

