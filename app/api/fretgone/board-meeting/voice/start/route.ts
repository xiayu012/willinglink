import { db, placeCall, stepUrl } from "@/lib/fretgone/board-meeting/voice";

export const runtime = "nodejs";

// 会议开始时由收信程序调用。只在刚被标记"开始拨号"的 5 分钟内、且还没拨过时拨一次，所以不需要额外口令。
export async function POST(request: Request) {
  const { id } = (await request.json().catch(() => ({}))) as { id?: string };
  if (!id || !/^[0-9a-f-]{36}$/.test(id)) return Response.json({ error: "bad id" }, { status: 400 });
  const sql = db();
  try {
    const [m] = await sql<{ meet_phone: string; meet_pin: string }[]>`
      update fretgone.board_meeting set voice_call_sid='dialing' where id=${id} and voice_call_sid is null and status='scheduled'
        and voice_started_at > now() - interval '5 minutes' and meet_phone is not null returning meet_phone, meet_pin`;
    if (!m) return Response.json({ ok: true, skipped: true });
    try {
      const callSid = await placeCall(m.meet_phone, m.meet_pin, stepUrl(id, "open"));
      await sql`update fretgone.board_meeting set voice_call_sid=${callSid} where id=${id}`;
      return Response.json({ ok: true });
    } catch (e) {
      console.warn(`voice call failed: ${e instanceof Error ? e.message : e}`);
      await sql`update fretgone.board_meeting set voice_call_sid='failed' where id=${id}`;
      return Response.json({ error: "call failed" }, { status: 502 });
    }
  } finally {
    await sql.end();
  }
}
