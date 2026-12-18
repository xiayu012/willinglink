import type { Metadata } from "next";
import { CartSteps } from "@/app/cart-steps";
import Link from "next/link";
import { inspectionConfig } from "@/lib/fretgone/inspection/config";
import { ClaimIntake } from "./claim-intake";
import styles from "./settlement.module.css";

export const metadata: Metadata = {
  title: "Settle a damage claim | FretGone",
  description:
    "Get help reaching an agreement with your HOA on property damage and repair costs.",
};

export default function SettlementPage() {
  const { available, unavailableReason } = inspectionConfig("settlement");
  return (
    <main className={styles.page}>
      <CartSteps />
      <header className={styles.header}>
        <Link className={styles.brand} href="/">
          FretGone.
        </Link>
        <Link href="/">Back to services</Link>
      </header>
      <h1>Settle a damage claim</h1>
      <p className={styles.lead}>
        Tell us what happened. We’ll use what you share to help you and your HOA
        work out repair costs by email.
      </p>
      <ClaimIntake
        cameraAvailable={available}
        cameraUnavailableReason={unavailableReason}
      />
    </main>
  );
}
