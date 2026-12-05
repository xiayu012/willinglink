import type { Metadata } from "next";
import Link from "next/link";

import { inspectionConfig } from "@/lib/fretgone/inspection/config";
import { InspectionCamera } from "./inspection-camera";
import styles from "./inspection.module.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Visual inspection — FretGone",
  description:
    "Photograph a painted surface for a standards-based visual reference. Not an engineering inspection.",
  robots: { index: false, follow: false, nocache: true },
};

export default function InspectionPage() {
  const config = inspectionConfig();

  return (
    <main className={styles.page}>
      <header className={styles.topbar}>
        <Link className={styles.brand} href="/" aria-label="FretGone home">
          FretGone<span>.</span>
        </Link>
        <Link className={styles.topLink} href="/">
          Back to services
        </Link>
      </header>

      <section className={styles.intro}>
        <p className={styles.kicker}>HOA visual inspection</p>
        <h1>Show us the painted surface.</h1>
        <p className={styles.lead}>
          Take a photo in your browser. We note visible conditions using
          concise PCA-derived references and show what a photo cannot establish.
        </p>
      </section>

      <p className={styles.dataNotice}>
        Camera previews and the photo you choose are sent to Google Gemini.
        Google&apos;s free tier may use submitted content to improve its services.
      </p>

      <InspectionCamera
        available={config.available}
        unavailableReason={config.unavailableReason}
      />

      <p className={styles.finePrint}>
        Visual reference only. Not an engineering inspection, workmanship
        ruling, or legal determination. FretGone is not endorsed by PCA.
      </p>
    </main>
  );
}
