import { logOpen } from "@/app/open/log";
import { logIntake } from "@/lib/fretgone/intake";
import { suggest } from "@/lib/fretgone/open/suggest";
import { readTeam, readVid } from "@/lib/fretgone/visit";
import { HOTLINE, isHappening } from "@/workers/gmail/emergency-intake.mjs";
import { after } from "next/server";

// 首页搜索框的接口（2026-12-18 jimmy：搜索框只吐功能，不聊天）。公开、无登录、不存对话。
// 和右下角的聊天（/api/open/chat）互相独立：这里没有对话上下文、没有历史、不调用聊天助手。
export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function POST(request: Request) {
  let body: { text?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Bad request" }, { status: 400 });
  }
  const text = typeof body.text === "string" ? body.text.trim().slice(0, 2000) : "";
  if (!text) return Response.json({ items: [] });
  const items = await suggest(text);
  const vid = readVid(request.headers);
  // team 标记的测试请求不进总收件口（见 /api/open/guide）。
  if (!readTeam(request.headers)) after(() => logIntake({ channel: "web_chat", text, sender: vid ? `vid:${vid}` : null }));
  logOpen("suggest", request.headers.get("user-agent"), null, items.map((i) => i.id).join(","));
  // 正在出事：把电话给他（这里派不了工）。
  return Response.json({ items, hotline: isHappening(text) ? HOTLINE : undefined }, { headers: { "cache-control": "no-store" } });
}
