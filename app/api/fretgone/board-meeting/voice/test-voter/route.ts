import { db } from "@/lib/fretgone/board-meeting/voice";

export const runtime = "nodejs";

// 测试用"假董事"：再拨一通电话进同一个 Meet，隔几秒说一次 yes，用来验证电话主持人能否听到并记票。
// 只对至少两位、且最多一位不是 contact+…@fretgone.com 测试地址的董事、且主持人电话正在进行的会议生效。
export async function POST(request: Request) {
  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!/^[0-9a-f-]{36}$/.test(id)) return Response.json({ error: "bad id" }, { status: 400 });
  const sql = db();
  try {
    const [m] = await sql<{ meet_phone: string; meet_pin: string; n: number; t: number }[]>`
      select b.meet_phone, b.meet_pin, count(*)::int n, count(*) filter (where x.email like 'contact+%@fretgone.com')::int t
      from fretgone.board_meeting b join fretgone.board_meeting_member x on x.meeting_id=b.id
      where b.id=${id} and b.voice_call_sid like 'CA%' group by 1, 2`;
    if (!m || m.t < 2 || m.t < m.n - 1 || !m.meet_phone) return Response.json({ error: "not a live test meeting" }, { status: 403 });
    const sid = process.env.TWILIO_ACCOUNT_SID!.trim();
    const user = process.env.TWILIO_API_KEY_SID?.trim() || sid;
    const pass = process.env.TWILIO_API_KEY_SECRET?.trim() || process.env.TWILIO_AUTH_TOKEN!.trim();
    const auth = `Basic ${Buffer.from(`${user}:${pass}`).toString("base64")}`;
    const from = (await fetch(`https://messaging.twilio.com/v1/Services/${process.env.TWILIO_MESSAGING_SERVICE_SID!.trim()}/PhoneNumbers?PageSize=5`, { headers: { authorization: auth } })
      .then((r) => r.json())).phone_numbers?.[0]?.phone_number;
    const twiml = `<Response><Pause length="5"/>${'<Say voice="Polly.Matthew">Yes.</Say><Pause length="4"/>'.repeat(30)}</Response>`;
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Calls.json`, {
      method: "POST",
      headers: { authorization: auth, "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ To: m.meet_phone, From: from, Twiml: twiml, SendDigits: `wwwwwwww${m.meet_pin}#`, TimeLimit: "300" }),
    });
    const body = await res.json().catch(() => ({}));
    console.log(`voice test voter: status=${res.status} ${body?.status ?? body?.message ?? ""}`);
    return Response.json({ ok: res.ok, status: body?.status ?? null });
  } finally {
    await sql.end();
  }
}
