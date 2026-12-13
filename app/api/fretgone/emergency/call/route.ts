import { logIntake } from "@/lib/fretgone/intake";
import { after } from "next/server";
import { createGateway } from "@ai-sdk/gateway";
import { generateText } from "ai";
import { twiml, verifyTwilio } from "@/lib/fretgone/board-meeting/voice";
import { sqlClient } from "@/lib/fretgone/emergency/store";
import { base, callVoice, nextTurn, openingLine } from "@/workers/gmail/ai-call.mjs";
import { vendorList } from "@/workers/gmail/emergency-repair.mjs";

// AI 紧急电话（2026-12-10 改成对话）：Twilio 回来要开场（s=answer）、交每一轮对方说的话（s=turn）、报通话结束（s=status）。
// 开场一句话 + 一个问题（不调模型，越快越好）；之后每一轮由模型按 ai-call.mjs 给的事实和目标回答，直到接 / 不接 / 不要再打。
// 对外以「某某 HOA 董事会的自动助理」说话，不报 FretGone 的名字。不录音；来回的文字记在 emergency_call.turns。
// 电话里接下的单只改库（confirmed_via），收信程序 15 秒内发邮件告诉业主。
// 没人接、不接、不要再打、答录机：只升级一次（result 从空变成有值的那一下），按顺序打给下一位同意过的董事。

const MODEL = () => process.env.FRETGONE_CALL_MODEL?.trim() || "openai/gpt-4.1-mini";
// 2026-12-10 实测一次 "Unauthenticated"：显式带上 key（去掉可能的空白），没有 key 再退回 Vercel OIDC。
const gateway = createGateway(process.env.AI_GATEWAY_API_KEY?.trim() ? { apiKey: process.env.AI_GATEWAY_API_KEY.trim() } : {});
const MAX_TURNS = 8;

