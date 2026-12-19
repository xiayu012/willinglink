import { after } from "next/server";
import { cleanBrainState, talk } from "@/lib/fretgone/brain/brain";
import { logOpen } from "@/app/open/log";
import { recordStep } from "@/lib/fretgone/funnel";
import { logIntake } from "@/lib/fretgone/intake";
import { recordPaid } from "@/lib/fretgone/brain/spend";
import { readTeam, readVid } from "@/lib/fretgone/visit";
import { HOTLINE, isHappening } from "@/workers/gmail/emergency-intake.mjs";

// 唯一的 AI（lib/fretgone/brain）在网页上的入口。逐行 JSON 流回：{t:"text"} 一小段话，最后 {t:"done"} 带按钮、信和会话。
// 会话还在浏览器里。防滥用：同一 IP 每小时 80 轮；每日花费上限和其它付费调用共用。
export const dynamic = "force-dynamic";
export const maxDuration = 120;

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

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!allowed(ip)) return Response.json({ error: "That is the limit for this hour. Please try again later." }, { status: 429 });
  let body: { text?: unknown; state?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Bad request" }, { status: 400 });
  }
  const text = typeof body.text === "string" ? body.text.trim() : "";
  if (!text) return Response.json({ error: "Bad request" }, { status: 400 });
  const vid = readVid(request.headers);
  // 我们自己的测试（team 标记）不进总收件口。
  if (!readTeam(request.headers)) after(() => logIntake({ channel: "web_chat", text: text.slice(0, 2000), sender: vid ? `vid:${vid}` : null }));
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
      const reply = await talk(cleanBrainState(body.state), text, { onText: (piece) => send({ t: "text", piece }) }).catch(() => null);
      usd = reply?.usd ?? 0;
      if (reply) {
        // 一段对话累计花多少、推荐了什么（和旧导购记在同一处，前后能比）。
        const s = reply.state;
        s.cid ??= crypto.randomUUID().replace(/-/g, "").slice(0, 12);
        s.turns = (s.turns ?? 0) + 1;
        s.cost = Math.round(((s.cost ?? 0) + usd) * 1e6) / 1e6;
        const { cid, turns, cost } = s;
        note = () => recordStep("ask_search", "cost", cid, `${cost.toFixed(5)}|${turns}`);
        logOpen("suggest", request.headers.get("user-agent"), null, [reply.offer, ...reply.drafts.map((d) => d.id)].filter(Boolean).join(","));
      }
      send(reply ? { t: "done", text: reply.text, offer: reply.offer, drafts: reply.drafts, state: reply.state, hotline: isHappening(text) ? HOTLINE : undefined } : { t: "failed" });
      try {
        controller.close();
      } catch {}
    },
  });
  return new Response(stream, { headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store" } });
}
