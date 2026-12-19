import "server-only";

import { sendSms } from "@/lib/chat/twilio";
import { sqlClient } from "@/lib/fretgone/emergency/store";
import { toE164 } from "@/workers/gmail/ai-call.mjs";
import { talk } from "@/lib/fretgone/brain/brain";
import { recordPaid } from "@/lib/fretgone/brain/spend";
import { converse, guardReply, onlyCommand } from "@/workers/gmail/brain.mjs";
import { factsFor } from "@/workers/gmail/memory.mjs";
import { GOT_IT } from "@/workers/gmail/emergency-intake.mjs";

// 短信渠道上的 AI（2026-12-13 jimmy："在对话的渠道上安装上 AI"）。固定代码照常回它的话；
// 这里独立看每一条来信和双方往来（Twilio 本身就是记录），决定要不要再补一句、要不要把话带给另一方。

/** 合租房住户的号码还归合租房的聊天程序。 */
export async function isColivingPhone(phone: string): Promise<boolean> {
  if (!process.env.POSTGRES_URL) return false;
  const sql = sqlClient();
  try {
    return (await sql`select 1 from coliving.person_contact where kind='sms' and value=${toE164(phone) || phone} limit 1`.catch(() => [])).length > 0;
  } finally {
    await sql.end();
  }
}

async function historyWith(phone: string): Promise<string> {
  const sid = process.env.TWILIO_ACCOUNT_SID?.trim(), token = process.env.TWILIO_AUTH_TOKEN?.trim();
  if (!sid || !token) return "";
  const get = async (field: "From" | "To") => {
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json?${field}=${encodeURIComponent(phone)}&PageSize=8`, {
      headers: { authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString("base64")}` },
      signal: AbortSignal.timeout(8000),
    }).catch(() => null);
    return res?.ok ? (((await res.json()) as { messages?: { body: string; date_sent: string; date_created: string }[] }).messages ?? []).map((m) => ({ at: Date.parse(m.date_sent || m.date_created), line: `${field === "From" ? "They texted" : "We texted"}: ${m.body.slice(0, 320)}` })) : [];
  };
  return [...(await get("From")), ...(await get("To"))].sort((a, b) => a.at - b.at).slice(-10).map((x) => x.line).join("\n");
}

/** 业主发来的短信：和网站、邮件是同一个 AI（2026-12-19）。答不了时返回 null，退回下面原来的那个。 */
async function askTheBrain(body: string, history: string, facts: string): Promise<string | null> {
  if (onlyCommand(body)) return "";
  const background = [facts && `What we know about them:\n${facts}`, history && `Our texts with them, oldest first:\n${history}`].filter(Boolean).join("\n\n");
  const r = await talk(undefined, body, { channel: "sms", background }).catch(() => null);
  if (!r) return null;
  await recordPaid("sms_ai", r.usd);
  const said = r.text.trim();
  return /^NOTHING\.?$/i.test(said) ? "" : guardReply(said, { said: body, history });
}

/** 话要带给另一方时：业主的话给修理公司，修理公司的话给业主。由固定代码发出。 */
async function passOn(sql: ReturnType<typeof sqlClient>, phone: string, words: string) {
  const [alert] = await sql`select plan_ref, report_number from fretgone.emergency_alert where phone=${phone} and role='vendor' and texted_at > now() - interval '24 hours' order by texted_at desc limit 1`;
  if (alert) await sql`insert into fretgone.emergency_inbox (channel, sender, text, reference) values ('to_owner', ${phone}, ${`${alert.report_number}\n${words}`}, ${alert.plan_ref})`;
  else await sql`insert into fretgone.emergency_inbox (channel, sender, text) values ('to_vendor', ${phone}, ${words})`;
}

export async function smsAi(from: string, body: string, codeReply: string | null): Promise<void> {
  const phone = toE164(from);
  if (!phone || !process.env.POSTGRES_URL || /^\s*(stop|stopall|unsubscribe|cancel|end|quit)\s*$/i.test(body)) return;
  const sql = sqlClient();
  try {
    const [{ n }] = await sql<{ n: number }[]>`select count(*)::int as n from fretgone.funnel_event where flow='ai_sms' and ref=${phone} and created_at > now() - interval '1 day'`;
    if (n >= 20) return;
    const vendor = await sql`select 1 from fretgone.emergency_alert where phone=${phone} and role='vendor' limit 1`;
    // 修理公司只看这张单开始以后的往来：别的单的单元号和电话不掺进来（实跑时掺过）。
    let history = await historyWith(phone);
    if (vendor.length) {
      const lines = history.split("\n"), at = lines.map((l) => /emergency job\./i.test(l)).lastIndexOf(true);
      if (at >= 0) history = lines.slice(at).join("\n");
    }
    const context = await factsFor(sql, phone);
    const texts = `${history}${codeReply ? `\nWe texted (just now): ${codeReply}` : ""}`;
    // 手上有派出去的报修时还用原来那个：它会把业主的话带给修理公司，新的还不会。修理公司也是，对他们不报我们的名字。
    const job = vendor.length > 0 || (await sql`select 1 from fretgone.emergency_report where (reporter_email=${phone} or phone=${phone}) and status='open' and created_at > now() - interval '3 days' limit 1`.catch(() => [])).length > 0;
    const own = job ? null : await askTheBrain(body, texts, context);
    const answer = own === null ? await converse({ sql, channel: "text message", message: body, outsider: vendor.length > 0, context, history: texts }) : { reply: own, pass_on: "" };
    // 这条刚开了单：内容已经在派工单里，不再当"带话"发第二遍。
    // 修理公司问的话一定带给业主，不靠模型记得填。
    const { reply } = answer;
    const pass_on = answer.pass_on || (vendor.length && /[?？]/.test(body) ? body : "");
    if (pass_on && !codeReply?.includes(GOT_IT)) await passOn(sql, phone, pass_on);
    if (!reply) return;
    await sql`insert into fretgone.funnel_event (flow, step, ref) values ('ai_sms', 'replied', ${phone})`;
    await sendSms(phone, reply.slice(0, 640));
  } catch (e) {
    console.error("sms ai failed:", (e as Error).message);
  } finally {
    await sql.end();
  }
}
