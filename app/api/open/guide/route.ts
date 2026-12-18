import { after } from "next/server";
import { logOpen } from "@/app/open/log";
import { logIntake } from "@/lib/fretgone/intake";
import { guideTurn } from "@/lib/fretgone/open/guide";
import { readVid } from "@/lib/fretgone/visit";
import { HOTLINE, isHappening } from "@/workers/gmail/emergency-intake.mjs";

// 首页搜索框“导购”的接口（lib/fretgone/open/guide.ts）。公开、无登录、服务器不存对话：状态由浏览器每轮带上来。
// 和右下角的聊天（/api/open/chat）互相独立。防滥用：同一个 IP 每小时最多 80 轮（单实例内存计数，尽力而为）、便宜模型。
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const hits = new Map<string, number[]>();
const LIMIT = 80;
const HOUR = 3_600_000;
function allowed(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < HOUR);
  if (recent.length >= LIMIT) return false;
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < HOUR)) hits.delete(k);
  return true;
}

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!allowed(ip)) return Response.json({ error: "That is the limit for this hour. Please try again later." }, { status: 429 });
  let body: { text?: unknown; state?: unknown; skip?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Bad request" }, { status: 400 });
  }
  const text = typeof body.text === "string" ? body.text : "";
  const reply = await guideTurn({ text, state: body.state, skip: body.skip === true });
  const vid = readVid(request.headers);
  if (text.trim()) after(() => logIntake({ channel: "web_chat", text: text.slice(0, 2000), sender: vid ? `vid:${vid}` : null }));
  logOpen("suggest", request.headers.get("user-agent"), null, reply.items.map((i) => i.id).join(","));
  return Response.json({ ...reply, hotline: isHappening(text) ? HOTLINE : undefined }, { headers: { "cache-control": "no-store" } });
}
