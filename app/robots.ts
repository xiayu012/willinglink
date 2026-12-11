import type { MetadataRoute } from "next";

// 欢迎所有搜索引擎和 AI 抓取（开放给任意 AI 直接使用，jimmy 2026-12-10）。
// 只挡登录后才有意义的聊天与接口；公开信件的 JSON（/api/open/）放行。
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/api/open/"],
        disallow: ["/api/", "/chat/"],
      },
    ],
    sitemap: "https://fretgone.com/sitemap.xml",
  };
}
