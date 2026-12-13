import "server-only";

import { sqlClient } from "@/lib/fretgone/emergency/store";
import { parseTextReply, toE164 } from "@/workers/gmail/ai-call.mjs";
import { vendorList } from "@/workers/gmail/emergency-repair.mjs";
import { confirmVerify, takeEmergency } from "@/workers/gmail/emergency-intake.mjs";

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
    // 该单元的人回 YES 确认一张报修。
    const confirmed = await confirmVerify(sql, phone, body);
    if (confirmed) return confirmed.reply;
    const [a] = await sql<Alert[]>`select a.token, a.plan_ref, a.report_number, a.role, a.position from fretgone.emergency_alert a
      join fretgone.emergency_report r on r.reference=a.plan_ref and r.number=a.report_number
      where a.phone=${phone} and a.texted_at > now() - interval '24 hours' and a.result is null and r.status in ('open', 'dispatched')
      order by a.texted_at desc limit 1`;
    // 不是修理公司或董事的回复。
    // 这里只做动作（接单、拒单、报修）；其余的话交给渠道上的 AI（sms-ai.ts）。
    if (!a) return await newReport(sql, phone, body);
    const reply = parseTextReply(body);
    if (reply === "yes") {
      if (a.role === "vendor") {
        const vendor = await alertVendor(sql, a.plan_ref, a.token);
        await sql`update fretgone.emergency_report set status='confirmed', confirmed_at=now(), confirmed_via='text', vendor_name=coalesce(vendor_name, ${vendor?.name ?? null}), vendor_email=coalesce(vendor_email, ${vendor?.email || null}) where reference=${a.plan_ref} and number=${a.report_number} and status in ('open', 'dispatched')`;
      } else {
        const [d] = await sql`select email from fretgone.emergency_plan_director where reference=${a.plan_ref} order by position offset ${a.position} limit 1`;
        if (d) await sql`update fretgone.emergency_report set status='taken', taken_by=${d.email}, taken_at=now(), confirmed_via='text' where reference=${a.plan_ref} and number=${a.report_number} and status in ('open', 'dispatched') and taken_by is null`;
      }
      await sql`update fretgone.emergency_alert set result='accepted by text', called_at=coalesce(called_at, now()) where token=${a.token}`;
      return "Thanks, it's yours. We'll let the owner know.";
    }
    if (reply === "no") {
      await sql`update fretgone.emergency_alert set result='declined by text', called_at=coalesce(called_at, now()) where token=${a.token}`;
      if (a.role === "vendor") await sql`insert into fretgone.emergency_inbox (channel, sender, text, reference) values ('ask_others', ${phone}, ${String(a.report_number)}, ${a.plan_ref})`;
      return "Thanks, we'll find someone else.";
    }
    return null;
  } finally {
    await sql.end();
  }
}

/** 这条提醒发给了名单上的哪一家（全问一遍时，谁回 YES 就记谁）。 */
async function alertVendor(sql: ReturnType<typeof sqlClient>, ref: string, token: string) {
  const [x] = await sql<{ name: string | null; phone: string }[]>`select name, phone from fretgone.emergency_alert where token=${token}`;
  const [plan] = await sql`select vendors from fretgone.emergency_plan where reference=${ref}`;
  return vendorList(plan?.vendors).find((v: { name: string; phone: string }) => v.name === x?.name || toE164(v.phone) === x?.phone) as { name: string; email: string } | undefined;
}

/** 业主直接发短信报修。认不出小区就问一句；合租房的住户认不出小区时不抢。 */
async function newReport(sql: ReturnType<typeof sqlClient>, phone: string, body: string): Promise<string | null> {
  const took = await takeEmergency(sql, {
    channel: "sms",
    sender: phone,
    text: body,
    isOtherCustomer: async () => (await sql`select 1 from coliving.person_contact where kind='sms' and value=${phone} limit 1`.catch(() => [])).length > 0,
  });
  return took?.reply ?? null;
}

