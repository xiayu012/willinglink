import { explainPolicy, type ExplainInput } from "@/lib/fretgone/open/insurance-explain";

// 保险文件读成大白话（首页“What does the HOA insurance cover?”里的上传框）。公开、无登录；文件不存，只在这一次请求里读。
// 防滥用：同一个 IP 每小时最多 10 次（单实例内存计数，尽力而为），文件 3 MB、文本 3 万字符封顶，模型只用便宜档。
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const hits = new Map<string, number[]>();
const LIMIT = 10;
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
  if (!allowed(ip)) return Response.json({ error: "That is the limit for this hour. Please try again later." }, { status: 429 });
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Bad request" }, { status: 400 });
  }
  const file = body.file && typeof body.file === "object" ? (body.file as Record<string, unknown>) : null;
  const input: ExplainInput = {
    text: typeof body.text === "string" ? body.text : "",
    file: file && typeof file.mime === "string" && typeof file.base64 === "string" ? { mime: file.mime, base64: file.base64 } : undefined,
    state: typeof body.state === "string" ? body.state.slice(0, 40) : "",
    home: body.home === "condo" || body.home === "townhome" || body.home === "house" ? body.home : "",
  };
  const out = await explainPolicy(input);
  if (!out.ok) return Response.json({ error: out.error }, { status: 422, headers: { "Cache-Control": "no-store" } });
  return Response.json(out.result, { headers: { "Cache-Control": "no-store" } });
}
