import { recordConsent } from "@/lib/fretgone/emergency/store";

// 同意页的表单：grant 必须勾选了同意框；stop 随时可以。记下 IP 和浏览器作为证据。
export async function POST(request: Request) {
  const form = await request.formData();
  const token = String(form.get("token") || "");
  const action = form.get("action") === "stop" ? "stop" : "grant";
  if (!/^[a-z0-9]{24}$/.test(token)) return new Response("Not found", { status: 404 });
  if (action === "grant" && form.get("agree") !== "yes") return Response.redirect(new URL(`/call-consent/${token}?error=check`, request.url), 303);
  const ip = (request.headers.get("x-forwarded-for") || "").split(",")[0].trim() || request.headers.get("x-real-ip") || "";
  await recordConsent(token, action, ip, request.headers.get("user-agent") || "");
  return Response.redirect(new URL(`/call-consent/${token}?done=${action}`, request.url), 303);
}
