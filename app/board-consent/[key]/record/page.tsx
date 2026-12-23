import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PrintButton } from "@/app/violation/[key]/record/print-button";
import { loadConsent } from "@/lib/fretgone/board-consent/view";
import styles from "../../../violation/[key]/violation.module.css";

export const metadata: Metadata = { title: "For the minutes", robots: { index: false, follow: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

// 存进会议记录的那份：书面同意书（每位董事的答复、签名和时间），以及转去开会的那几项的会议记录。
export default async function Page({ params }: { params: Promise<{ key: string }> }) {
  const v = await loadConsent(decodeURIComponent((await params).key)).catch(() => null);
  if (!v?.sections.length || v.stage === "cancelled") notFound();
  return (
    <main className={styles.page}>
      <PrintButton />
      {v.sections.map((s) => (
        <section key={s.title} className={styles.card} style={{ marginTop: 16 }}>
          <h1 style={{ fontSize: "1.5rem" }}>{s.title}</h1>
          {s.lead.map((l) => <p key={l}>{l}</p>)}
          {s.items.map((i) => (
            <div key={i.n} style={{ breakInside: "avoid" }}>
              <h2>{i.n}. {i.text}</h2>
              {i.result && <p>{i.result}</p>}
              <ul>{i.rows.map((r) => <li key={r.name}>{r.name}: {r.answer}{r.at && `, signed ${r.at}`}</li>)}</ul>
            </div>
          ))}
        </section>
      ))}
      <p className={styles.muted}>{v.hoa}. Each director answered on their own private link and typed their name to sign. Printed {v.printed}.</p>
    </main>
  );
}
