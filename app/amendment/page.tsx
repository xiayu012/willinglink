import type { Metadata } from "next";
import { CartSteps } from "@/app/cart-steps";
import Link from "next/link";
import styles from "../settlement/settlement.module.css";
import { AmendmentForm } from "./amendment-form";

export const metadata: Metadata = {
  title: "Amend your community's rules | FretGone",
  description: "Ask your HOA Board to put an amendment to an owner vote, with the steps your state requires.",
};

export default function AmendmentPage() {
  return (
    <main className={styles.page}>
      <CartSteps />
      <header className={styles.header}>
        <Link className={styles.brand} href="/">FretGone.</Link>
        <Link href="/">Back to services</Link>
      </header>
      <h1>Amend your community’s rules</h1>
      <p className={styles.lead}>
        Write the change you want. We email your Board, ask it to put the
        amendment to an owner vote, and explain the formal steps your state
        requires. Owners who agree can sign a printable petition.
      </p>
      <AmendmentForm />
    </main>
  );
}
