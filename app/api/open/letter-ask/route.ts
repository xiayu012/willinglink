import { missingQuestions } from "@/lib/fretgone/open/free-letter";

// “自由写信”写之前的那一眼：缺什么关键事实就最多问两句（2026-12-18）。公开、无登录、不存任何东西。
// 防滥用：同一个 IP 每小时最多 30 次（单实例内存计数，尽力而为）、便宜模型、问不出就返回空（页面直接写信）。
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const hits = new Map<string, number[]>();
const LIMIT = 30;
const HOUR = 3_600_000;

function allowed(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < HOUR);
  if (recent.length >= LIMIT) {
    hits.set(ip, recent);
    return false;
  }
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < HOUR)) hits.delete(k);
  return true;
}

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!allowed(ip)) return Response.json({ questions: [] });
  let body: { situation?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Bad request" }, { status: 400 });
  }
  const situation = typeof body.situation === "string" ? body.situation : "";
  return Response.json({ questions: await missingQuestions(situation) }, { headers: { "Cache-Control": "no-store" } });
}
