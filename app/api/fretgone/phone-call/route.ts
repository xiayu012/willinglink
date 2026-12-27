import { after } from "next/server";
import { logIntake } from "@/lib/fretgone/intake";
import { callTurn } from "@/lib/fretgone/brain/live";
import { twiml, verifyTwilio } from "@/lib/fretgone/board-meeting/voice";
import { sqlClient } from "@/lib/fretgone/emergency/store";
import { base, callVoice, parseTurn } from "@/workers/gmail/ai-call.mjs";
import { callByToken, callOpening, callSystem, endCall, phoneHandOn, saveTurns } from "@/workers/gmail/phone-call.mjs";

// 打电话这只手接通以后（workers/gmail/phone-call.mjs）：开场一句不调模型，之后每轮按事实和目标由模型回答。只改库，不录音。开关关着只挂断。

const esc = (t: string) => t.replace(/[<>&"']/g, (ch) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[ch]!);
const say = (t: string) => `<Say voice="${callVoice()}">${esc(t)}</Say>`;
const url = (c: string, s: string) => `${base()}/api/fretgone/phone-call?c=${c}&amp;s=${s}`;
const listen = (c: string, line: string) =>
  `<Gather input="speech" timeout="6" speechTimeout="auto" language="en-US" action="${url(c, "turn")}" method="POST">${say(line)}</Gather><Redirect method="POST">${url(c, "turn")}</Redirect>`;

type Turn = { who: "assistant" | "them"; text: string };

export async function POST(request: Request) {
  const u = new URL(request.url);
  const params: Record<string, string> = {};
  for (const [k, v] of (await request.formData()).entries()) params[k] = String(v);
  if (!verifyTwilio(request, params)) return new Response("forbidden", { status: 403 });
  const token = u.searchParams.get("c") || "", step = u.searchParams.get("s") || "";
  if (!/^[a-z0-9]{24}$/.test(token)) return new Response("not found", { status: 404 });
  if (!phoneHandOn()) return twiml("<Hangup/>");
  const sql = sqlClient();
  try {
    const call = await callByToken(sql, token);
    if (!call) return twiml("<Hangup/>");
    if (step === "status") {
      await endCall(sql, call.id, params.CallStatus === "completed" ? "hung up" : "no answer");
      return new Response(null, { status: 204 });
    }
    if (!call.open) return twiml("<Hangup/>");
    const turns: Turn[] = Array.isArray(call.turns) ? call.turns : [];
    const hangUp = async (line: string, result: string) => {
      await endCall(sql, call.id, result);
      return twiml(say(line) + "<Hangup/>");
    };
    if (step === "answer") {
      if (/^machine/.test(params.AnsweredBy || "")) return await hangUp(`${callOpening(call)} Thank you.`, "voicemail");
      await saveTurns(sql, call.id, [{ who: "assistant", text: callOpening(call) }]);
      return twiml(listen(token, callOpening(call)));
    }
    if (step !== "turn") return twiml("<Hangup/>");
    const heard = (params.SpeechResult || "").trim();
    after(() => logIntake({ channel: "voice", sender: params.To || null, text: heard }));
    if (!heard) {
      const again = "Sorry, are you there?";
      if (turns.at(-1)?.text === again) return await hangUp("I'll let them know. Goodbye.", "no reply");
      await saveTurns(sql, call.id, [...turns, { who: "assistant", text: again }]);
      return twiml(listen(token, again));
    }
    const messages = [...turns.map((t) => ({ role: t.who === "assistant" ? ("assistant" as const) : ("user" as const), content: t.text })), { role: "user" as const, content: heard }];
    const reply = await callTurn({ system: callSystem(call), messages })
      .then((text) => parseTurn(text.replace(/"answered"/, '"accept"').replace(/"refused"/, '"decline"')))
      .catch((e: Error) => {
        console.error("phone turn failed:", e.message);
        return { say: "Thank you. I'll pass that on. Goodbye.", outcome: "accept" as const };
      });
    const next: Turn[] = [...turns, { who: "them", text: heard }, { who: "assistant", text: reply.say }];
    await saveTurns(sql, call.id, next);
    if (reply.outcome === "accept" || reply.outcome === "decline" || next.length >= 12) return await hangUp(reply.say, reply.outcome === "decline" ? "refused" : "answered");
    return twiml(listen(token, reply.say));
  } finally {
    await sql.end();
  }
}
