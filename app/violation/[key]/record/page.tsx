import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { loadEvidence } from "@/lib/fretgone/violation/evidence";
import { loadView } from "@/lib/fretgone/violation/view";
import { EvidenceBook } from "./evidence-book";
import { PrintButton } from "./print-button";
import styles from "../violation.module.css";

export const metadata: Metadata = { title: "Full record", robots: { index: false, follow: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

// 整个案子一张可打印的记录：给律师、给法院带去、给下一届董事会。不是起诉状。只有董事能开。
export default async function Page({ params }: { params: Promise<{ key: string }> }) {
  const key = decodeURIComponent((await params).key);
  const book = await loadEvidence(key).catch(() => null);
  if (book?.role === "asker") return <EvidenceBook k={key} v={book} />;
  const v = await loadView(key).catch(() => null);
  if (!v || v.role !== "board") notFound();
  const h = v.hearing;
  return (
    <main className={styles.page}>
      <h1>Full record</h1>
      <p className={styles.muted}>{v.hoa}{v.unit ? `, ${v.unit}` : ""}. Printed {v.today}. Times are Pacific. This is a record of what happened, not a court filing.</p>
      <PrintButton />
      <section className={styles.card}>
        <h2>The matter</h2>
        <p>Owner: {v.owner || "not named"}</p>
        <p>Rule ({v.section}): {v.rule}</p>
        <p>Observed on {v.observedOn}: {v.observed}</p>
        {v.fixedOn && <p>Confirmed fixed on {v.fixedOn}.</p>}
      </section>
      {h && h.status !== "draft" && (
        <section className={styles.card}>
          <h2>Hearing</h2>
          <p>{h.when}, held online.</p>
          {h.fine && <p>Fine considered: {h.fine}</p>}
          {h.statement && <p className={styles.pre}>Owner’s statement: {h.statement}</p>}
          <ul>{h.votes.map((x) => <li key={x.name}>{x.name}: {x.found ? "violation found" : "no violation"}{h.fine ? (x.fine ? ", fine approved" : ", no fine") : ""}</li>)}</ul>
        </section>
      )}
      {v.account && (
        <section className={styles.card}>
          <h2>Account</h2>
          <ul>{v.account.rows.map((r, i) => <li key={i}>{r.on}: {r.text}, {r.amount}</li>)}</ul>
          <p><strong>Balance {v.account.balance}</strong></p>
        </section>
      )}
      <section className={styles.card}>
        <h2>Letters</h2>
        {v.sent.map((l) => <article key={l.id}><h3>{l.title}, {l.on}{l.mailedOn ? `, mailed ${l.mailedOn}` : ""}{l.tracking ? `, tracking ${l.tracking}` : ""}</h3><p className={styles.letter}>{l.body}</p></article>)}
      </section>
      <section className={styles.card}>
        <h2>Photos</h2>
        {v.photos.map((p) => (
          <figure key={p.id}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/api/fretgone/violation/photo?key=${encodeURIComponent(key)}&id=${p.id}`} alt={`Photo from ${p.by}, ${p.on}`} className={styles.photo} />
            <figcaption>{p.by}, {p.on}<br /><small className={styles.hash}>File fingerprint (SHA-256): {p.sha256}</small></figcaption>
          </figure>
        ))}
      </section>
      <section className={styles.card}>
        <h2>Everything in order</h2>
        <ol>{v.events.map((e, i) => <li key={i} className={styles.pre}>{e.on}{e.who ? `, ${e.who}` : ""}: {e.text}</li>)}</ol>
      </section>
    </main>
  );
}
