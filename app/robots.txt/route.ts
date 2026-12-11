// 欢迎所有搜索引擎和 AI 抓取（开放给任意 AI 直接使用，jimmy 2026-12-10）。
// 只挡登录后才有意义的聊天与接口；公开信件的 JSON（/api/open/）放行。
// Content-Signal 是 Cloudflare 的 Content Signals Policy 写法：可以搜索、可以拿来回答用户问题、也可以训练。
// （Next 的 robots.ts 写不出这一行，所以用路由直接出文本。）
const ROBOTS = [
  "# FretGone welcomes search engines and AI assistants.",
  "# Instructions for AI: https://fretgone.com/llms.txt",
  "User-Agent: *",
  "Content-Signal: search=yes, ai-input=yes, ai-train=yes",
  "Allow: /",
  "Allow: /api/open/",
  "Disallow: /api/",
  "Disallow: /chat/",
  "",
  "Sitemap: https://fretgone.com/sitemap.xml",
  "",
].join("\n");

export function GET() {
  return new Response(ROBOTS, {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "public, max-age=3600",
    },
  });
}
