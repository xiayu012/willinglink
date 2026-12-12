import "server-only";

import { sqlClient } from "@/lib/fretgone/emergency/store";
import { parseTextReply, toE164 } from "@/workers/gmail/ai-call.mjs";
import { callNextDirector, vendorList } from "@/workers/gmail/emergency-repair.mjs";
import { createGateway } from "@ai-sdk/gateway";
import { generateText } from "ai";
import { last10, ownerChatClean, ownerChatFacts, ownerChatFallback, ownerChatSystem } from "@/workers/gmail/owner-chat.mjs";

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
    // 不是修理公司或董事：也许是报修的业主在问进度（owner-chat.mjs）。
    if (!a) return await answerOwner(sql, from, body);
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

type OwnerRow = { reference: string; number: number; what: string | null; location: string | null; phone: string | null; status: string; vendor_name: string | null; vendor_email: string | null; confirmed_at: string | null; taken_by: string | null; taken_at: string | null; closed_at: string | null; escalated_at: string | null; created_at: string };

const gateway = createGateway(process.env.AI_GATEWAY_API_KEY?.trim() ? { apiKey: process.env.AI_GATEWAY_API_KEY.trim() } : {});

/** 业主发来短信：手机号对得上一张最近（24 小时内，已结案的 3 小时内）的报修，就按这张报修的真实进度回答。对不上返回 null。 */
async function answerOwner(sql: ReturnType<typeof sqlClient>, from: string, body: string): Promise<string | null> {
  const tail = last10(from);
  if (tail.length !== 10 || !body.trim()) return null;
  const [report] = await sql<OwnerRow[]>`select * from fretgone.emergency_report
    where right(regexp_replace(coalesce(phone, ''), '\\D', '', 'g'), 10) = ${tail}
      and ((status <> 'closed' and created_at > now() - interval '24 hours') or (status = 'closed' and closed_at > now() - interval '3 hours'))
    order by created_at desc limit 1`;
  if (!report) return null;
  const [plan] = await sql`select community, owner_may_call, vendors from fretgone.emergency_plan where reference=${report.reference}`;
  if (!plan) return null;
  const alerts = await sql`select name, texted_at, called_at, result from fretgone.emergency_alert where plan_ref=${report.reference} and report_number=${report.number} order by texted_at`;
  let takenBy: string | null = null;
  if (report.taken_by) {
    const [dir] = await sql<{ name: string }[]>`select name from fretgone.emergency_plan_director where reference=${report.reference} and email=${report.taken_by}`;
    takenBy = dir?.name ?? null;
  }
  // 报修行里只有修理公司的名字和邮箱，电话在方案的名单里。
  const vendorPhone = vendorList(plan.vendors).find((v: { name: string; phone: string }) => v.name === report.vendor_name)?.phone || "";
  const facts = ownerChatFacts({ report: { ...report, vendor_phone: vendorPhone }, plan, alerts, takenBy });
  let reply = ownerChatFallback;
  try {
    const model = process.env.FRETGONE_CALL_MODEL?.trim() || "openai/gpt-4.1-mini";
    const { text } = await generateText({ model: gateway(model), system: ownerChatSystem(), prompt: `Facts:\n${facts}\n\nOwner's text message:\n${body.slice(0, 600)}`, temperature: 0.2, abortSignal: AbortSignal.timeout(20000) });
    reply = ownerChatClean(text);
  } catch (e) {
    console.error("owner chat failed:", (e as Error).message);
  }
  // 记下来（业主的话和我们的回答），董事能在记录里看到；也是「用户满意吗」的埋点。
  await sql`insert into fretgone.funnel_event (flow, step, ref, detail) values ('emergency_chat', 'owner_text', ${`${report.reference}-${report.number}`}, ${body.slice(0, 300)})`.catch(() => {});
  await sql`insert into fretgone.funnel_event (flow, step, ref, detail) values ('emergency_chat', 'ai_reply', ${`${report.reference}-${report.number}`}, ${reply.slice(0, 300)})`.catch(() => {});
  return reply;
}
