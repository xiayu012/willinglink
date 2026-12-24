import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { after } from "next/server";
import { preload } from "react-dom";
import { LATENT_FACTORY } from "@/lib/stream/latent/genome";
import { screenImports } from "@/lib/stream/produce/screened";
import { hostedUrl } from "@/lib/stream/recipe/image-host";
import { importCards } from "@/lib/stream/recipe/imports";
import { openingCards } from "@/lib/stream/recipe/store";
import { AGE_COOKIE } from "./age";
import { AgeGate } from "./age-gate";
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
  const cards = await openingCards(LATENT_FACTORY, 4).catch(() => []);
  const imported = await importCards("", 4).catch(() => []);
  const initial = [
    ...imported,
    ...cards.map((c) => ({
      id: c.artifactId,
      factory: LATENT_FACTORY,
      genome: c.genome,
      src: hostedUrl(c.artifactId) ?? `/api/stream/img/${c.artifactId}`,
    })),
  ].slice(0, 4);
  after(() =>
    screenImports().catch((error) => console.error("[stream/screened]", error))
  );
  if (initial[0]) {
    preload(initial[0].src, { as: "image", fetchPriority: "high" });
  }
  const adult = (await cookies()).get(AGE_COOKIE)?.value === "1";
  return (
    <>
      {adult ? null : <AgeGate />}
      <StreamFeed
        dmcaEmail={process.env.STREAM_DMCA_EMAIL?.trim() || null}
        initial={initial}
      />
    </>
  );
}
