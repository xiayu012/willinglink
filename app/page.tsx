import type { Metadata } from "next";
import Image from "next/image";
import { Outfit } from "next/font/google";
import styles from "./home.module.css";
import { BrainChat } from "./brain-chat";
import { FeaturePanels } from "./feature-panels";

// 首页的名字用的字（jimmy 2026-12-31：原来的又大又丑，要像谷歌首页那样好看）。
const wordmark = Outfit({ subsets: ["latin"], weight: ["500"] });

export const metadata: Metadata = {
  title: "FretGone — AI Search Engine for Everything HOA",
  description:
    "AI Search Engine for Everything HOA. Ask anything about your HOA: our AI assistant looks up the law, answers, and writes the letter for you.",
  openGraph: {
    siteName: "FretGone",
    title: "FretGone — AI Search Engine for Everything HOA",
    description:
      "AI Search Engine for Everything HOA. Ask anything about your HOA: our AI assistant looks up the law, answers, and writes the letter for you.",
    images: [
      {
        url: "/images/community-open-gate.webp",
        width: 1536,
        height: 1024,
        alt: "A homeowner opening a garden gate into her neighborhood.",
      },
    ],
  },
};


export default function Home() {
  return (
    <div className={`${styles.site} ${styles.searchHome}`}>
      {/* 搜索结果左边显示的站名（jimmy 2026-12-31：搜名字要看到 FretGone 和这句说明）。 */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@type": "WebSite", name: "FretGone", alternateName: "fretgone.com", url: "https://fretgone.com/", description: "AI Search Engine for Everything HOA" }) }}
      />
      <a className={styles.skip} href="#main">
        Skip to content
      </a>
      {/* jimmy 2026-12-30：“作为搜索引擎越简洁越好。”只留名字、一句话、正中间一个发消息那样的厚框；价钱卡、三个按钮、照片都撤了。
          功能页浮层在 feature-panels.tsx，点开链接时才画。 */}
      <main id="main" className={styles.searchMain}>
        <section id="resolution" className={styles.searchHero} aria-labelledby="hero-title">
          <Image className={styles.searchDove} src="/images/dove-globe-white.png" alt="A dove standing on a globe" width={309} height={420} priority />
          <h1 id="hero-title" className={styles.searchName}>
            <a className={`${styles.brand} ${wordmark.className}`} href="/">
              FretGone
            </a>
          </h1>
          <p className={`${styles.searchLine} ${wordmark.className}`}>AI Search Engine for Everything HOA</p>
          <BrainChat />
        </section>
      </main>
      <FeaturePanels />
      <footer className={styles.footer}>
        <nav aria-label="Footer navigation">
          <a href="mailto:contact@fretgone.com">Contact</a>
          <a href="/privacy">Privacy</a>
          <a href="/terms">Terms</a>
        </nav>
      </footer>
    </div>
  );
}
