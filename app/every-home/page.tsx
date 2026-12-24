import type { Metadata } from "next";
import styles from "../violation/[key]/violation.module.css";
import { EveryHomeForm } from "./form";

export const metadata: Metadata = { title: "Send every home the same short note — FretGone", robots: { index: false, follow: false } };

export default function EveryHomePage() {
  return (
    <main className={styles.page}>
      <h1>Send every home the same short note</h1>
      <p>Your name on it, only what you know. You send it from your own email, or print it for the doors.</p>
      <EveryHomeForm />
    </main>
  );
}
