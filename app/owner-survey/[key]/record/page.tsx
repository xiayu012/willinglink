import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PrintButton } from "@/app/violation/[key]/record/print-button";
import { loadSurvey } from "@/lib/fretgone/owner-survey/view";
import { NOT_A_VOTE } from "@/workers/gmail/owner-survey-count.mjs";
import styles from "../../../violation/[key]/violation.module.css";
import { Results } from "../results";

export const metadata: Metadata = { title: "What owners said", robots: { index: false, follow: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

// 带去开会的那一份：只有总数，没有留言：开会时业主也在场，答应过留言只有董事会看得到。
export default async function Page({ params }: { params: Promise<{ key: string }> }) {
  const v = await loadSurvey(decodeURIComponent((await params).key)).catch(() => null);
  if (v?.role !== "board" || v.stage !== "closed") notFound();
  return (
    <main className={styles.page}>
      <PrintButton />
      <section className={styles.card} style={{ marginTop: 16 }}>
        <h1 style={{ fontSize: "1.5rem" }}>{v.question}</h1>
        {v.background && <p className={styles.pre}>{v.background}</p>}
        <ul>{v.choices.filter((c) => c.cost).map((c) => <li key={c.n}>{c.text}: {c.cost}</li>)}</ul>
        <h2>What owners said</h2>
        <p>{v.result.line}</p>
        <Results r={v.result} />
      </section>
      <p className={styles.muted}>{v.hoa}. One answer per home. {NOT_A_VOTE} Printed {v.printed}.</p>
    </main>
  );
}
