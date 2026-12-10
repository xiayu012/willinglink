import { twiml, verifyTwilio } from "@/lib/fretgone/board-meeting/voice";
import { sqlClient } from "@/lib/fretgone/emergency/store";
import { base, callScript, callVoice } from "@/workers/gmail/ai-call.mjs";
import { callNextDirector } from "@/workers/gmail/emergency-repair.mjs";

// 我们的 AI 打紧急电话时 Twilio 回来要话术（s=answer）、交按键结果（s=gather）、报通话结束（s=status）。
// 所有说出口的话来自 ai-call.mjs 的固定话术；不录音。
// 电话里接下的单只改库（confirmed_via），收信程序 15 秒内发邮件告诉业主。
// 没人接、对方按 2、按 9、或答录机：只升级一次（result 从空变成有值的那一下），按顺序打给下一位同意过的董事。

const esc = (t: string) => t.replace(/[<>&"']/g, (ch) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[ch]!);
const say = (t: string) => `<Say voice="${callVoice()}">${esc(t)}</Say>`;

type CallRow = { token: string; plan_ref: string; report_number: number; role: "vendor" | "director"; position: number; consent_token: string; result: string | null };

const url = (c: string, s: string, r = 0) => `${base()}/api/fretgone/emergency/call?c=${c}&amp;s=${s}&amp;r=${r}`;

export async function POST(request: Request) {
  const u = new URL(request.url);
  const params: Record<string, string> = {};
  for (const [k, v] of (await request.formData()).entries()) params[k] = String(v);
  if (!verifyTwilio(request, params)) return new Response("forbidden", { status: 403 });
  const c = u.searchParams.get("c") || "", step = u.searchParams.get("s") || "", round = Number(u.searchParams.get("r") || 0);
  if (!/^[a-z0-9]{24}$/.test(c)) return new Response("not found", { status: 404 });
  const sql = sqlClient();
  try {
    const [call] = await sql<CallRow[]>`select token, plan_ref, report_number, role, position, consent_token, result from fretgone.emergency_call where token=${c}`;
    if (!call) return twiml("<Hangup/>");
    const [plan] = await sql`select reference, community, cap from fretgone.emergency_plan where reference=${call.plan_ref}`;
    const [report] = await sql`select what, location, phone, status from fretgone.emergency_report where reference=${call.plan_ref} and number=${call.report_number}`;
    if (!plan || !report) return twiml("<Hangup/>");
    const script = callScript({ role: call.role, community: plan.community, what: report.what, where: report.location });

    // 只升级一次：result 还空着才写，写成功的那一个请求负责打下一通。
    const finish = async (result: string, escalate: boolean) => {
      const won = await sql`update fretgone.emergency_call set result=${result}, finished_at=now() where token=${c} and result is null returning token`;
      if (!won.length || !escalate) return;
      const [now] = await sql`select status from fretgone.emergency_report where reference=${call.plan_ref} and number=${call.report_number}`;
      if (!now || ["confirmed", "taken", "closed"].includes(now.status)) return;
      const directors = await sql`select email, name, phone, position from fretgone.emergency_plan_director where reference=${call.plan_ref} order by position`;
      await callNextDirector(sql, call.plan_ref, call.report_number, directors, call.role === "vendor" ? -1 : call.position).catch((e: Error) => console.error("next director call failed:", e.message));
    };

    if (step === "answer") {
      await sql`update fretgone.emergency_call set status='answered' where token=${c}`;
      if (/^machine/.test(params.AnsweredBy || "")) {
        await finish("voicemail", true);
        return twiml(say(`${script.intro} Please call back or reply to the email. Goodbye.`) + "<Hangup/>");
      }
      if (["confirmed", "taken", "closed"].includes(report.status)) {
        await finish("already handled", false);
        return twiml(say(`${script.intro} This emergency has already been handled. Thank you. Goodbye.`) + "<Hangup/>");
      }
      return twiml(gather(c, `${script.intro} ${script.ask}`) + `<Redirect method="POST">${url(c, "gather", 1)}</Redirect>`);
    }

    if (step === "gather") {
      const choice = spokenChoice(params.Digits || "", params.SpeechResult || "");
      if (choice === "stop") {
        await sql`update fretgone.call_consent set revoked_at=now(), revoked_how='pressed 9 on a call' where token=${call.consent_token} and revoked_at is null`;
        await finish("stopped calls", true);
        return twiml(say("Done. No more calls. Goodbye.") + "<Hangup/>");
      }
      if (choice === "yes") {
        if (call.role === "vendor") {
          await sql`update fretgone.emergency_report set status='confirmed', confirmed_at=now(), confirmed_via='phone' where reference=${call.plan_ref} and number=${call.report_number} and status in ('open', 'dispatched')`;
        } else {
          const [d] = await sql`select email from fretgone.emergency_plan_director where reference=${call.plan_ref} order by position offset ${call.position} limit 1`;
          if (d) await sql`update fretgone.emergency_report set status='taken', taken_by=${d.email}, taken_at=now(), confirmed_via='phone' where reference=${call.plan_ref} and number=${call.report_number} and status in ('open', 'dispatched', 'confirmed') and taken_by is null`;
        }
        await finish("accepted", false);
        return twiml(say("Thank you. We will tell the owner now. Goodbye.") + "<Hangup/>");
      }
      if (choice === "no") {
        await finish("declined", true);
        return twiml(say(call.role === "vendor" ? "Understood. We will reach a director. Goodbye." : "Understood. I will call the next director. Goodbye.") + "<Hangup/>");
      }
      const heard = `${params.Digits || ""}|${params.SpeechResult || ""}`.slice(0, 120);
      console.log(`emergency call ${c.slice(0, 6)} round ${round} heard: ${heard}`);
      if (round < 2) return twiml(gather(c, `Sorry? ${script.ask}`, round + 1) + `<Redirect method="POST">${url(c, "gather", round + 1)}</Redirect>`);
      await finish(`no answer to the question (heard: ${heard})`, true);
      return twiml(say("Details are in your texts. Goodbye.") + "<Hangup/>");
    }

    if (step === "status") {
      const status = params.CallStatus || "";
      await sql`update fretgone.emergency_call set status=${status} where token=${c}`;
      if (call.result == null) await finish(status === "completed" ? "hung up" : status || "no answer", true);
      return new Response(null, { status: 204 });
    }
    return twiml("<Hangup/>");
  } finally {
    await sql.end();
  }
}

/** 按键优先；没按键才听说话。先听"停"，再听"不行"（"I can't take it" 里也有 take），最后才是"接"。 */
function spokenChoice(digits: string, speech: string): "yes" | "no" | "stop" | null {
  if (digits) return digits === "1" ? "yes" : digits === "2" ? "no" : digits === "9" ? "stop" : null;
  const s = ` ${speech.toLowerCase().replace(/[^a-z0-9' ]/g, " ")} `;
  if (/\bstop\b|don'?t call|\bnine\b|\b9\b/.test(s)) return "stop";
  if (/\bno\b|can'?t|cannot|not available|unable|\btwo\b|\b2\b/.test(s)) return "no";
  if (/\b(yes|yeah|yep|sure|take it|i'?ll take|accept|on it|on my way|one|1)\b/.test(s)) return "yes";
  return null;
}

function gather(c: string, ask: string, round = 1) {
  return `<Gather input="dtmf speech" numDigits="1" timeout="10" speechTimeout="auto" hints="yes, no, take, stop" action="${url(c, "gather", round)}" method="POST">${say(ask)}</Gather>`;
}
