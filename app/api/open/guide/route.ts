import { after } from "next/server";
import { logOpen } from "@/app/open/log";
import { logIntake } from "@/lib/fretgone/intake";
import { recordStep } from "@/lib/fretgone/funnel";
import { cleanState, guideTurn } from "@/lib/fretgone/open/guide";
import { metered } from "@/lib/fretgone/open/meter";
import { recordPaid } from "@/lib/fretgone/open/pick";
import { readTeam, readVid } from "@/lib/fretgone/visit";
import { HOTLINE, isHappening } from "@/workers/gmail/emergency-intake.mjs";

// 首页搜索框“导购”的接口（lib/fretgone/open/guide.ts）。公开、无登录、服务器不存对话：状态由浏览器每轮带上来。
// 和右下角的聊天（/api/open/chat）互相独立。防滥用：同一个 IP 每小时最多 80 轮（单实例内存计数，尽力而为）、便宜模型。
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const hits = new Map<string, number[]>();
// 本机跑自动试穿（scripts/fit-check.ts）时用环境变量放宽；线上不设这个变量，就是 80。
const LIMIT = Number(process.env.FRETGONE_GUIDE_HOURLY_LIMIT) || 80;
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
  const before = cleanState(body.state);
  const { value: reply, usd, paid } = await metered(() => guideTurn({ text, state: body.state, skip: body.skip === true }));
  // 这段对话到现在一共花了多少（2026-12-18 jimmy：统计一个用户从开始到对话结束多少钱）。
  // 每轮记一条 ask_search / cost，ref 是这段对话的编号，detail 是“累计美元|轮数”；同一个编号最后一条就是整段对话的花费。
  reply.state.cid = before.cid ?? crypto.randomUUID().replace(/-/g, "").slice(0, 12);
  reply.state.turns = (before.turns ?? 0) + 1;
  reply.state.cost = Math.round(((before.cost ?? 0) + usd) * 1e6) / 1e6;
  const { cid, turns, cost } = reply.state;
  after(() => recordStep("ask_search", "cost", cid, `${cost.toFixed(5)}|${turns}`));
  if (paid > 0) after(() => recordPaid("guide", paid));
  // 没有合适功能的话记一笔（只记次数和对话编号，话本身已在收件口里）：这是“下一个该做什么功能”的线索。
  if (reply.items.length === 0 && reply.state.said.length <= 1 && text.trim()) after(() => recordStep("ask_search", "no_tool", cid, "first"));
  const vid = readVid(request.headers);
  // 带 team 标记的请求（我们自己的测试）不进总收件口：否则测试里编的“炉子漏气”会被当成紧急来信，发出“Urgent message”提醒邮件并进每日待办（2026-12-18 抽查时发现）。
  if (text.trim() && !readTeam(request.headers)) after(() => logIntake({ channel: "web_chat", text: text.slice(0, 2000), sender: vid ? `vid:${vid}` : null }));
  logOpen("suggest", request.headers.get("user-agent"), null, reply.items.map((i) => i.id).join(","));
  return Response.json({ ...reply, hotline: isHappening(text) ? HOTLINE : undefined }, { headers: { "cache-control": "no-store" } });
}
