import { isTurnId, readTurn } from "@/lib/fretgone/brain/web-turn";

// 页面切走再回来（或整页重装）时，来取还没拿到的那一句回话（lib/fretgone/brain/web-turn.ts）。只认页面自己起的随机编号。
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("id");
  const headers = { "cache-control": "no-store" };
  if (!isTurnId(id)) return Response.json({ error: "Bad request" }, { status: 400, headers });
  try {
    return Response.json(await readTurn(id), { headers });
  } catch (e) {
    console.warn("web turn read failed", e instanceof Error ? e.message.slice(0, 120) : "unknown");
    return Response.json({ error: "Try again" }, { status: 503, headers });
  }
}
