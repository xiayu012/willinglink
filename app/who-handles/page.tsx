import type { Metadata } from "next";
import { STEPS } from "@/workers/gmail/who-handles-lines.mjs";
import styles from "../violation/[key]/violation.module.css";
import { StartForm } from "./start-form";

export const metadata: Metadata = { title: "Get everyone to say who handles what", description: "One list, one link for each side. Each line is taken with a date or refused with a reason, and everyone sees it." };

// 各方各认各的事的发起页（2026-12-23）：租客、业主、董事谁都能开始。不登录，页面一律英文。
export default function Page() {
  return (
    <main className={styles.page}>
      <h1>Get everyone to say who handles what</h1>
      <p className={styles.next}>When each side says it is the other’s job, put them on one list. Each one takes a line with a date, or says why it is not theirs, and everyone sees the answers.</p>
      <details style={{ marginBottom: 16 }}><summary>What happens after you start</summary>{STEPS.map((s) => <p key={s.title} style={{ margin: "10px 0" }}><strong>{s.title}.</strong> {s.text}</p>)}</details>
      <StartForm />
      <p className={styles.muted}>This page is a tool for owners, tenants and boards, not legal advice. FretGone</p>
    </main>
  );
}
