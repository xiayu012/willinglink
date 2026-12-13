import { saveVisit } from "@/lib/fretgone/visit";

export const runtime = "nodejs";

// 浏览器里才拿得到的信息（屏幕、时区、来源页等），页面打开时发一次（app/visit-beacon.tsx）。
const FIELDS = ["page", "referrer", "screen", "viewport", "pixelRatio", "timeZone", "languages", "platform", "touch", "connection", "cores", "memory", "colorScheme"];

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return new Response(null, { status: 400 });
  const client = Object.fromEntries(FIELDS.filter((k) => body[k] != null).map((k) => [k, String(body[k]).slice(0, 300)]));
  await saveVisit(request.headers, String(client.page ?? "/").slice(0, 500), "BEACON", client);
  return new Response(null, { status: 204 });
}
