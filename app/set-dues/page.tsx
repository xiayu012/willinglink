import type { Metadata } from "next";
import { DUES_STEPS } from "@/workers/gmail/owner-survey-count.mjs";
import styles from "../violation/[key]/violation.module.css";
import { DuesForm } from "./dues-form";

export const metadata: Metadata = { title: "Set the monthly dues together", description: "Every home picks the monthly amount it stands behind. The board then makes it the rule for everyone." };

// 业主一起定每月会费的发起页（2026-12-23）。任何业主或董事都能开始；不登录，页面一律英文。
export default function Page() {
  return (
    <main className={styles.page}>
      <h1>Set the monthly dues together</h1>
      <p className={styles.next}>Offer two or three amounts and say what each one fixes. Every home picks one. The amount with the most support goes through the step your state requires and then applies to everyone.</p>
      <details style={{ marginBottom: 16 }}><summary>What happens after you start</summary>{DUES_STEPS.map((s) => <p key={s.title} style={{ margin: "10px 0" }}><strong>{s.title}.</strong> {s.text}</p>)}</details>
      <DuesForm />
      <p className={styles.muted}>The count alone does not change what anyone owes. This page is a tool for owners and boards, not legal advice. FretGone</p>
    </main>
  );
}
