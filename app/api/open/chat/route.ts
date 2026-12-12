import { after } from "next/server";
import postgres from "postgres";
import { logOpen } from "@/app/open/log";
import { type ChatTurn, chat } from "@/lib/fretgone/open/assistant";
import { sendGmailMessage } from "@/lib/fretgone/gmail-send";
import { logIntake } from "@/lib/fretgone/intake";

// 网页聊天助手的接口（首页和 /open 右下角的聊天框）。公开、无登录；不存对话，只存用户主动给的反馈。
export const dynamic = "force-dynamic";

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
  const reply = await chat({ text, history, contextId: body.contextId, page }, { saveFeedback });
  after(() => logIntake({ channel: "web_chat", text }));
  logOpen("chat", request.headers.get("user-agent"), null, `${reply.intent}`);
  return Response.json(reply, { headers: { "cache-control": "no-store" } });
}
