import type { Metadata, Viewport } from "next";
import { preload } from "react-dom";
import { COMFY_FACTORY } from "@/lib/stream/comfy/genome";
import { LATENT_FACTORY } from "@/lib/stream/latent/genome";
import { hostedUrl } from "@/lib/stream/recipe/image-host";
import { openingCards } from "@/lib/stream/recipe/store";
import { StreamFeed } from "./stream-feed";

// willinglink.com 首页：竖屏 AI 图片信息流。
// 用户访问 willinglink.com/ 时由 proxy.ts 按域名改写到这里；fretgone.com 首页不受影响。

export const metadata: Metadata = {
  metadataBase: new URL("https://willinglink.com"),
  title: "WillingLink",
  description: "An endless stream of images that grows from what you keep.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "WillingLink",
    description: "An endless stream of images that grows from what you keep.",
    url: "https://willinglink.com/",
    siteName: "WillingLink",
  },
};

export const viewport: Viewport = {
  themeColor: "#000000",
  maximumScale: 1,
  viewportFit: "cover",
};

// 每次打开都现拿头几张（不缓存），图跟着 HTML 一起开始下载。
export const dynamic = "force-dynamic";

export default async function StreamPage() {
  // 小模型的旧图和工作流画的图都可以当开头几张（2026-12-24 以前只拿小模型的，工作流的图开头刷不到）。
  // 提示词不发给手机（genome 为空）：手机用不上，也免得别人从网页里扒走提示词。
  const [latent, comfy] = await Promise.all([
    openingCards(LATENT_FACTORY, 4).catch(() => []),
    openingCards(COMFY_FACTORY, 4).catch(() => []),
  ]);
  const cards = [
    ...comfy.map((c) => ({ ...c, factory: COMFY_FACTORY })),
    ...latent.map((c) => ({ ...c, factory: LATENT_FACTORY })),
  ]
    .sort(() => Math.random() - 0.5)
    .slice(0, 4);
  const initial = cards.map((c) => ({
    id: c.artifactId,
    factory: c.factory,
    genome: null,
    src: hostedUrl(c.artifactId) ?? `/api/stream/img/${c.artifactId}`,
  }));
  if (initial[0]) {
    preload(initial[0].src, { as: "image", fetchPriority: "high" });
  }
  return (
    <StreamFeed
      dmcaEmail={process.env.STREAM_DMCA_EMAIL?.trim() || null}
      initial={initial}
    />
  );
}
