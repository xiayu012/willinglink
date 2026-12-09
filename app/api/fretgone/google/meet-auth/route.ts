import { callbackUrl, makeState, MEET_SCOPE } from "@/lib/fretgone/google-token";

export const runtime = "nodejs";

// 打开就跳到谷歌授权页（contact@ 账号）。授权后回调把令牌存进数据库，不用再手动贴环境变量。
export function GET() {
  const q = new URLSearchParams({
    client_id: process.env.GOOGLE_GMAIL_CLIENT_ID?.trim() || "",
    redirect_uri: callbackUrl(),
    response_type: "code",
    scope: MEET_SCOPE,
    access_type: "offline",
    prompt: "consent",
    login_hint: "contact@fretgone.com",
    state: makeState(),
  });
  return Response.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${q}`, 302);
}
