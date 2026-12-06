import type { NextConfig } from "next";
import withSerwist from "@serwist/next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["pdfkit"],
  typescript: {
    ignoreBuildErrors: true,
  },
  turbopack: {},
  // 大脑准则以 .md 形式存放并在运行时 fs 读取，需显式打进产物，
  // 否则 Vercel 上会因为文件缺失而报「读不到 doctrine 文件」。
  // doctrine 下有子目录（always/ domain/ 等），用 **/*.md 覆盖嵌套文件。
  outputFileTracingIncludes: {
    "/**": ["./lib/ai/brains/**/doctrine/**/*.md"],
    "/api/fretgone/settlement/*": [
      "./node_modules/pdfkit/js/standard-fonts/*.cjs",
      "./node_modules/.pnpm/pdfkit@*/node_modules/pdfkit/js/standard-fonts/*.cjs",
    ],
  },
  async headers() {
    return [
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
