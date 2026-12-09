import { db } from "@/lib/fretgone/board-meeting/voice";

export const runtime = "nodejs";

// 排查用：查某场会电话主持人那通电话在 Twilio 的状态（只回状态字段，不含号码）。
export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!/^[0-9a-f-]{36}$/.test(id)) return Response.json({ error: "bad id" }, { status: 400 });
  const sql = db();
  try {
    const [m] = await sql<{ voice_call_sid: string | null }[]>`select voice_call_sid from fretgone.board_meeting where id=${id}`;
    const callSid = m?.voice_call_sid;
    if (!callSid?.startsWith("CA")) return Response.json({ callSid: callSid ?? null });
    const sid = process.env.TWILIO_ACCOUNT_SID!.trim();
    const user = process.env.TWILIO_API_KEY_SID?.trim() || sid;
    const pass = process.env.TWILIO_API_KEY_SECRET?.trim() || process.env.TWILIO_AUTH_TOKEN!.trim();
    const auth = `Basic ${Buffer.from(`${user}:${pass}`).toString("base64")}`;
    const call = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Calls/${callSid}.json`, { headers: { authorization: auth } }).then((r) => r.json());
    const notes = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Calls/${callSid}/Notifications.json`, { headers: { authorization: auth } })
      .then((r) => r.json()).catch(() => ({}));
    return Response.json({
      status: call.status, duration: call.duration, answered_by: call.answered_by, start: call.start_time, end: call.end_time,
      notifications: (notes.notifications ?? []).map((n: { error_code?: string; message_text?: string }) => ({ code: n.error_code, text: String(n.message_text ?? "").slice(0, 300) })),
    });
  } finally {
    await sql.end();
  }
}
