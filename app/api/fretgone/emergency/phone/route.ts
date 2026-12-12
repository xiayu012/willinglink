import { after } from "next/server";
import { say, twiml, verifyTwilio } from "@/lib/fretgone/board-meeting/voice";
import { sqlClient } from "@/lib/fretgone/emergency/store";
import { logIntake } from "@/lib/fretgone/intake";
import { phoneCode } from "@/workers/gmail/emergency-repair.mjs";

export const dynamic = "force-dynamic";

// 业主打电话报紧急维修（2026-12-12 jimmy："业主只需要打电话给这个工具上报，它自动通知修理公司"）。
// 三步：报修码 → 出了什么事 → 在哪。记进 emergency_phone_report，收信程序十几秒内派出去并给来电号码发短信。
const base = () => (process.env.AMENDMENT_BASE_URL || "https://fretgone.com").replace(/\/$/, "");
const url = (q: string) => `${base()}/api/fretgone/emergency/phone?${q}`.replace(/&/g, "&amp;");
const askCode = (lead: string, tries: number) =>
  `<Gather input="dtmf" numDigits="6" timeout="8" method="POST" action="${url(`s=code&t=${tries}`)}">${say(`${lead} Please enter your community's six digit code.`)}</Gather>${say("We did not get a code. Please report it on the web page in your board's notice. Goodbye.")}<Hangup/>`;
const listen = (action: string, question: string) =>
  `<Gather input="speech" language="en-US" speechTimeout="auto" timeout="8" method="POST" action="${action}">${say(question)}</Gather>${say("Sorry, we did not hear you. Please call again. Goodbye.")}<Hangup/>`;

export async function POST(request: Request) {
  const params: Record<string, string> = {};
  for (const [k, v] of (await request.formData()).entries()) params[k] = typeof v === "string" ? v : "";
  if (!verifyTwilio(request, params)) return new Response("forbidden", { status: 403 });
  const u = new URL(request.url);
  const step = u.searchParams.get("s") ?? "";
  if (!step) return twiml(say("Emergency repairs. If there is fire, a gas smell, or someone is hurt, hang up and call 9 1 1.") + askCode("", 0));
  const sql = sqlClient();
  try {
    if (step === "code") {
      const tries = Number(u.searchParams.get("t") ?? 0);
      const active = await sql<{ reference: string }[]>`select reference from fretgone.emergency_plan where status = 'active'`;
      const plan = active.find((p) => phoneCode(p.reference) === (params.Digits ?? ""));
      if (!plan) return twiml(tries >= 2 ? say("We could not find that code. Please check your board's notice. Goodbye.") + "<Hangup/>" : askCode("That code did not work.", tries + 1));
      return twiml(listen(url(`s=what&ref=${plan.reference}`), "Tell me what is happening."));
    }
    const ref = u.searchParams.get("ref") ?? "";
    if (!/^[a-z0-9]{6,12}$/.test(ref)) return twiml("<Hangup/>");
    const heard = (params.SpeechResult ?? "").trim().slice(0, 500);
    if (step === "what") {
      // 第一句先记下，再问地点；地点没答上来也不丢。
      const [row] = await sql<{ id: number }[]>`insert into fretgone.emergency_phone_report (reference, caller, what, processed_at) values (${ref}, ${params.From ?? ""}, ${heard || "an emergency"}, null) returning id`;
      return twiml(`<Gather input="speech" language="en-US" speechTimeout="auto" timeout="6" method="POST" action="${url(`s=where&ref=${ref}&id=${row.id}`)}">${say("Where is it? Say the unit or area.")}</Gather><Redirect method="POST">${url(`s=where&ref=${ref}&id=${row.id}`)}</Redirect>`);
    }
    if (step === "where") {
      const id = Number(u.searchParams.get("id"));
      await sql`update fretgone.emergency_phone_report set place = ${heard} where id = ${id} and reference = ${ref}`;
      after(() => logIntake({ channel: "voice", sender: params.From || null, text: `Phone report ${ref}: ${heard}` }));
      return twiml(say("Got it. We are contacting the repair company now, and we will text you. Goodbye.") + "<Hangup/>");
    }
    return twiml("<Hangup/>");
  } finally {
    await sql.end().catch(() => {});
  }
}
