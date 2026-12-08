import type { Metadata } from "next";
import Link from "next/link";
import styles from "../settlement/settlement.module.css";
import { BankAccessForm } from "./bank-access-form";

export const metadata: Metadata = {
  title: "Get your HOA bank access back | FretGone",
  description: "Board resolution, minutes and secretary's certificate to put your board back on the association's bank accounts.",
};

export default function BankAccessPage() {
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link className={styles.brand} href="/">FretGone.</Link>
        <Link href="/">Back to services</Link>
      </header>
      <h1>Get your bank access back</h1>
      <p className={styles.lead}>
        The association owns its bank accounts, and the board decides who can sign on them. We prepare the board
        resolution, the meeting minutes and a secretary’s certificate. Each director confirms online, and you take
        the package to the bank.
      </p>
      <BankAccessForm />
    </main>
  );
}
