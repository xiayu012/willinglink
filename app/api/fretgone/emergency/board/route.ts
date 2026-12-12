import { saveBoardForm, saveSharedBoardForm } from "@/lib/fretgone/emergency/board";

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
  return ok ? Response.json({ ok: true }) : new Response("not accepted", { status: 400 });
}
