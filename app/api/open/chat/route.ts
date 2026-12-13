import { after } from "next/server";
import postgres from "postgres";
import { logOpen } from "@/app/open/log";
import { type ChatTurn, chat } from "@/lib/fretgone/open/assistant";
import { reviewConversation, smartThink } from "@/lib/fretgone/open/smart";
import { sendGmailMessage } from "@/lib/fretgone/gmail-send";
import { logIntake } from "@/lib/fretgone/intake";
import { readVid } from "@/lib/fretgone/visit";
import { CALL_911, HOTLINE, isDanger, isHappening } from "@/workers/gmail/emergency-intake.mjs";

// 网页聊天助手的接口（首页和 /open 右下角的聊天框）。公开、无登录；不存对话，只存用户主动给的反馈。
export const dynamic = "force-dynamic";
export const maxDuration = 180;

async function saveFeedback(f: { message: string; contact?: string; page?: string }) {
  const url = process.env.POSTGRES_URL?.trim();
  if (url) {
    const sql = postgres(url, { max: 1, idle_timeout: 5 });
    try {
      await sql`insert into fretgone.site_feedback (message, contact, page) values (${f.message}, ${f.contact ?? null}, ${f.page ?? null})`;
    } finally {
      await sql.end().catch(() => {});
    }
  }
  // 抄一份到 contact@ 收件箱，jimmy 不用查库也能看到。发信失败不影响用户。
  after(() =>
    sendGmailMessage({
      to: ["contact@fretgone.com"],
      subject: `Site feedback${f.contact ? ` from ${f.contact}` : ""}`,
      text: [f.message, "", `Page: ${f.page ?? "-"}`, `Reply to: ${f.contact ?? "(no email given)"}`].join("\n"),
    }).then(
      () => {},
      (e) => console.warn("Feedback email failed", e instanceof Error ? e.message.slice(0, 120) : "unknown"),
    ),
  );
}

async function noteNotTriggered(text: string) {
  const url = process.env.POSTGRES_URL?.trim();
  if (!url) return;
  const sql = postgres(url, { max: 1, idle_timeout: 5 });
  try {
    await sql`insert into fretgone.funnel_event (flow, step, detail) values ('emergency_intake', 'ask_not_triggered', ${text.slice(0, 300)})`;
  } catch (e) {
    console.warn("chat emergency note failed", e instanceof Error ? e.message.slice(0, 120) : "unknown");
  } finally {
    await sql.end().catch(() => {});
  }
}

export async function POST(request: Request) {
  let body: { text?: unknown; history?: unknown; contextId?: unknown; page?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Bad request" }, { status: 400 });
  }
  const text = typeof body.text === "string" ? body.text : "";
  const history = (Array.isArray(body.history) ? body.history : [])
    .filter((t): t is ChatTurn => !!t && (t.role === "user" || t.role === "assistant") && typeof t.text === "string")
    .slice(-8)
    .map((t) => ({ role: t.role, text: t.text.slice(0, 1500) }));
  const page = typeof body.page === "string" ? body.page.slice(0, 200) : undefined;
  const url = process.env.POSTGRES_URL?.trim();
  const sql = url ? postgres(url, { max: 1, idle_timeout: 5 }) : null;
  const smart = sql ? smartThink(sql) : null;
  const reply = await chat({ text, history, contextId: body.contextId, page }, { saveFeedback, think: smart?.think });
  after(async () => {
    const deeper = smart?.deeper();
    if (deeper && sql) await reviewConversation(sql, deeper);
    await sql?.end().catch(() => {});
  });
  // 半成品（2026-12-13 jimmy）：聊天框里说正在出事，现在还不能从这里派工，只告诉他打哪里，并记下来。
  // TODO(emergency-from-chat): 认出小区后走 takeEmergency(channel: "web_chat")，需要先确认他是这个小区的人。
  // 正在出事：聊天里还派不了工，记一条。AI 答得上时由它说；它用不了时给固定的那句。
  if (isHappening(text)) after(() => noteNotTriggered(text));
  if (isHappening(text) && !smart?.answered()) {
    const line = `${isDanger(text) ? CALL_911 : ""}To get a repair sent now, call or text ${HOTLINE}. This chat can't start it yet.`;
    reply.text = line;
    reply.spoken = line;
    reply.actions = [];
    reply.go = undefined;
  }
  const vid = readVid(request.headers);
  after(() => logIntake({ channel: "web_chat", text, sender: vid ? `vid:${vid}` : null }));
  logOpen("chat", request.headers.get("user-agent"), null, `${reply.intent}`);
  return Response.json(reply, { headers: { "cache-control": "no-store" } });
}
