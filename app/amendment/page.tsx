import type { Metadata } from "next";
import Link from "next/link";
import styles from "../settlement/settlement.module.css";
import { AmendmentForm } from "./amendment-form";

export const metadata: Metadata = {
  title: "Amend your community's rules | FretGone",
  description: "Invite your neighbors to amend your HOA's governing documents together.",
};

export default function AmendmentPage() {
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link className={styles.brand} href="/">FretGone.</Link>
        <Link href="/">Back to services</Link>
      </header>
      <h1>Amend your community’s rules</h1>
      <p className={styles.lead}>
        Write the change you want. We email your Board and ask it to forward an
        invitation to every owner. Neighbors answer with one click, and you see
        how close you are to the numbers that matter.
      </p>
      <AmendmentForm />
    </main>
  );
}
