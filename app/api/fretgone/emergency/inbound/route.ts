import { createHash } from "node:crypto";
import { after } from "next/server";
import { twiml, verifyTwilio } from "@/lib/fretgone/board-meeting/voice";
import { sqlClient } from "@/lib/fretgone/emergency/store";
import { logIntake } from "@/lib/fretgone/intake";
import { callVoice } from "@/workers/gmail/ai-call.mjs";
import { CALL_911, isDanger, takeEmergency, unitIn } from "@/workers/gmail/emergency-intake.mjs";
import { converse } from "@/workers/gmail/brain.mjs";

// 业主直接打我们的号码报紧急维修（2026-12-13 jimmy："业主就是直接给我们公司联系就行了"）。
// 问一句"什么坏了、地址"，认得出小区就立刻交给收信程序派修理公司；认不出再问一次，还认不出告诉我们的人。
// 不录音，只记听写出来的文字。报修本身不等模型；对方是在问问题时由 AI 答。

/** 固定代码要说的话交给 AI 说（对方问了什么先答）；AI 用不了就照原话。 */
async function speak(sql: ReturnType<typeof sqlClient>, heard: string, line: string) {
  return (await converse({ sql, channel: "phone", message: heard, line, context: "They called our emergency repair number.", fast: true })).reply || line;
}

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
    // 第三句：回答追问的话转给修理公司。
    if (u.searchParams.get("more")) {
      await sql`insert into fretgone.emergency_inbox (channel, sender, text) values ('to_vendor', ${from}, ${heard.slice(0, 600)})`;
      return twiml(say("Thank you. I'm passing that on. Goodbye.") + "<Hangup/>");
    }
    // 打这条线的人就是来报修的：不管他用什么词，都当报修。
    const took = await takeEmergency(sql, { channel: "voice", sender: from, text: heard, always: true });
    if (took?.reference) {
      const got = `${isDanger(heard) ? CALL_911 : ""}Got it. We're contacting your repair company now.`;
      // 派工已经排队；AI 顺口问还缺的信息，答复转给修理公司。
      const line = await speak(sql, heard, `${got} ${unitIn(heard) ? "How" : "Which unit is it, and how"} does the repair company get in?`);
      return twiml(
        `<Gather input="speech" timeout="6" speechTimeout="auto" language="en-US" action="/api/fretgone/emergency/inbound?r=3&amp;more=1" method="POST">${say(line)}</Gather>` +
        say("We'll text you when they confirm. Goodbye.") + "<Hangup/>",
      );
    }
    // 还缺信息就接着问（小区 / 单元）；名单上没有就照实说。
    if (took && "ask" in took && took.ask && round < 3) return twiml(listen(await speak(sql, heard, took.reply), round + 1));
    return twiml(say(await speak(sql, heard, `${took?.reply ?? "I couldn't find your community."} If it's dangerous, call 911. Goodbye.`)) + "<Hangup/>");
  } finally {
    await sql.end();
  }
}
