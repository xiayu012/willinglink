import { after } from "next/server";
import { INSPECTION_LIMITS } from "@/lib/fretgone/inspection/limits";
import { readBoundedJson } from "@/lib/fretgone/inspection/request";
import { Refused } from "@/lib/fretgone/violation/actions";
import { afterPhoto, openPhoto, savePhoto } from "@/lib/fretgone/violation/photos";

export const runtime = "nodejs";
// 照片记录传完照片后在后台叫 AI 在原对话里走一步（lib/fretgone/violation/photo-step.ts），那一步可能要几分钟。
export const maxDuration = 300;

export async function POST(request: Request) {
  try {
    const body = (await readBoundedJson(request, INSPECTION_LIMITS.maxRequestBodyBytes)).value as { key?: unknown; image?: unknown; mime?: unknown; note?: unknown } | undefined;
    const saved = await savePhoto(String(body?.key || ""), String(body?.image || ""), String(body?.mime || ""), typeof body?.note === "string" ? body.note.trim().slice(0, 500) : "");
    after(() => afterPhoto(saved).catch((e) => console.error("Violation photo follow-up failed:", e instanceof Error ? e.message : "error")));
    return Response.json({ ok: true, id: saved.id }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof Refused) return Response.json({ error: error.message }, { status: 400 });
    console.error("Violation photo failed:", error instanceof Error ? error.message : "error");
    return Response.json({ error: "The photo could not be sent. Please try again." }, { status: 503 });
  }
}

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const p = await openPhoto(q.get("key") || "", q.get("id") || "").catch(() => null);
  if (!p) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(p.bytes), { headers: { "Content-Type": p.mime, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer" } });
}
