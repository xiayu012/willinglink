import { logIntake } from "@/lib/fretgone/intake";
import { after } from "next/server";
import { createGateway } from "@ai-sdk/gateway";
import { generateText } from "ai";
import { twiml, verifyTwilio } from "@/lib/fretgone/board-meeting/voice";
import { sqlClient } from "@/lib/fretgone/emergency/store";
import { base, callVoice, parseTurn } from "@/workers/gmail/ai-call.mjs";
import { followUpOpening, followUpSystem } from "@/workers/gmail/follow-up.mjs";

// 催办电话（2026-12-10）：业主的助理打物业办公室座机，问"什么时候能给"。开场一句（不调模型），
// 之后每一轮按 follow-up.mjs 的事实和目标由模型回答，拿到答复或日期就道谢挂断。
// 只改库（follow_up_call.result / turns），收信程序把对方的话发给业主。不录音。

const MODEL = () => process.env.FRETGONE_CALL_MODEL?.trim() || "openai/gpt-4.1-mini";
const gateway = createGateway(process.env.AI_GATEWAY_API_KEY?.trim() ? { apiKey: process.env.AI_GATEWAY_API_KEY.trim() } : {});
const esc = (t: string) => t.replace(/[<>&"']/g, (ch) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[ch]!);
const say = (t: string) => `<Say voice="${callVoice()}">${esc(t)}</Say>`;
const url = (c: string, s: string) => `${base()}/api/fretgone/followup/call?c=${c}&amp;s=${s}`;
const listen = (c: string, line: string) =>
  `<Gather input="speech" timeout="6" speechTimeout="auto" language="en-US" action="${url(c, "turn")}" method="POST">${say(line)}</Gather><Redirect method="POST">${url(c, "turn")}</Redirect>`;

type Turn = { who: "assistant" | "them"; text: string };

export async function POST(request: Request) {
  const u = new URL(request.url);
  const params: Record<string, string> = {};
  for (const [k, v] of (await request.formData()).entries()) params[k] = String(v);
  if (!verifyTwilio(request, params)) return new Response("forbidden", { status: 403 });
  const c = u.searchParams.get("c") || "", step = u.searchParams.get("s") || "";
  if (!/^[a-z0-9]{24}$/.test(c)) return new Response("not found", { status: 404 });
  const sql = sqlClient();
  try {
    const [call] = await sql`select token, reference, turns, result from fretgone.follow_up_call where token=${c}`;
    if (!call) return twiml("<Hangup/>");
    const [fc] = await sql`select owner_name, home, hoa_name, manager_email, need, to_char(emailed_on,'YYYY-MM-DD') as emailed_on from fretgone.follow_up_case where reference=${call.reference}`;
    if (!fc) return twiml("<Hangup/>");
    const turns: Turn[] = Array.isArray(call.turns) ? call.turns : [];
    const save = (t: Turn[]) => sql`update fretgone.follow_up_call set turns=${sql.json(t)} where token=${c}`;
    const finish = (result: string) => sql`update fretgone.follow_up_call set result=${result}, finished_at=now() where token=${c} and result is null`;

    if (step === "answer") {
      if (/^machine/.test(params.AnsweredBy || "")) {
        await finish("voicemail");
        return twiml(say(`${followUpOpening(fc).replace(/ When can .*$/, "")} Please reply to that email. Thank you.`) + "<Hangup/>");
      }
      const opening = followUpOpening(fc);
      await save([{ who: "assistant", text: opening }]);
      return twiml(listen(c, opening));
    }
    if (step === "turn") {
      const heard = (params.SpeechResult || "").trim();
      after(() => logIntake({ channel: "voice", sender: params.To || null, text: heard }));
      if (!heard) {
        const again = "Sorry, are you there? When can they expect an answer?";
        if (turns.at(-1)?.text === again) {
          await finish("no reply");
          return twiml(say("I'll let them know. Goodbye.") + "<Hangup/>");
        }
        await save([...turns, { who: "assistant", text: again }]);
        return twiml(listen(c, again));
      }
      const messages = [...turns.map((t) => ({ role: t.who === "assistant" ? ("assistant" as const) : ("user" as const), content: t.text })), { role: "user" as const, content: heard }];
      const reply = await generateText({ model: gateway.languageModel(MODEL()), system: followUpSystem(fc), messages, maxOutputTokens: 200, temperature: 0.3 })
        .then((r) => parseTurn(r.text.replace(/"answered"/, '"accept"').replace(/"refused"/, '"decline"')))
        .catch((e: Error) => {
          console.error("follow-up turn failed:", e.message);
          return { say: "Thank you. I'll pass that on. Goodbye.", outcome: "accept" as const };
        });
      const next: Turn[] = [...turns, { who: "them", text: heard }, { who: "assistant", text: reply.say }];
      await save(next);
      if (reply.outcome === "accept" || reply.outcome === "decline" || next.length >= 12) {
        await finish(reply.outcome === "decline" ? "refused" : "answered");
        return twiml(say(reply.say) + "<Hangup/>");
      }
      return twiml(listen(c, reply.say));
    }
    if (step === "status") {
      await sql`update fretgone.follow_up_call set status=${params.CallStatus || ""} where token=${c}`;
      if (call.result == null) await finish(params.CallStatus === "completed" ? "hung up" : "no answer");
      return new Response(null, { status: 204 });
    }
    return twiml("<Hangup/>");
  } finally {
    await sql.end();
  }
}
