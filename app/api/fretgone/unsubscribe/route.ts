import { unsubscribe } from "@/lib/fretgone/contacts/store";

export const runtime = "nodejs";

// GET 只显示确认按钮（邮件扫描器会自动打开链接）；POST 才真正退订。
export async function GET(request: Request) {
  const t = new URL(request.url).searchParams.get("t") || "";
  const safe = /^[A-Za-z0-9_-]{16,40}$/.test(t) ? t : "";
  return new Response(
    `<!doctype html><meta name="viewport" content="width=device-width"><title>Unsubscribe | FretGone</title><body style="font-family:sans-serif;max-width:560px;margin:48px auto;padding:0 16px"><h1>Stop FretGone emails</h1><form method="post"><input type="hidden" name="t" value="${safe}"><button type="submit">Unsubscribe</button></form></body>`,
    { headers: { "content-type": "text/html; charset=utf-8", "X-Robots-Tag": "noindex" } },
  );
}

export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const t = String(form?.get("t") || "");
  const ok = /^[A-Za-z0-9_-]{16,40}$/.test(t) ? await unsubscribe(t).catch(() => false) : false;
  return new Response(
    `<!doctype html><meta name="viewport" content="width=device-width"><title>Unsubscribe | FretGone</title><body style="font-family:sans-serif;max-width:560px;margin:48px auto;padding:0 16px"><p>${ok ? "You will not receive these emails again." : "This link is not valid."}</p></body>`,
    { status: ok ? 200 : 404, headers: { "content-type": "text/html; charset=utf-8" } },
  );
}
