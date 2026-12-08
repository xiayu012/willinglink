import type { Metadata, Viewport } from "next";
import { getStreamItems } from "@/lib/stream/items";
import { StreamFeed } from "./stream-feed";

// willinglink.com 首页：竖屏 AI 图片信息流。
// 用户访问 willinglink.com/ 时由 proxy.ts 按域名改写到这里；fretgone.com 首页不受影响。

export const metadata: Metadata = {
  metadataBase: new URL("https://willinglink.com"),
  title: "WillingLink",
  description:
    "An endless stream of AI-generated images that learns what you like.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "WillingLink",
    description:
      "An endless stream of AI-generated images that learns what you like.",
    url: "https://willinglink.com/",
    siteName: "WillingLink",
  },
};

export const viewport: Viewport = {
  themeColor: "#000000",
  maximumScale: 1,
  viewportFit: "cover",
};

export default function StreamPage() {
  return <StreamFeed items={getStreamItems()} />;
}
