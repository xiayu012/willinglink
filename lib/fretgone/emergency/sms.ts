import "server-only";

import { sqlClient } from "@/lib/fretgone/emergency/store";
import { parseTextReply, toE164 } from "@/workers/gmail/ai-call.mjs";
import { vendorList } from "@/workers/gmail/emergency-repair.mjs";
import { confirmVerify, knownPlans, takeEmergency } from "@/workers/gmail/emergency-intake.mjs";
import { replyToMessage, think } from "@/workers/gmail/brain.mjs";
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
    // 该单元的人回 YES 确认一张报修。
    const confirmed = await confirmVerify(sql, phone, body);
    if (confirmed) return confirmed.reply;
    const [a] = await sql<Alert[]>`select a.token, a.plan_ref, a.report_number, a.role, a.position from fretgone.emergency_alert a
      join fretgone.emergency_report r on r.reference=a.plan_ref and r.number=a.report_number
      where a.phone=${phone} and a.texted_at > now() - interval '24 hours' and a.result is null and r.status in ('open', 'dispatched')
      order by a.texted_at desc limit 1`;
    // 不是修理公司或董事：也许是报修的业主在问进度（owner-chat.mjs）。
    if (!a) return (await answerOwner(sql, from, body)) ?? (await newReport(sql, phone, body)) ?? (await chat(sql, phone, body));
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
    return await talkWithResponder(sql, a, from, body);
  } finally {
    await sql.end();
  }
}

/** 修理公司 / 董事回的不是 YES、NO：AI 按这张报修的事实回答，要带给业主的话带过去。 */
async function talkWithResponder(sql: ReturnType<typeof sqlClient>, a: Alert, from: string, body: string): Promise<string> {
  const fallback = "Reply YES to take it, or NO.";
  const [r] = await sql`select what, location, phone, status from fretgone.emergency_report where reference=${a.plan_ref} and number=${a.report_number}`;
  const out = await think({
    sql, purpose: "sms_vendor", tools: [], timeout: 10_000, budgetMs: 11_000, maxSteps: 2,
    system: "You text for an HOA board's automated assistant with the repair company or director we asked to take an emergency job. Do not use the name FretGone. Answer in at most 2 short sentences from the facts. If they have not said yes or no yet, end by asking them to reply YES or NO. If their message has something the owner should know (arrival time, a question, a price), put it in for_owner in their words and say you are passing it on.",
    user: `Facts: problem "${r?.what || "not given"}"; place "${r?.location || "not given"}"; owner phone ${r?.phone || "not given"}.\n\nTheir text:\n${body.slice(0, 500)}`,
    answer: { reply: { type: "string" }, for_owner: { type: "string" } }, required: ["reply"],
  });
  if (out?.for_owner) await sql`insert into fretgone.emergency_inbox (channel, sender, text, reference) values ('to_owner', ${from}, ${`${a.report_number}\n${String(out.for_owner).slice(0, 500)}`}, ${a.plan_ref})`;
  return String(out?.reply || "").trim().slice(0, 320) || fallback;
}

/** 我们认得的号码发来别的话（问怎么用、提意见）：AI 回，不交给合租房的聊天程序。 */
async function chat(sql: ReturnType<typeof sqlClient>, phone: string, body: string): Promise<string | null> {
  if (!(await knownPlans(sql, phone)).length) return null;
  return (await replyToMessage({ sql, channel: "sms", message: body, context: "They are on a community's list for emergency repairs.", fast: true })) || null;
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
  const [plan] = await sql`select community, vendors from fretgone.emergency_plan where reference=${report.reference}`;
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
  const smart = await think({
    sql, purpose: "sms_chat", tools: [], timeout: 11_000,
    system: `${ownerChatSystem()}\nIf their message adds information the repair company needs (unit, what is happening, how to get in, a phone number), put it in for_vendor in their own words and tell them you are passing it on. If we still miss something important, ask for it.`,
    user: `Facts:\n${facts}\n\nOwner's text message:\n${body.slice(0, 600)}`,
    answer: { reply: { type: "string" }, for_vendor: { type: "string" } }, required: ["reply"],
  });
  if (smart?.reply) {
    reply = ownerChatClean(String(smart.reply));
    if (smart.for_vendor) await sql`insert into fretgone.emergency_inbox (channel, sender, text, reference) values ('to_vendor', ${from}, ${String(smart.for_vendor).slice(0, 600)}, ${report.reference})`;
  } else try {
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
