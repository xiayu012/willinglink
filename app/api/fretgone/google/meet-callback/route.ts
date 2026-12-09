import { callbackUrl, checkState, saveToken } from "@/lib/fretgone/google-token";

export const runtime = "nodejs";

const page = (msg: string, status = 200) =>
  new Response(`<!doctype html><meta charset="utf-8"><title>FretGone</title><p style="font:18px system-ui;margin:40px">${msg}</p>`, { status, headers: { "content-type": "text/html; charset=utf-8" } });

export async function GET(request: Request) {
  const url = new URL(request.url);
  if (!checkState(url.searchParams.get("state"))) return page("This link expired. Please start again.", 400);
  const code = url.searchParams.get("code");
  if (!code) return page("Google did not grant access.", 400);
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_GMAIL_CLIENT_ID?.trim() || "",
      client_secret: process.env.GOOGLE_GMAIL_CLIENT_SECRET?.trim() || "",
      redirect_uri: callbackUrl(),
      grant_type: "authorization_code",
    }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || typeof body.refresh_token !== "string") return page(`Could not save access (${res.status}).`, 502);
  try {
    await saveToken("meet", body.refresh_token);
  } catch {
    return page("Could not save access. Please try again.", 503);
  }
  return page("Done. Google Meet links will be created automatically.");
}
