import type { NextConfig } from "next";
import withSerwist from "@serwist/next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@anthropic-ai/claude-agent-sdk"],
  typescript: {
    ignoreBuildErrors: true,
  },
  turbopack: {},
  // 大脑准则以 .md 形式存放并在运行时 fs 读取，需显式打进产物，
  // 否则 Vercel 上会因为文件缺失而报「读不到 doctrine 文件」。
  // doctrine 下有子目录（always/ domain/ 等），用 **/*.md 覆盖嵌套文件。
  outputFileTracingIncludes: {
    "/**": ["./lib/ai/brains/**/doctrine/**/*.md", "./data/stream/*.gz"],
    // 引擎自带一个两百多兆的运行程序，只有聊天接口带它（要开 VERCEL_SUPPORT_LARGE_FUNCTIONS）。
    // 唯一的 AI 在源文件里直接翻资料（lib/fretgone/brain/project.ts），所以把这些源文件带进它的产物。
    // 短信也走同一个引擎。
    "/api/twilio/messages": ["./node_modules/.pnpm/@anthropic-ai+claude-agent-sdk-linux-x64@*/**"],
    "/api/open/brain": ["./node_modules/.pnpm/@anthropic-ai+claude-agent-sdk-linux-x64@*/**", "./lib/fretgone/**/*", "./workers/gmail/**/*", "./docs/**/*.md", "./app/**/*.{ts,tsx}", "./.claude/*.md", "./CLAUDE.md"],
  },
  // 旧页面要的脚本已经不在了：给它一段让自己重开的脚本（public/stale.js）。只在真文件找不到时走到这里。
  async rewrites() {
    return {
      beforeFiles: [],
      afterFiles: [],
      fallback: [{ source: "/_next/static/:path*.js", destination: "/stale.js" }],
    };
  },
  async headers() {
    return [
      {
        // 首页不让浏览器留底：手机回收标签页后重开，拿到的是现在的页面。
        source: "/",
        headers: [{ key: "Cache-Control", value: "no-store" }],
      },
      {
        // Camera flow and saved reports are private, unguessable links.
        source: "/inspection/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
          { key: "Cache-Control", value: "no-store" },
          { key: "Referrer-Policy", value: "no-referrer" },
        ],
      },
      {
        source: "/api/fretgone/inspection/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Cache-Control", value: "no-store" },
        ],
      },
      {
        source: "/settlement/:caseId",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
          { key: "Cache-Control", value: "no-store" },
          { key: "Referrer-Policy", value: "no-referrer" },
        ],
      },
    ];
  },
  images: {
    remotePatterns: [
      {
        hostname: "avatar.vercel.sh",
      },
      {
        protocol: "https",
        //https://nextjs.org/docs/messages/next-image-unconfigured-host
        hostname: "*.public.blob.vercel-storage.com",
      },
    ],
  },
};

export default withSerwist({
  swSrc: "sw.ts",
  swDest: "public/sw.js",
  disable: process.env.NODE_ENV === "development",
})(nextConfig);
