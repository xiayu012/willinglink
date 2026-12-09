export const runtime = "nodejs";

// Twilio 通话状态回调：只写日志，便于排查电话主持人没接通的原因。
export async function POST(request: Request) {
  const f = await request.formData().catch(() => null);
  const g = (k: string) => String(f?.get(k) ?? "");
  console.log(
    `voice status: sid=${g("CallSid")} status=${g("CallStatus")} dur=${g("CallDuration")} err=${g("ErrorCode")} sip=${g("SipResponseCode")} answeredBy=${g("AnsweredBy")}`,
  );
  return new Response(null, { status: 204 });
}
