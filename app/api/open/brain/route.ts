import { after } from "next/server";
import postgres from "postgres";
import { cleanBrainState, talk } from "@/lib/fretgone/brain/brain";
import { logOpen } from "@/app/open/log";
import { recordStep } from "@/lib/fretgone/funnel";
import { sendGmailMessage } from "@/lib/fretgone/gmail-send";
import { logIntake } from "@/lib/fretgone/intake";
import { recordPaid } from "@/lib/fretgone/brain/spend";
import { readTeam, readVid } from "@/lib/fretgone/visit";
import { requestBuild } from "@/workers/gmail/feature-pipeline.mjs";
import { HOTLINE, isHappening } from "@/workers/gmail/emergency-intake.mjs";
import { MAX_FILES, readFiles } from "@/workers/gmail/read-files.mjs";

// 唯一的 AI（lib/fretgone/brain）在网页上的入口。逐行 JSON 流回：{t:"text"} 一小段话，最后 {t:"done"} 带按钮、信和会话。
// 会话还在浏览器里。防滥用：同一 IP 每小时 80 轮；每日花费上限和其它付费调用共用。
export const dynamic = "force-dynamic";
export const maxDuration = 300;

const hits = new Map<string, number[]>();
const HOUR = 3_600_000;
function allowed(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < HOUR);
  if (recent.length >= 80) return false;
  hits.set(ip, [...recent, now]);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < HOUR)) hits.delete(k);
  return true;
}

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

// 网页聊天里交来的开发需求（jimmy 2026-12-20）。来的是任何访客，所以只写代码开 PR，不自动合并（auto-feature.yml），一天最多三张。
async function requestFromWeb(build: { request: string; slug: string }) {
  const url = process.env.POSTGRES_URL?.trim();
  if (!url) return;
  const sql = postgres(url, { max: 1, idle_timeout: 5 });
  try {
    const [n] = await sql`select count(*)::int as n from fretgone.feature_request where community = 'web' and created_at > now() - interval '1 day'`;
    if (Number(n?.n ?? 0) < 3) await requestBuild(sql, { community: "web", requester: "web", ...build });
  } catch (e) {
    console.warn("web feature request failed", e instanceof Error ? e.message.slice(0, 120) : "unknown");
  } finally {
    await sql.end().catch(() => {});
  }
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
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!allowed(ip)) return Response.json({ error: "That is the limit for this hour. Please try again later." }, { status: 429 });
  let body: { text?: unknown; state?: unknown; channel?: unknown; background?: unknown; outsider?: unknown; mayBuild?: unknown; files?: unknown; attached?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Bad request" }, { status: 400 });
  }
  const text = typeof body.text === "string" ? body.text.trim() : "";
  // 网页传文件本身，在这里读；收信程序自己读好了传文字（它收到的图片常超过一次请求能收的大小）。
  const files = (Array.isArray(body.files) ? body.files : []).slice(0, MAX_FILES + 1) as { name?: string; type?: string; data?: string }[];
  if (!text && !files.length) return Response.json({ error: "Bad request" }, { status: 400 });
  // 收信程序也走这里（workers/gmail/email-ai.mjs）：来信它自己已经进了总收件口，这里不重复记。
  const channel = body.channel === "email" ? "email" : "web";
  const background = typeof body.background === "string" ? body.background : "";
  const vid = readVid(request.headers);
  // 我们自己的测试（team 标记）不进总收件口。
  const team = readTeam(request.headers);
  if (!team && channel === "web" && isHappening(text)) after(() => noteNotTriggered(text));
  if (!team && channel === "web") after(() => logIntake({ channel: "web_chat", text: [text.slice(0, 2000), files.length ? `[attached: ${files.map((f) => String(f?.name ?? "file").slice(0, 60)).join(", ")}]` : ""].filter(Boolean).join("\n"), sender: vid ? `vid:${vid}` : null }));
  const encoder = new TextEncoder();
  let usd = 0;
  let note: (() => Promise<unknown>) | undefined;
  after(async () => {
    if (usd > 0) await recordPaid("brain", usd);
    await note?.();
  });
  const stream = new ReadableStream({
    async start(controller) {
      const send = (x: unknown) => {
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify(x)}\n`));
        } catch {}
      };
      const read = channel === "web" && files.length ? await readFiles(files).catch(() => null) : null;
      const attached = read?.attached ?? (channel === "email" && typeof body.attached === "string" ? body.attached : "");
      const reply = await talk(cleanBrainState(body.state), text, { channel, background, attached, outsider: channel === "email" && body.outsider === true, mayBuild: channel === "web" || body.mayBuild === true, onText: (piece) => send({ t: "text", piece }), saveFeedback: async (f) => { if (!team) await saveFeedback(f); } }).catch(() => null);
      usd = (reply?.usd ?? 0) + (read?.usd ?? 0);
      if (reply) {
        // 一段对话累计花多少、推荐了什么（和旧导购记在同一处，前后能比）。
        const s = reply.state;
        s.cid ??= crypto.randomUUID().replace(/-/g, "").slice(0, 12);
        s.turns = (s.turns ?? 0) + 1;
        s.cost = Math.round(((s.cost ?? 0) + usd) * 1e6) / 1e6;
        const { cid, turns, cost } = s;
        const wanted = channel === "web" && !team ? reply.build : undefined;
        note = async () => {
          await recordStep("ask_search", "cost", cid, `${cost.toFixed(5)}|${turns}`);
          if (wanted) await requestFromWeb(wanted);
        };
        logOpen("suggest", request.headers.get("user-agent"), null, [reply.offer, ...reply.drafts.map((d) => d.id)].filter(Boolean).join(","));
      }
      send(reply ? { t: "done", text: reply.text, offer: reply.offer, drafts: reply.drafts, state: reply.state, build: channel === "email" ? reply.build : undefined, hotline: isHappening(text) ? HOTLINE : undefined } : { t: "failed" });
      try {
        controller.close();
      } catch {}
    },
  });
  return new Response(stream, { headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store" } });
}
