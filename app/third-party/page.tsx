import type { Metadata } from "next";
import styles from "../violation/[key]/violation.module.css";
import { ThirdPartyForm } from "./form";

export const metadata: Metadata = { title: "Write to someone else it involves — FretGone", robots: { index: false, follow: false } };

export default function ThirdPartyPage() {
  return (
    <main className={styles.page}>
      <h1>Write to someone else it involves</h1>
      <p>Your landlord, your lender, the closing company or your insurance agent. You send it from your own email.</p>
      <ThirdPartyForm />
    </main>
  );
}
