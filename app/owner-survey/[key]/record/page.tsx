import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PrintButton } from "@/app/violation/[key]/record/print-button";
import { loadSurvey } from "@/lib/fretgone/owner-survey/view";
import styles from "../../../violation/[key]/violation.module.css";
import { Results } from "../results";

export const metadata: Metadata = { title: "What owners said", robots: { index: false, follow: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

// 带去开会的那一份：只有总数，没有留言：开会时业主也在场，答应过留言只有董事会看得到。签名的例外：名字本来就要跟着请求一起交，签之前说清了。
export default async function Page({ params }: { params: Promise<{ key: string }> }) {
  const v = await loadSurvey(decodeURIComponent((await params).key)).catch(() => null);
  if (v?.role !== "board" || v.stage !== "closed") notFound();
  return (
    <main className={styles.page}>
      <PrintButton />
      <section className={styles.card} style={{ marginTop: 16 }}>
        <h1 style={{ fontSize: "1.5rem" }}>{v.question}</h1>
        {v.background && <p className={styles.pre}>{v.background}</p>}
        {!v.dues && <ul>{v.choices.filter((c) => c.cost).map((c) => <li key={c.n}>{c.text}: {c.cost}</li>)}</ul>}
        <h2>{v.how === "sign" ? "Signatures" : v.how === "read" ? "Opened" : v.how || v.named ? "The answers" : "What owners said"}</h2>
        <p>{v.result.line}</p>
        {v.how === "sign" ? <ol>{v.homes.filter((h) => h.picks?.[0] === 1).map((h) => <li key={h.home}>{h.comment}{v.named ? "" : `, ${h.unit}`}{h.at && `, signed ${h.at}`}</li>)}</ol> : v.how !== "read" && <Results r={v.result} choices={v.choices} />}
      </section>
      <p className={styles.muted}>{v.hoa}. One {v.how === "sign" ? "signature" : "answer"} per {v.named ? "person" : "home"}. {v.notYet} Printed {v.printed}.</p>
    </main>
  );
}