const esc = (t: string) => t.replace(/[<>&"']/g, (ch) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[ch]!);
const say = (t: string) => `<Say voice="${callVoice()}">${esc(t)}</Say>`;
const url = (c: string, s: string, r = 0) => `${base()}/api/fretgone/emergency/call?c=${c}&amp;s=${s}&amp;r=${r}`;
const listen = (c: string, line: string, r: number) =>
  `<Gather input="speech dtmf" numDigits="1" timeout="6" speechTimeout="auto" language="en-US" action="${url(c, "turn", r)}" method="POST">${say(line)}</Gather>` +
  `<Redirect method="POST">${url(c, "turn", r)}</Redirect>`;

type Turn = { who: "assistant" | "them"; text: string };
type CallRow = { token: string; plan_ref: string; report_number: number; role: "vendor" | "director"; position: number; name: string | null; consent_token: string; result: string | null; turns: Turn[] };

export async function POST(request: Request) {
  const u = new URL(request.url);
  const params: Record<string, string> = {};
  for (const [k, v] of (await request.formData()).entries()) params[k] = String(v);
  if (!verifyTwilio(request, params)) return new Response("forbidden", { status: 403 });
  const c = u.searchParams.get("c") || "", step = u.searchParams.get("s") || "", round = Number(u.searchParams.get("r") || 0);
  if (!/^[a-z0-9]{24}$/.test(c)) return new Response("not found", { status: 404 });
  const sql = sqlClient();
  try {
    const [call] = await sql<CallRow[]>`select token, plan_ref, report_number, role, position, name, consent_token, result, turns from fretgone.emergency_call where token=${c}`;
    if (!call) return twiml("<Hangup/>");
    const [plan] = await sql`select reference, community, cap from fretgone.emergency_plan where reference=${call.plan_ref}`;
    const [report] = await sql`select what, location, phone, status from fretgone.emergency_report where reference=${call.plan_ref} and number=${call.report_number}`;
    if (!plan || !report) return twiml("<Hangup/>");
    const facts = { role: call.role, name: call.name, community: plan.community, what: report.what, where: report.location, ownerPhone: report.phone, cap: plan.cap };
    const turns: Turn[] = Array.isArray(call.turns) ? call.turns : [];
    const save = (t: Turn[]) => sql`update fretgone.emergency_call set turns=${sql.json(t)} where token=${c}`;

    // 只升级一次：result 还空着才写，写成功的那一个请求负责打下一通。
    const finish = async (result: string, escalate: boolean) => {
      const won = await sql`update fretgone.emergency_call set result=${result}, finished_at=now() where token=${c} and result is null returning token`;
      if (!won.length || !escalate) return;
      const [now] = await sql`select status from fretgone.emergency_report where reference=${call.plan_ref} and number=${call.report_number}`;
      if (!now || ["confirmed", "taken", "closed"].includes(now.status)) return;
      // 修理公司没接：改问名单上其它家（收信程序发）。董事不打电话（2026-12-13 jimmy）。
      if (call.role === "vendor") await sql`insert into fretgone.emergency_inbox (channel, sender, text, reference) values ('ask_others', ${params.To || "call"}, ${String(call.report_number)}, ${call.plan_ref})`;
    };

    if (step === "answer") {
      await sql`update fretgone.emergency_call set status='answered' where token=${c}`;
      const opening = openingLine(facts);
      if (/^machine/.test(params.AnsweredBy || "")) {
        await finish("voicemail", true);
        return twiml(say(`${opening.replace(/ Can you .*$/, "")} The details are in your texts. Thank you.`) + "<Hangup/>");
      }
      if (["confirmed", "taken", "closed"].includes(report.status)) {
        await finish("already handled", false);
        return twiml(say(`Hi, this is the ${plan.community || "association"} board's automated assistant. The emergency we texted about is already handled. Thank you.`) + "<Hangup/>");
      }
      await save([{ who: "assistant", text: opening }]);
      return twiml(listen(c, opening, 1));
    }

    if (step === "turn") {
      const heard = (params.SpeechResult || "").trim();
      after(() => logIntake({ channel: "voice", sender: params.To || null, text: heard }));
      const digits = (params.Digits || "").trim();
      if (!heard && !digits) {
        // 没听到：再问一次；第二次还没声音就结束（短信、邮件里有全部信息）。
        const ASK_AGAIN = "Sorry, are you there? Can you take it?";
        if (turns.at(-1)?.text === ASK_AGAIN) {
          await finish("no reply", true);
          return twiml(say("I'll leave it in your texts. Goodbye.") + "<Hangup/>");
        }
        await save([...turns, { who: "assistant", text: ASK_AGAIN }]);
        return twiml(listen(c, ASK_AGAIN, round + 1));
      }
      const history = [...turns];
      const reply = await nextTurn({
        facts, history, heard, digits,
        generate: async ({ system, messages }: { system: string; messages: { role: "user" | "assistant"; content: string }[] }) =>
          (await generateText({ model: gateway.languageModel(MODEL()), system, messages, maxOutputTokens: 200, temperature: 0.3 })).text,
      }).catch((e: Error) => {
        console.error("call turn failed:", e.message);
        return { say: "Sorry, I didn't catch that. Can you take it? Press 1 for yes, 2 for no.", outcome: "continue" as const };
      });
      await save([...history, { who: "them", text: heard || `pressed ${digits}` }, { who: "assistant", text: reply.say }]);

      if (reply.outcome === "accept") {
        if (call.role === "vendor") {
          const [full] = await sql`select vendors from fretgone.emergency_plan where reference=${call.plan_ref}`;
          const vendor = vendorList(full?.vendors).find((v: { name: string }) => v.name === call.name) as { email?: string } | undefined;
          await sql`update fretgone.emergency_report set status='confirmed', confirmed_at=now(), confirmed_via='phone', vendor_name=coalesce(vendor_name, ${call.name}), vendor_email=coalesce(vendor_email, ${vendor?.email || null}) where reference=${call.plan_ref} and number=${call.report_number} and status in ('open', 'dispatched')`;
        } else {
          const [d] = await sql`select email from fretgone.emergency_plan_director where reference=${call.plan_ref} order by position offset ${call.position} limit 1`;
          if (d) await sql`update fretgone.emergency_report set status='taken', taken_by=${d.email}, taken_at=now(), confirmed_via='phone' where reference=${call.plan_ref} and number=${call.report_number} and status in ('open', 'dispatched', 'confirmed') and taken_by is null`;
        }
        await finish("accepted", false);
        return twiml(say(reply.say) + "<Hangup/>");
      }
      if (reply.outcome === "stop") {
        await sql`update fretgone.call_consent set revoked_at=now(), revoked_how='asked on a call' where token=${call.consent_token} and revoked_at is null`;
        await finish("stopped calls", true);
        return twiml(say(reply.say) + "<Hangup/>");
      }
      if (reply.outcome === "decline") {
        await finish("declined", true);
        return twiml(say(reply.say) + "<Hangup/>");
      }
      if (history.length >= MAX_TURNS * 2) {
        await finish("no clear answer", true);
        return twiml(say(`${reply.say} I'll leave the rest in your texts. Goodbye.`) + "<Hangup/>");
      }
      return twiml(listen(c, reply.say, round + 1));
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
