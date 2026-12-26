import { noteBoardTalk, saveBoardForm, saveSharedBoardForm } from "@/lib/fretgone/emergency/board";
import { readVid } from "@/lib/fretgone/visit";

export const dynamic = "force-dynamic";

// 董事链接表单提交。只有 POST 会记录（邮件扫描器打开链接不会替董事点同意）。
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return new Response("bad request", { status: 400 });
  if (body.ref) {
    const result = await saveSharedBoardForm(body);
    return result === "sent" ? Response.json({ ok: true }) : Response.json({ error: result }, { status: 400 });
  }
  const ok = await saveBoardForm(body);
  // 私人链接（不是业主手上那条公共链接）提交的：记下董事的对话，修理公司回话时接回来。
  if (ok) await noteBoardTalk(body.token, readVid(request.headers));
  return ok ? Response.json({ ok: true }) : new Response("not accepted", { status: 400 });
}
