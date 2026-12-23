import { openPicture } from "@/lib/fretgone/owner-survey/pictures";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const p = await openPicture(q.get("key") || "", q.get("id") || "").catch(() => null);
  if (!p) return new Response(null, { status: 404 });
  // 图存好就不再变，浏览器自己留着，不必每次来取。
  return new Response(new Uint8Array(p.bytes), { headers: { "Content-Type": p.mime, "Cache-Control": "private, max-age=86400, immutable", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer" } });
}
