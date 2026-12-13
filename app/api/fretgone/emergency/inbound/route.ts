import { createHash } from "node:crypto";
import { after } from "next/server";
import { twiml, verifyTwilio } from "@/lib/fretgone/board-meeting/voice";
import { sqlClient } from "@/lib/fretgone/emergency/store";
import { logIntake } from "@/lib/fretgone/intake";
import { callVoice } from "@/workers/gmail/ai-call.mjs";
import { CALL_911, isDanger, takeEmergency } from "@/workers/gmail/emergency-intake.mjs";

// 业主直接打我们的号码报紧急维修（2026-12-13 jimmy："业主就是直接给我们公司联系就行了"）。
// 问一句"什么坏了、地址"，认得出小区就立刻交给收信程序派修理公司；认不出再问一次，还认不出告诉我们的人。
// 不录音，只记听写出来的文字。不调模型，越快越好。

const esc = (t: string) => t.replace(/[<>&"']/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[c]!);
const say = (t: string) => `<Say voice="${callVoice()}">${esc(t)}</Say>`;
const action = (r: number) => `https://fretgone.com/api/fretgone/emergency/inbound?r=${r}`;
const listen = (line: string, r: number) =>
  `<Gather input="speech" timeout="6" speechTimeout="auto" language="en-US" action="/api/fretgone/emergency/inbound?r=${r}" method="POST">${say(line)}</Gather>` +
  `<Redirect method="POST">${action(r)}</Redirect>`;

export async function POST(request: Request) {
  const u = new URL(request.url);
  const params: Record<string, string> = {};
  for (const [k, v] of (await request.formData()).entries()) params[k] = String(v);
  if (!verifyTwilio(request, params)) return new Response("forbidden", { status: 403 });
  const round = Number(u.searchParams.get("r") || 0);
  if (!round) return twiml(listen("Emergency repairs. What broke, and what's the address?", 1));

  const heard = (params.SpeechResult || "").trim();
  // 隐藏号码：用通话编号记，回不了短信。
  const from = params.From?.startsWith("+") ? params.From : `call:${createHash("sha1").update(params.CallSid || "").digest("hex").slice(0, 10)}`;
  if (!heard) {
    return round >= 3
      ? twiml(say("I didn't hear anything. You can also text this number. Goodbye.") + "<Hangup/>")
      : twiml(listen("Sorry, what broke, and where?", round + 1));
  }
  after(() => logIntake({ channel: "voice", sender: from, text: heard }));
  const sql = sqlClient();
  try {
    // 打这条线的人就是来报修的：不管他用什么词，都当报修（"emergency" 让判断通过）。
    const took = await takeEmergency(sql, { channel: "voice", sender: from, text: `${heard} (emergency call)` });
    if (took?.reference) return twiml(say(`${isDanger(heard) ? CALL_911 : ""}Got it. We're contacting your repair company now. We'll text you when they confirm. Goodbye.`) + "<Hangup/>");
    if (round === 1) return twiml(listen(`${isDanger(heard) ? CALL_911 : ""}What's your community name or street address?`, 2));
    return twiml(say("I couldn't find your community. I've told our team. If it's dangerous, call 911. Goodbye.") + "<Hangup/>");
  } finally {
    await sql.end();
  }
}
