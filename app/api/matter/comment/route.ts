import postgres from "postgres";
import { loadMatter } from "@/lib/fretgone/matter";
import { sendGmailMessage } from "@/lib/fretgone/gmail-send";
import { matterRefFromKey, matterUrl } from "@/workers/gmail/matter-link.mjs";

export const runtime = "nodejs";

// 事项页上写的意见（2026-12-17）：只发给这件事邮件线上已有的人，不能填别的收件人；每个事项每小时最多 10 条，每个 IP 每小时最多 10 条。
const seen = new Map<string, number[]>();
const limited = (ip: string) => {
  const now = Date.now();
  const list = (seen.get(ip) || []).filter((t) => now - t < 3_600_000);
  if (list.length >= 10) { seen.set(ip, list); return true; }
  list.push(now); seen.set(ip, list); return false;
};
const clean = (x: unknown, max: number) => String(x ?? "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").replace(/\r\n?/g, "\n").trim().slice(0, max);

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (limited(ip)) return Response.json({ error: "Too many comments. Try again later." }, { status: 429 });
  const body = (await request.json().catch(() => null)) as { key?: string; name?: string; text?: string } | null;
  const ref = matterRefFromKey(String(body?.key || ""));
  const text = clean(body?.text, 2000);
  const name = clean(body?.name, 80);
  if (!ref) return Response.json({ error: "This link is not valid." }, { status: 404 });
  if (text.length < 5) return Response.json({ error: "Write at least a few words." }, { status: 400 });
  const matter = await loadMatter(ref);
  if (!matter) return Response.json({ error: "This matter was not found." }, { status: 404 });
  const url = process.env.POSTGRES_URL?.trim();
  if (!url) return Response.json({ error: "Comments are not available right now." }, { status: 503 });
  const sql = postgres(url, { max: 1, idle_timeout: 5 });
  try {
    const [{ n }] = await sql`select count(*)::int n from fretgone.matter_comment where reference=${ref} and created_at > now() - interval '1 hour'`;
    if (n >= 10) return Response.json({ error: "This matter has had many comments this hour. Try again later." }, { status: 429 });
    const to = matter.participants.filter((p) => /^[^\s@<>,;]+@[^\s@<>,;]+\.[a-z]{2,}$/i.test(p)).slice(0, 30);
    if (to.length === 0) return Response.json({ error: "No one is on this thread yet." }, { status: 400 });
    const who = name || "A participant";
    const link = matterUrl(ref);
    const [row] = await sql`insert into fretgone.matter_comment (reference, author_name, body, sent_to) values (${ref}, ${name}, ${text}, ${sql.array(to)}::text[]) returning id`;
    try {
      await sendGmailMessage({
        to,
        subject: `Re: ${matter.subject || "A shared matter"} ${matter.tag}`.slice(0, 200),
        text: [
          `${who} wrote on the shared page for this matter:`,
          "",
          text,
          "",
          "To answer, use Reply all so everyone on the thread sees it and it stays in the same record.",
          link ? `Everyone on this thread can follow it and add a comment here: ${link}` : "",
          "",
          "This comment was typed on the page by someone who has the link. We have not checked who they are.",
        ].filter((l, i, a) => !(l === "" && a[i - 1] === "")).join("\n"),
      });
    } catch (error) {
      await sql`delete from fretgone.matter_comment where id=${row.id}`.catch(() => {});
      throw error;
    }
    return Response.json({ ok: true, sent: to.length });
  } catch (error) {
    console.warn("Matter comment failed", error instanceof Error ? error.message.slice(0, 120) : "unknown");
    return Response.json({ error: "Could not send that right now." }, { status: 500 });
  } finally {
    await sql.end().catch(() => {});
  }
}
