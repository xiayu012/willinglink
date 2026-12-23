import type { EvidenceView } from "@/lib/fretgone/violation/evidence";
import { human } from "@/workers/gmail/dates.mjs";
import { PrintButton } from "./print-button";
import styles from "../violation.module.css";

const LINE = "____________________";

// 能直接交给律师的证据册：先邻居陈述、后照片，连着编号。签名在纸上签，我们不替谁签。
export function EvidenceBook({ k, v }: { k: string; v: EvidenceView }) {
  return (
    <main className={styles.page}>
      <h1>Evidence book</h1>
      <p className={styles.muted}>Collected by {v.asker}{v.harass ? "" : ` about ${v.hoa}`}, {v.state}. Printed {human(v.today)}. Times are Pacific and show when each item reached us.</p>
      <PrintButton />
      <section className={styles.card}><h2>What it is about</h2><p>{v.about}</p></section>
      {v.harass && <section className={styles.card}><h2>List of exhibits</h2><ol>{v.statements.map((s) => <li key={s.who + s.on}>Statement of {s.who}, {s.on}</li>)}{v.photos.map((p) => <li key={p.id}>Photo from {p.by}, {p.on}{p.note ? `: ${p.note}` : ""}</li>)}</ol></section>}
      {v.statements.map((s, i) => (
        <section className={`${styles.card} ${styles.exhibit}`} key={s.who + s.on}>
          <h2>Exhibit {i + 1}: statement of {s.who}</h2>
          <p className={styles.pre}>{s.text}</p>
          <p className={styles.muted}>Written by {s.who} on their own page, {s.on}.</p>
          <p>I declare under penalty of perjury that what I wrote above is true and correct.</p>
          <p>Date: {LINE}</p>
          <p>Signature: {LINE}</p>
          <p className={styles.muted}>Not signed yet. Some courts want a notary, so ask the {v.harass ? "court clerk" : "lawyer"} before anyone signs.</p>
        </section>
      ))}
      {v.photos.map((p, i) => (
        <section className={`${styles.card} ${styles.exhibit}`} key={p.id}>
          <h2>Exhibit {v.statements.length + i + 1}: photo from {p.by}</h2>
          <figure>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/api/fretgone/violation/photo?key=${encodeURIComponent(k)}&id=${p.id}`} alt={p.note || `From ${p.by}, ${p.on}`} className={styles.photo} />
            <figcaption>{p.note && <>{p.by} says: {p.note}<br /></>}Received {p.on}<br /><small className={styles.hash}>File fingerprint (SHA-256): {p.sha256}</small></figcaption>
          </figure>
        </section>
      ))}
    </main>
  );
}
