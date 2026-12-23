import type { Metadata } from "next";
import { STEPS } from "@/workers/gmail/owner-survey-count.mjs";
import styles from "../violation/[key]/violation.module.css";
import { recordsDraft } from "@/lib/fretgone/owner-survey/from-records";
import { StartForm } from "./start-form";

export const metadata: Metadata = { title: "Ask every owner what they prefer", description: "Every home picks one choice on its own page. You get the count and the comments.", referrer: "no-referrer" };

// 征求全体业主意见的发起页（2026-12-23）：董事会或任何业主都能开始。页面一律英文，不登录。
// key：从查账那几封信里的链接进来，先替他填好（2026-12-23）；取不到就当普通打开。
export default async function Page({ searchParams }: { searchParams: Promise<{ key?: string | string[] }> }) {
  const { key } = await searchParams;
  const draft = typeof key === "string" ? await recordsDraft(key).catch((e) => { console.error("Records draft failed:", e instanceof Error ? e.message : "error"); return null; }) : null;
  return (
    <main className={styles.page}>
      <h1>Ask every owner what they prefer</h1>
      <p className={styles.next}>List the choices and what each costs a home. Every home picks one on its own page and can add a comment. Our AI assistant reminds the ones who have not answered, counts one answer per home, and sends you the result.</p>
      <details style={{ marginBottom: 16 }}><summary>What happens after you start</summary>{STEPS.map((s) => <p key={s.title} style={{ margin: "10px 0" }}><strong>{s.title}.</strong> {s.text}</p>)}</details>
      <StartForm draft={draft} />
      <p className={styles.muted}>This is a survey, not a vote. It shows what owners want before anyone spends money on lawyers or calls a real vote. This page is a tool for owners and boards, not legal advice. FretGone</p>
    </main>
  );
}
