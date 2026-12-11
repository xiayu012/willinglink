import { twiml, verifyTwilio } from "@/lib/fretgone/board-meeting/voice";
import { sqlClient } from "@/lib/fretgone/emergency/store";
import { callVoice, textTo } from "@/workers/gmail/ai-call.mjs";
import { vendorFor, vendorList } from "@/workers/gmail/emergency-repair.mjs";
import { drillResultText, drillScript } from "@/workers/gmail/health.mjs";

// 演练电话（2026-12-11）：有人给我们发 TEST，lib/fretgone/emergency/sms.ts 拨这通电话。
// 接通（s=answer）：说一句是演练、真出事时会怎样，然后挂断。不打给修理公司，不调模型。
// 结束（s=status）：记下结果，再发一条短信告诉对方演练通过没有。

const esc = (t: string) => t.replace(/[<>&"']/g, (ch) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[ch]!);

type DrillRow = { token: string; phone: string; status: string | null; community: string | null; vendors: string[] };

export async function POST(request: Request) {
  const u = new URL(request.url);
  const params: Record<string, string> = {};
  for (const [k, v] of (await request.formData()).entries()) params[k] = String(v);
  if (!verifyTwilio(request, params)) return new Response("forbidden", { status: 403 });
  const d = u.searchParams.get("d") || "", step = u.searchParams.get("s") || "";
  if (!/^[a-z0-9]{24}$/.test(d)) return new Response("not found", { status: 404 });
  const sql = sqlClient();
  try {
    const [row] = await sql<DrillRow[]>`select x.token, x.phone, x.status, p.community, p.vendors from fretgone.emergency_drill x
      join fretgone.emergency_plan p on p.reference=x.plan_ref where x.token=${d}`;
    if (!row) return twiml("<Hangup/>");
    if (step === "answer") {
      await sql`update fretgone.emergency_drill set status='answered' where token=${d}`;
      // 举例用最常见的那家：漏水找水管工；没有就用第一家。
      const vendor = vendorFor(row.vendors, "water leak") || vendorList(row.vendors)[0];
      const line = drillScript({ community: row.community, vendorName: vendor?.name });
      return twiml(`<Pause length="1"/><Say voice="${callVoice()}">${esc(line)}</Say><Hangup/>`);
    }
    if (step === "status") {
      const status = params.CallStatus || "failed";
      const seconds = params.CallDuration ? Number(params.CallDuration) : null;
      const won = await sql`update fretgone.emergency_drill set status=${status}, seconds=${seconds}
        where token=${d} and status in ('placing', 'ringing', 'answered') returning token`;
      // 「几秒接通」：Twilio 的通话时长从接通算起，没有振铃时长，所以只报通过与否，不报秒数。
      if (won.length) await textTo(row.phone, drillResultText({ community: row.community, status, seconds: null })).catch((e: Error) => console.error("drill result text failed:", e.message));
      return new Response("", { status: 204 });
    }
    return twiml("<Hangup/>");
  } finally {
    await sql.end();
  }
}
