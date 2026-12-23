import type { Metadata } from "next";
import styles from "../violation/[key]/violation.module.css";
import { StartForm } from "./start-form";

export const metadata: Metadata = { title: "Decide without a board meeting", description: "Every director signs on their own page. What is not signed in time goes to a board meeting." };

// 董事不开会签书面同意的发起页（2026-12-23）。页面一律英文，不登录。
export default function Page() {
  return (
    <main className={styles.page}>
      <h1>Decide without a board meeting</h1>
      <p className={styles.next}>List what the board needs to decide. Each director signs on their own page, and our AI assistant reminds the ones who have not answered. Whatever is not signed in time goes to a board meeting, with the notice and agenda already sent.</p>
      <StartForm />
      <p className={styles.muted}>An email that says “approved” is usually not a board decision, and silence never counts as yes. This page is a tool for the board, not legal advice. FretGone</p>
    </main>
  );
}
