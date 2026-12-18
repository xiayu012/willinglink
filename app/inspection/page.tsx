import type { Metadata } from "next";
import { CartSteps } from "@/app/cart-steps";
import Link from "next/link";

import { inspectionConfig } from "@/lib/fretgone/inspection/config";
import { InspectionCamera } from "./inspection-camera";
import styles from "./inspection.module.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "HOA visual reference — FretGone",
  description:
    "Use a photo and objective references to review an HOA-related question.",
  robots: { index: false, follow: false, nocache: true },
};

export default function InspectionPage() {
  const config = inspectionConfig();

  return (
    <main className={styles.page}>
      <CartSteps />
      <header className={styles.topbar}>
        <Link className={styles.brand} href="/" aria-label="FretGone home">
          FretGone<span>.</span>
        </Link>
        <Link className={styles.topLink} href="/">
          Back to services
        </Link>
      </header>

      <section className={styles.intro}>
        <p className={styles.kicker}>HOA visual reference</p>
        <h1>Show us what needs a closer look.</h1>
        <p className={styles.lead}>
          Point the camera at the item. If a rule or question matters, add it
          below. We&apos;ll compare the photo with relevant objective references
          and show what the available evidence can—and cannot—support.
        </p>
      </section>

      <p className={styles.dataNotice}>
        Camera previews and the photo you choose are sent to Google Gemini.
        Google&apos;s free tier may use submitted content to improve its
        services.
      </p>

      <InspectionCamera
        available={config.available}
        unavailableReason={config.unavailableReason}
      />

      <p className={styles.finePrint}>
        Evidence reference only. Not an engineering inspection or legal
        determination. A source definition may not control your HOA&apos;s rule.
      </p>
    </main>
  );
}
