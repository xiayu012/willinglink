"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import type { EvidenceView } from "@/lib/fretgone/violation/evidence";
import styles from "./violation.module.css";

// 请法院叫停工程的证据册（2026-12-23）。业主看到全部；邻居只看到自己写的和拍的。
export function EvidencePage({ k, v }: { k: string; v: EvidenceView }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [said, setSaid] = useState("");
  const send = (action: string, done: string) => async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    setError("");
    setSaid("");
    try {
      const res = await fetch("/api/fretgone/violation/act", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...Object.fromEntries(new FormData(form)), key: k, action }) });
      const x = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(x.error || "Please try again.");
      setSaid(done);
      if (action === "witnesses") form.reset();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  };
  const asker = v.role === "asker";
  const camera = `/violation/${encodeURIComponent(k)}/photo`;
  return (
    <main className={styles.page}>
      <h1>{asker ? "Your evidence book" : `${v.asker} asks what you saw`}</h1>
      <p className={styles.next}>{v.about}</p>
      <p role="status" aria-live="polite" className={styles.muted}>{said}</p>
      {error && <p role="alert" className={styles.error}>{error}</p>}
      {v.closed ? <p>This matter is closed. Nothing more is needed.</p> : (
        <fieldset disabled={busy} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
          <section className={styles.card}>
            <a className={styles.primary} href={camera}>Take a photo</a>
            <p className={styles.muted}>{asker ? "Photograph it from the same spot each day. We keep the time and a fingerprint of each file. Keep the originals on your phone too: the court may ask for them." : "Only from where you are normally allowed to be. Leave out faces and the inside of homes."}</p>
          </section>
          {asker ? (
            <section className={styles.card}>
              <h2>Ask neighbors who saw it</h2>
              <form onSubmit={send("witnesses", "Sent. Their answers will appear here.")} style={{ display: "grid", gap: 12 }}>
                <label>Their emails, up to 10<textarea name="emails" rows={2} required /></label>
                <p className={styles.muted}>Each gets a link that opens the camera and a place to write what they saw. The email gives your name and says a court may see their answer.</p>
                <button type="submit" className={styles.primary}>Ask them</button>
              </form>
              {v.asked.length > 0 && <ul>{v.asked.map((x) => <li key={x.who}>{x.who}: {x.answered ? "answered" : "no answer yet"}</li>)}</ul>}
            </section>
          ) : (
            <section className={styles.card}>
              <h2>Or write what you saw</h2>
              <form onSubmit={send("saw", "Saved. Thank you.")} style={{ display: "grid", gap: 12 }}>
                <label>What you saw or heard yourself, with the day and time<textarea name="text" rows={6} maxLength={5000} required defaultValue={v.myWords} /></label>
                <label>Your full name<input name="name" type="text" maxLength={100} required autoComplete="name" defaultValue={v.myName} /></label>
                <p className={styles.muted}>Write only what you know yourself. {v.asker} may give this to a lawyer, the court and the association, and you may be asked to sign it under oath. Nothing is signed here.</p>
                <button type="submit" className={styles.primary}>{v.myWords ? "Save the change" : "Send it"}</button>
              </form>
            </section>
          )}
        </fieldset>
      )}
      {v.statements.length > 0 && <section className={styles.card}><h2>What neighbors wrote</h2>{v.statements.map((s) => <article key={s.who + s.on}><h3>{s.who}, {s.on}</h3><p className={styles.pre}>{s.text}</p></article>)}</section>}
      {v.photos.length > 0 && (
        <section className={styles.card}>
          <h2>{asker ? "Photos" : "What you sent"}</h2>
          <div className={styles.photos}>
            {v.photos.map((p) => (
              <figure key={p.id}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className={styles.photo} loading="lazy" src={`/api/fretgone/violation/photo?key=${encodeURIComponent(k)}&id=${p.id}`} alt={`From ${p.by}, ${p.on}`} />
                <figcaption className={styles.muted}>{p.by}, {p.on}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}
      {asker && (v.photos.length > 0 || v.statements.length > 0) && <section className={styles.card}><a className={styles.primary} href={`/violation/${encodeURIComponent(k)}/record`}>Print the evidence book</a><p className={styles.muted}>Everything numbered as exhibits, with a signature line for each neighbor.</p></section>}
      {asker && !v.closed && (
        <details>
          <summary style={{ minHeight: 44, display: "flex", alignItems: "center", cursor: "pointer" }}>Finished with this?</summary>
          <p className={styles.muted}>Closing stops new photos and statements. You can still open and print everything.</p>
          <form onSubmit={send("close", "Closed.")}><button type="submit" className={styles.secondary} disabled={busy}>Close this matter</button></form>
        </details>
      )}
      <p className={styles.muted}>Times are Pacific. This link is yours alone, so do not forward it. This is a tool for keeping evidence, not legal advice.</p>
    </main>
  );
}
