import {
  type NextFetchEvent,
  type NextRequest,
  NextResponse,
} from "next/server";
import { getToken } from "next-auth/jwt";
import { guestRegex, isDevelopmentEnvironment } from "./lib/constants";
import { saveVisit, shouldLogVisit } from "./lib/fretgone/visit";

const STREAM_HOSTS = new Set(["willinglink.com", "www.willinglink.com"]);
const FRETGONE_HOSTS = new Set(["fretgone.com", "www.fretgone.com"]);

export async function proxy(request: NextRequest, event?: NextFetchEvent) {
  const { pathname } = request.nextUrl;

  // willinglink.com 首页是竖屏 AI 图片信息流（app/stream）；fretgone.com 首页仍是 HOA 服务。
  // 两个域名指向同一个 Vercel 项目，只改写首页，其它路径（接口、短信回调等）照旧。
  const host = (request.headers.get("host") ?? "").toLowerCase().split(":")[0];
  // fretgone.com 的每次访问记一行（lib/fretgone/visit.ts），不挡响应。
  if (FRETGONE_HOSTS.has(host) && shouldLogVisit(pathname, request.headers)) {
    event?.waitUntil(saveVisit(request.headers, request.url, request.method));
  }

  if (STREAM_HOSTS.has(host) && pathname === "/") {
    return NextResponse.rewrite(new URL("/stream", request.url));
  }
  // 信息流只属于 willinglink.com：在 fretgone.com 上打开 /stream 就送回 willinglink.com。
  // 本地开发和 Vercel 预览域名照常能直接访问 /stream。
  if (FRETGONE_HOSTS.has(host) && pathname === "/stream") {
    return NextResponse.redirect("https://willinglink.com/", 308);
  }

  // 开放给任意 AI 直接使用（app/open）：公开信件页、Markdown 版、JSON、llms.txt / robots / sitemap，
  // 谁都能打开，不建访客账号。/open/{flow}.md、/open/{flow}/{state}.md 改写到 Markdown 接口。
  const openMd = pathname.match(/^\/open\/([a-z-]+)(?:\/([a-z-]+))?\.md$/);
  if (openMd) {
    const url = request.nextUrl.clone();
    url.pathname = `/api/open/md/${openMd[1]}${openMd[2] ? `/${openMd[2]}` : ""}`;
    return NextResponse.rewrite(url);
  }
  if (
    pathname === "/open" ||
    pathname.startsWith("/open/") ||
    pathname.startsWith("/api/open/") ||
    pathname === "/api/a2a" ||
    pathname === "/api/mcp" ||
    pathname.startsWith("/.well-known/agent") ||
    [
      "/llms.txt",
      "/llms-full.txt",
      "/openapi.json",
      "/robots.txt",
      "/sitemap.xml",
    ].includes(pathname)
  ) {
    return NextResponse.next();
  }

  /*
   * Playwright starts the dev server and requires a 200 status to
   * begin the tests, so this ensures that the tests can start.
   */
  // 我们自己看访客的页面（app/people/[token]），凭链接里的口令。
  if (pathname.startsWith("/people/")) {
    return NextResponse.next();
  }

  // 被举报的图的审核页（app/stream-review/[token]），凭链接里的口令。
  if (
    pathname.startsWith("/stream-review/") ||
    // 老板自己看的作品相册（app/stream-album/[token]），同一个口令。
    pathname.startsWith("/stream-album/") ||
    // 老板的批量出图网页（app/stream-import/[token]），口令在库里（stream.setting import_token）。
    pathname.startsWith("/stream-import/")
  ) {
    return NextResponse.next();
  }

  // 转手给本人（app/for/[token]）：靠链接里的随机编号认，不建访客账号。
  if (pathname.startsWith("/for/")) {
    return NextResponse.next();
  }

  // 谷歌站长后台的验证文件（public/），不建访客账号；删了会失去验证。
  if (/^\/google[0-9a-f]+\.html$/.test(pathname)) {
    return NextResponse.next();
  }

  // 别人分享的回答（app/s/[token]）：谁拿到链接都能看，不建访客账号。
  if (pathname.startsWith("/s/")) {
    return NextResponse.next();
  }

  // 董事点邮件里的链接填表（app/board/[token]），凭 token 认人，不建访客账号。
  if (pathname.startsWith("/board/")) {
    return NextResponse.next();
  }

  // 法院官方空白表格和填表用的 pdf.js（app/court-forms.tsx）：公开静态文件，不建访客账号。
  if (pathname.startsWith("/forms/") || pathname.startsWith("/vendor/pdfjs/")) {
    return NextResponse.next();
  }

  if (pathname.startsWith("/ping")) {
    return new Response("pong", { status: 200 });
  }

  if (pathname.startsWith("/api/auth")) {
    return NextResponse.next();
  }

  // 公开只读的协调历史页（`app/coordination-history`）。给合作方看的演示窗口，
  // 靠 URL 分享，不挂首页入口，所以没有会话 cookie 也该放行——否则会被
  // 重定向到 /api/auth/guest，对方拿到的是一个访客账号的页面。
  if (pathname.startsWith("/coordination-history")) {
    return NextResponse.next();
  }

  // 那一页顶上的导入按钮打进来的接口。**它不 under /coordination-history**，
  // 上面那条 startsWith 盖不到，漏了的表现是上传转圈然后跳去 /api/auth/guest。
  if (pathname.startsWith("/api/coordination-history/")) {
    return NextResponse.next();
  }

  // 小红书**房源采集与帖子评论草稿**（不是实时消息渠道，私信/出站通道已下线）
  // 走自己的 token 鉴权，别被 guest-auth 重定向掉。
  if (pathname.startsWith("/api/xhs/")) {
    return NextResponse.next();
  }

  // GPT Actions use Bearer API key auth, not session cookies.
  if (pathname.startsWith("/api/gpt/")) {
    return NextResponse.next();
  }

  // Vercel Cron requests use a CRON_SECRET Bearer token, not session cookies.
  if (pathname.startsWith("/api/cron/")) {
    return NextResponse.next();
  }

  if (
    pathname === "/settlement" ||
    pathname === "/api/fretgone/settlement" ||
    /^\/(?:api\/fretgone\/)?settlement\/[A-Za-z0-9_-]+$/.test(pathname)
  ) {
    return NextResponse.next();
  }

  // 取回银行权限：公开表格与董事确认，靠链接口令，不用会话 cookie。
  if (
    pathname.startsWith("/api/fretgone/bank-access") ||
    pathname.startsWith("/api/fretgone/board-meeting") ||
    pathname.startsWith("/api/fretgone/emergency/") ||
    // 催办电话的 Twilio 回调，路由自己验签（2026-12-26 发现漏了：被转去访客登录，电话接通后没有声音）。
    pathname.startsWith("/api/fretgone/followup/") ||
    pathname === "/api/fretgone/call-consent" ||
    pathname === "/api/fretgone/unsubscribe" ||
    pathname === "/api/fretgone/event" ||
    pathname === "/api/fretgone/visit" ||
    // 自动开发流水线的回调：靠 x-pipeline-secret 认人，没有会话 cookie（2026-12-12 首次真跑：被重定向到访客登录）。
    pathname === "/api/fretgone/feature-request" ||
    // 章程样本入库，同样靠 x-pipeline-secret 认人。
    pathname === "/api/fretgone/sample-index"
  ) {
    return NextResponse.next();
  }

  // 违规案：每个人靠自己的链接（编号加签名）进来，不登录（2026-12-23）。
  // 董事书面同意（board-consent）同样靠链接；/board-consent 本身是发起页，公开。
  if (pathname === "/board-consent" || pathname.startsWith("/board-consent/") || pathname.startsWith("/api/fretgone/board-consent/") || pathname.startsWith("/violation/") || pathname.startsWith("/api/fretgone/violation/")) {
    return NextResponse.next();
  }

  // 征求业主意见：发起页公开，董事和业主各靠自己的链接进来，不登录（2026-12-23）。
  if (pathname === "/owner-survey" || pathname === "/set-dues" || pathname.startsWith("/owner-survey/") || pathname.startsWith("/api/fretgone/owner-survey/")) {
    return NextResponse.next();
  }

  // 各方各认各的事：发起页公开，每一方靠自己的链接进来，不登录（2026-12-23）。
  if (pathname === "/who-handles" || pathname.startsWith("/who-handles/") || pathname.startsWith("/api/fretgone/who-handles/")) {
    return NextResponse.next();
  }

  // 特别摊派：董事和业主各靠自己的链接（编号加签名）进来，不登录（2026-12-23）。
  if (pathname.startsWith("/assessment/") || pathname.startsWith("/api/fretgone/assessment/")) {
    return NextResponse.next();
  }

  // 照片记录和写给第三方：公开页面，不登录（2026-12-24）。
  if (pathname === "/photo-log" || pathname === "/third-party") {
    return NextResponse.next();
  }

  // Public camera-first visual inspection and its unauthenticated API endpoints.
  // These limit themselves server-side; they do not use a session cookie.
  if (
    pathname === "/inspection" ||
    pathname.startsWith("/inspection/report/") ||
    pathname === "/api/fretgone/inspection/live-token" ||
    pathname === "/api/fretgone/inspection/tools/execute" ||
    pathname === "/api/fretgone/inspection/assess"
  ) {
    return NextResponse.next();
  }

  // 渠道 adapter（Twilio / 未来其它）走各平台自己的验签，不是会话
  // cookie，别被 guest-auth 重定向掉。路由自身默认关闭
  // （CHANNEL_ADAPTERS_ENABLED），验签在各 adapter 里补。
  if (
    pathname.startsWith("/api/twilio/") ||
    // 房东入库：本地脚本用 CRON_SECRET Bearer 打进来，同样不是会话 cookie。
    // 漏了这条的表现是 307 跳到 /api/auth/guest 再 405，路由压根没跑到。
    pathname.startsWith("/api/coliving/")
  ) {
    return NextResponse.next();
  }

  // willinglink.com 信息流：浏览器自带随机编号交判断、领下一批，不用账号；实验面板公开只读。
  if (pathname.startsWith("/api/stream/")) {
    return NextResponse.next();
  }

  // 公开的图片和图标（首页的鸽子、分享预览图、手机图标）：没访客账号也要拿得到，图片优化器取图时不带 cookie。
  if (pathname.startsWith("/images/") || pathname.startsWith("/icons/") || pathname === "/manifest.webmanifest") {
    return NextResponse.next();
  }

  // 静态服务首页与现有公开介绍/法律页无需建立访客账号。
  if (
    ["/", "/stream", "/verify", "/picture-terms", "/about", "/privacy", "/terms"].includes(
      pathname
    ) ||
    // 联名请愿的邻居签名页，和选举的委托票、报名书下载：靠链接里的随机编号，不用账号。
    /^\/petition\/[a-z0-9]{6,12}(\/(proxy|candidate|revoke))?$/.test(pathname) ||
    // 紧急维修：业主报修页（方案编号）、供应商 / 董事同意 AI 来电页（随机口令）。
    /^\/emergency\/[a-z0-9]{6,12}$/.test(pathname) ||
    /^\/call-consent\/[a-z0-9]{24}$/.test(pathname)
  ) {
    return NextResponse.next();
  }

  const token = await getToken({
    req: request,
    secret: process.env.AUTH_SECRET,
    secureCookie: !isDevelopmentEnvironment,
  });

  if (!token) {
    const redirectUrl = encodeURIComponent(request.url);

    return NextResponse.redirect(
      new URL(`/api/auth/guest?redirectUrl=${redirectUrl}`, request.url)
    );
  }

  const isGuest = guestRegex.test(token?.email ?? "");

  if (token && !isGuest && ["/login", "/register"].includes(pathname)) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/",
    "/chat/:id",
    "/api/:path*",
    "/login",
    "/register",

    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico, sitemap.xml, robots.txt (metadata files)
     */
    "/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)",
  ],
};
