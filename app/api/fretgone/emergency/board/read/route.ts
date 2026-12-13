import { allowBoardRead, allowSharedRead } from "@/lib/fretgone/emergency/board";
import { parseOwnerLines } from "@/workers/gmail/emergency-intake.mjs";
import { extractOwners, extractVendors } from "@/lib/fretgone/emergency/extract-vendors";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// 董事表单里"读我的名单"：凭链接 token，限次；只读不存。
export async function POST(request: Request) {
  if (Number(request.headers.get("content-length") ?? 0) > 4_300_000) return Response.json({ error: "too_big" }, { status: 413 });
  const form = await request.formData().catch(() => null);
  if (!form) return Response.json({ error: "bad_request" }, { status: 400 });
  const ref = String(form.get("ref") ?? "");
  if (!(ref ? await allowSharedRead(ref) : await allowBoardRead(String(form.get("token") ?? "")))) return Response.json({ error: "not_allowed" }, { status: 403 });
  const file = form.get("file");
  const upload = file instanceof File && file.size ? { name: file.name, bytes: Buffer.from(await file.arrayBuffer()) } : undefined;
  try {
    if (form.get("kind") === "owners") {
      const text = await extractOwners({ text: String(form.get("text") ?? ""), file: upload });
      if (text === "unsupported") return Response.json({ error: "unsupported" }, { status: 415 });
      const lines = text.split(/\r?\n/).filter((l) => parseOwnerLines(l).length);
      return Response.json({ text: lines.join("\n"), count: lines.length });
    }
    const companies = await extractVendors({ text: String(form.get("text") ?? ""), file: upload });
    if (companies === "unsupported") return Response.json({ error: "unsupported" }, { status: 415 });
    return Response.json({ companies });
  } catch (e) {
    console.error("[board-read] failed", (e as Error).message.slice(0, 200));
    return Response.json({ error: "failed" }, { status: 502 });
  }
}
