import type { Metadata } from "next";
import { STEPS } from "@/workers/gmail/owner-survey-count.mjs";
import styles from "../violation/[key]/violation.module.css";
import { StartForm } from "./start-form";

export const metadata: Metadata = { title: "Ask every owner what they prefer", description: "Every home picks one choice on its own page. The board gets the count and the comments." };

// 董事会征求业主意见的发起页（2026-12-23）。页面一律英文，不登录。
export default function Page() {
  return (
    <main className={styles.page}>
      <h1>Ask every owner what they prefer</h1>
      <p className={styles.next}>List the choices and what each costs a home. Every home picks one on its own page and can add a comment. Our AI assistant reminds the ones who have not answered, counts one answer per home, and gives the board the result.</p>
      <details style={{ marginBottom: 16 }}><summary>What happens after you start</summary>{STEPS.map((s) => <p key={s.title} style={{ margin: "10px 0" }}><strong>{s.title}.</strong> {s.text}</p>)}</details>
      <StartForm />
      <p className={styles.muted}>This is a survey, not a vote. It tells the board what owners want before it spends money on lawyers or calls a real vote. This page is a tool for the board, not legal advice. FretGone</p>
    </main>
  );
}
