import "server-only";

import { sqlClient } from "@/lib/fretgone/emergency/store";
import { base, newToken, parseTextReply, startCall, toE164 } from "@/workers/gmail/ai-call.mjs";
import { callNextDirector } from "@/workers/gmail/emergency-repair.mjs";
import { drillCallsOffText, drillNotFoundText, drillStartedText, drillTooManyText, parseTestText } from "@/workers/gmail/health.mjs";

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
    // 2026-12-11 随时自测：董事发 TEST、业主发 TEST 方案编号 → 我们的 AI 打一通演练电话（不打给修理公司）。
    const test = parseTestText(body);
    if (test) {
      const reply = await startDrill(sql, phone, test.ref);
      if (reply) return reply;
    }
    const [a] = await sql<Alert[]>`select a.token, a.plan_ref, a.report_number, a.role, a.position from fretgone.emergency_alert a
      join fretgone.emergency_report r on r.reference=a.plan_ref and r.number=a.report_number
      where a.phone=${phone} and a.texted_at > now() - interval '24 hours' and a.result is null and r.status in ('open', 'dispatched')
      order by a.texted_at desc limit 1`;
    if (!a) return null;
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

type DrillPlan = { reference: string; community: string | null; vendors: string[] };

/** 找到这条 TEST 对应的方案并拨演练电话；返回回给对方的话。不是董事、也没写编号 → null（照旧交给别的程序）。 */
async function startDrill(sql: ReturnType<typeof sqlClient>, phone: string, ref: string | null): Promise<string | null> {
  let plan: DrillPlan | undefined;
  if (ref) {
    [plan] = await sql<DrillPlan[]>`select reference, community, vendors from fretgone.emergency_plan where reference=${ref} and status='active'`;
    if (!plan) return drillNotFoundText();
  } else {
    const rows = await sql<(DrillPlan & { phone: string | null })[]>`select p.reference, p.community, p.vendors, d.phone from fretgone.emergency_plan p
      join fretgone.emergency_plan_director d on d.reference=p.reference where p.status='active' and d.phone is not null`;
    plan = rows.find((r) => toE164(r.phone) === phone);
    if (!plan) return null;
  }
  const [{ n }] = await sql`select count(*)::int as n from fretgone.emergency_drill where phone=${phone} and created_at > now() - interval '24 hours'`;
  if (n >= 3) return drillTooManyText();
  if (process.env.FRETGONE_AI_CALLS !== "1") return drillCallsOffText(plan);
  const token = newToken();
  await sql`insert into fretgone.emergency_drill (token, plan_ref, phone, status) values (${token}, ${plan.reference}, ${phone}, 'placing')`;
  const url = (s: string) => `${base()}/api/fretgone/emergency/drill?d=${token}&s=${s}`;
  // 拨号只要一秒左右，等它拿到结果再回短信（Twilio 给这个回调 15 秒）。
  const sid = await startCall({ to: phone, url: url("answer"), statusCallback: url("status") }).catch((e: Error) => {
    console.error("drill call failed:", e.message);
    return null;
  });
  await sql`update fretgone.emergency_drill set call_sid=${sid}, status=${sid ? "ringing" : "failed"} where token=${token}`;
  if (!sid) return "Test call could not be placed. We have been alerted and are looking into it.";
  return drillStartedText(plan);
}
