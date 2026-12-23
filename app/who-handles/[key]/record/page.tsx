import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PrintButton } from "@/app/violation/[key]/record/print-button";
import { loadWho } from "@/lib/fretgone/who-handles/view";
import { cap } from "@/workers/gmail/who-handles-lines.mjs";
import styles from "../../../violation/[key]/violation.module.css";
import { Line } from "../line";

export const metadata: Metadata = { title: "Who handles what: the record", description: "Who was asked and what each one answered.", robots: { index: false, follow: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

// 打印的那一份：问了谁、哪天问的、各自怎么答的。每一方都能打，内容一样。
export default async function Page({ params }: { params: Promise<{ key: string }> }) {
  const v = await loadWho(decodeURIComponent((await params).key)).catch(() => null);
  if (!v || v.stage === "draft") notFound();
  return (
    <main className={styles.page}>
      <PrintButton />
      <section className={styles.card} style={{ marginTop: 16 }}>
        <h1 style={{ fontSize: "1.5rem" }}>Who handles what at {v.place}</h1>
        <p>Asked by {v.from}.</p>
        {v.background && <p className={styles.pre}>{v.background}</p>}
        {v.lines.map((l) => <div key={l.id}><h2>{l.n}. {l.text}</h2><Line l={l} /></div>)}
        <h2>Who was asked</h2>
        <ul>{v.asked.map((a) => <li key={a.label}>{cap(a.label)}. {a.asked ? `Emailed ${a.asked}.` : "Delivery not confirmed."} {a.answered ? `Last answered ${a.answered}.` : "Has not answered."}</li>)}</ul>
      </section>
      <p className={styles.muted}>Each answer was entered on that person’s own page. Printed {v.printed}.</p>
    </main>
  );
}
