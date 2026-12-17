import { writeLetter, type LetterInput } from "@/lib/fretgone/open/free-letter";

// “自由写信”：业主用几句话说情况，AI 起草一封信。公开、无登录，不存原文、不发信（业主看过改过后从自己的邮箱发）。
// 防滥用：同一个 IP 每小时最多 10 次（单实例内存计数，尽力而为）、情况描述 3000 字符封顶、便宜模型。
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const hits = new Map<string, number[]>();
const LIMIT = 10;
const HOUR = 3_600_000;
const TO = ["board", "manager", "neighbor", "owners", "vendor", "insurer", "other"] as const;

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

const text = (x: unknown, max: number) => (typeof x === "string" ? x.replace(/[\r\n]+/g, " ").trim().slice(0, max) : "");

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!allowed(ip)) return Response.json({ error: "That is the limit for this hour. Please try again later." }, { status: 429 });
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Bad request" }, { status: 400 });
  }
  const input: LetterInput = {
    situation: typeof body.situation === "string" ? body.situation : "",
    to: TO.find((t) => t === body.to) ?? "board",
    state: text(body.state, 40),
    name: text(body.name, 80),
    home: text(body.home, 120),
    hoaName: text(body.hoaName, 120),
    today: new Date().toISOString().slice(0, 10),
  };
  const out = await writeLetter(input);
  if (!out.ok) return Response.json({ error: out.error }, { status: 422, headers: { "Cache-Control": "no-store" } });
  return Response.json(out.letter, { headers: { "Cache-Control": "no-store" } });
}
