import "server-only";

import { readFiles } from "@/workers/gmail/read-files.mjs";
import { sendSms } from "@/lib/chat/twilio";
import { sqlClient } from "@/lib/fretgone/emergency/store";
import { toE164 } from "@/workers/gmail/ai-call.mjs";
import { talk } from "@/lib/fretgone/brain/brain";
import { recall, remember } from "@/lib/fretgone/brain/plate";
import { recordPaid } from "@/lib/fretgone/brain/spend";
import { guardReply, onlyCommand, wholeSentences } from "@/workers/gmail/brain.mjs";
import { factsFor } from "@/workers/gmail/memory.mjs";
import { GOT_IT } from "@/workers/gmail/emergency-intake.mjs";
import { mailFile, saveMailFile } from "@/lib/fretgone/brain/due-step";
import { activeNow } from "@/lib/fretgone/brain/urgent";
import { fixedReply, takesCaseFile } from "@/lib/fretgone/brain/web-path";
import { mail } from "@/lib/fretgone/violation/store";
import { phoneGuess } from "@/lib/fretgone/brain/levers/clues";
import { mailFiled, smsCaseOn, smsCaseTurn } from "@/lib/fretgone/sms-case";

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

/** 话要带给另一方时：业主的话给修理公司，修理公司的话给业主。由固定代码发出。 */
async function passOn(sql: ReturnType<typeof sqlClient>, phone: string, words: string) {
  const [alert] = await sql`select plan_ref, report_number from fretgone.emergency_alert where phone=${phone} and role='vendor' and texted_at > now() - interval '24 hours' order by texted_at desc limit 1`;
  if (alert) await sql`insert into fretgone.emergency_inbox (channel, sender, text, reference) values ('to_owner', ${phone}, ${`${alert.report_number}\n${words}`}, ${alert.plan_ref})`;
  else await sql`insert into fretgone.emergency_inbox (channel, sender, text) values ('to_vendor', ${phone}, ${words})`;
}

/** 彩信附件：带账号从 Twilio 取回来，读成文字。 */
async function mediaText(media: { url: string; type: string }[]): Promise<string> {
  const sid = process.env.TWILIO_ACCOUNT_SID?.trim(), token = process.env.TWILIO_AUTH_TOKEN?.trim();
  if (!media.length || !sid || !token) return "";
  const files = await Promise.all(media.map(async (m, i) => {
    const res = await fetch(m.url, { headers: { authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString("base64")}` }, signal: AbortSignal.timeout(15_000) }).catch(() => null);
    return { name: `picture ${i + 1}`, type: m.type, data: res?.ok ? Buffer.from(await res.arrayBuffer()).toString("base64") : "" };
  }));
  const read = await readFiles(files).catch(() => null);
  if (read?.usd) await recordPaid("sms_files", read.usd);
  return read?.attached ?? "";
}

export async function smsAi(from: string, body: string, codeReply: string | null, media: { url: string; type: string }[] = []): Promise<void> {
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
    const outsider = vendor.length > 0;
    const texts = `${history}${codeReply ? `\nWe texted (just now): ${codeReply}` : ""}`;
    const facts = outsider ? "" : await factsFor(sql, phone);
    const job = outsider || (await sql`select 1 from fretgone.emergency_report where (reporter_email=${phone} or phone=${phone}) and status not in ('closed') and created_at > now() - interval '3 days' limit 1`.catch(() => [])).length > 0;
    let words = "";
    const attached = await mediaText(media).catch(() => "");
    // 同一个人在别的渠道说过的话（短信号码就是凭证；同号的短信往来上面已经给了）。
    const known = await recall(`sms:${phone}`, "", "sms", false);
    // 走卷宗（开关默认关）。修理公司、开着的报修单、固定代码已经回过话的、打招呼道谢，照旧走下面。
    if (smsCaseOn() && !outsider && !job && !codeReply && (attached || !onlyCommand(body))) {
      const file = (await mailFile(`sms:${phone}`, "sms"))?.matter;
      const said = [body, attached].filter(Boolean).join("\n\n");
      let words = await mailFiled(body, file, mail);
      if (!words && !fixedReply(body, false) && takesCaseFile({ fresh: body, done: false }) && (file || !activeNow([body]))) {
        const turn = await smsCaseTurn(said, file, { guess: phoneGuess(phone, [...(file?.entries ?? []), said].join("\n")), status: known, background: [facts && `What we know about them:\n${facts}`, texts && `Our texts with them, oldest first:\n${texts}`].filter(Boolean).join("\n\n") });
        await recordPaid("sms_ai", turn.usd);
        if (turn.file) await saveMailFile(`sms:${phone}`, "sms", { matter: turn.file });
        words = turn.words;
      }
      if (words) {
        await remember(`sms:${phone}`, "", "sms", body, words);
        await sql`insert into fretgone.funnel_event (flow, step, ref) values ('ai_sms', 'replied', ${phone})`;
        await sendSms(phone, wholeSentences(words, 640));
        return;
      }
    }
    const said = !attached && onlyCommand(body) ? null : await talk(undefined, body, {
      attached, status: known,
      channel: "sms", outsider, urgent: job, ...(job ? { passOn: (w: string) => { words = w; } } : {}),
      background: [facts && `What we know about them:\n${facts}`, texts && `Our texts with them, oldest first:\n${texts}`].filter(Boolean).join("\n\n"),
    }).catch(() => null);
    if (said) await recordPaid("sms_ai", said.usd);
    if (said) await remember(`sms:${phone}`, "", "sms", body, said.text);
    const reply = !said || /^NOTHING\.?$/i.test(said.text.trim()) ? "" : guardReply(said.text, { said: body, history: texts, outsider });
    // 这条刚开了单：内容已经在派工单里，不再当"带话"发第二遍。
    // 修理公司问的话一定带给业主，不靠模型记得。
    const pass_on = words || (outsider && /[?？]/.test(body) ? body : "");
    if (pass_on && !codeReply?.includes(GOT_IT)) await passOn(sql, phone, pass_on);
    if (!reply) return;
    await sql`insert into fretgone.funnel_event (flow, step, ref) values ('ai_sms', 'replied', ${phone})`;
    await sendSms(phone, wholeSentences(reply, 640));
  } catch (e) {
    console.error("sms ai failed:", (e as Error).message);
  } finally {
    await sql.end();
  }
}
