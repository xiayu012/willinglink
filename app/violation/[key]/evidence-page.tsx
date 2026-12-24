"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, type ReactNode, useState } from "react";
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
  const readers = v.harass ? "the police and the court" : "a lawyer, the court and the association";
  const mine = v.photos.filter((p) => asker || p.own);
  const shown = v.photos.filter((p) => !asker && !p.own);
  const gallery = (list: EvidenceView["photos"], under?: (p: EvidenceView["photos"][number]) => ReactNode) => (
    <div className={styles.photos}>
      {list.map((p) => (
        <figure key={p.id}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={styles.photo} loading="lazy" src={`/api/fretgone/violation/photo?key=${encodeURIComponent(k)}&id=${p.id}`} alt={p.note || `From ${p.by}, ${p.on}`} />
          <figcaption className={styles.muted}>{p.by}, {p.on}{p.note && <><br />{p.note}</>}{v.record && <><br /><a href={`/api/fretgone/violation/photo?key=${encodeURIComponent(k)}&id=${p.id}`} download={`photo-${p.id}.jpg`}>Save this photo</a></>}</figcaption>
          {under?.(p)}
        </figure>
      ))}
    </div>
  );
  const camera = `/violation/${encodeURIComponent(k)}/photo`;
  return (
    <main className={styles.page}>
      <h1>{asker ? "Your evidence book" : `${v.asker} asks what you saw`}</h1>
      <p className={styles.next}>{v.about}</p>
      <p role="status" aria-live="polite" className={styles.muted}>{said}</p>
      {error && <p role="alert" className={styles.error}>{error}</p>}
      {shown.length > 0 && <section className={styles.card}><h2>What {v.asker} wants you to see</h2>{gallery(shown)}</section>}
      {v.closed ? <p>This matter is closed. Nothing more is needed.</p> : (
        <fieldset disabled={busy} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
          <section className={styles.card}>
            <a className={styles.primary} href={camera}>Take a photo</a>
            <p className={styles.muted}>{asker ? v.record ? "Photograph it when it happens, from the same spot if you can. We keep the time and a fingerprint of each file. Save a photo below to attach it to your own letter, and keep the originals on your phone." : v.harass ? "Photograph each note or mark where you find it, before you move it. You can also send screenshots of messages. Keep the paper itself in a clean envelope with the date on it, and the original photo on your phone." : "Photograph it from the same spot each day. We keep the time and a fingerprint of each file. Keep the originals on your phone too: the court may ask for them." : "Only from where you are normally allowed to be. Leave out faces and the inside of homes."}</p>
          </section>
          {asker && v.record ? null : asker ? (
            <section className={styles.card}>
              <h2>Ask neighbors who saw it</h2>
              <form onSubmit={send("witnesses", "Sent. Their answers will appear here.")} style={{ display: "grid", gap: 12 }}>
                <label>Their emails, up to 10<textarea name="emails" rows={2} required /></label>
                <p className={styles.muted}>Each gets a link that opens the camera and a place to write what they saw. The email gives your name and says {v.harass ? "the police and a court" : "a court"} may see their answer.{v.harass ? " Do not ask the person this is about, or anyone who lives with them. To let neighbors see a note, for example one signed with their name, choose Show it to neighbors under that photo first." : ""}</p>
                <button type="submit" className={styles.primary}>Ask them</button>
              </form>
              {v.asked.length > 0 && <ul>{v.asked.map((x) => <li key={x.who}>{x.who}: {x.answered ? "answered" : "no answer yet"}</li>)}</ul>}
            </section>
          ) : (
            <section className={styles.card}>
              <h2>Or write what you saw</h2>
              {v.harass && <p>If a note carries your name and you did not write it, say so here.</p>}
              <form onSubmit={send("saw", "Saved. Thank you.")} style={{ display: "grid", gap: 12 }}>
                <label>What you saw or heard yourself, with the day and time<textarea name="text" rows={6} maxLength={5000} required defaultValue={v.myWords} /></label>
                <label>Your full name<input name="name" type="text" maxLength={100} required autoComplete="name" defaultValue={v.myName} /></label>
                <p className={styles.muted}>Write only what you know yourself. {v.asker} may give this to {readers}, and you may be asked to sign it under oath. Nothing is signed here.</p>
                <button type="submit" className={styles.primary}>{v.myWords ? "Save the change" : "Send it"}</button>
              </form>
            </section>
          )}
        </fieldset>
      )}
      {v.statements.length > 0 && <section className={styles.card}><h2>What neighbors wrote</h2>{v.statements.map((s) => <article key={s.who + s.on}><h3>{s.who}, {s.on}</h3><p className={styles.pre}>{s.text}</p></article>)}</section>}
      {mine.length > 0 && (
        <section className={styles.card}>
          <h2>{asker ? "Photos" : "What you sent"}</h2>
          {gallery(mine, (p) => p.own && !v.closed && (
            <>
              <details>
                <summary>{p.note ? "Change the description" : "Say where, when and what it shows"}</summary>
                <form className={styles.form} onSubmit={send("caption", "Saved with the photo.")}>
                  <input type="hidden" name="id" value={p.id} />
                  <label>{v.harass ? "Where and when you found it, and what it says" : "Where and when this was, and what it shows"}<textarea name="text" rows={3} maxLength={500} defaultValue={p.note} /></label>
                  <button type="submit" className={styles.secondary} disabled={busy}>Save</button>
                </form>
              </details>
              {asker && v.harass && (
                <form onSubmit={send("share", p.shared ? "Neighbors can no longer see it." : "The neighbors you ask can see it now.")}>
                  <input type="hidden" name="id" value={p.id} />
                  <input type="hidden" name="shared" value={p.shared ? "no" : "yes"} />
                  <button type="submit" className={styles.secondary} disabled={busy}>{p.shared ? "Stop showing neighbors" : "Show it to neighbors"}</button>
                </form>
              )}
            </>
          ))}
        </section>
      )}
      {asker && (v.photos.length > 0 || v.statements.length > 0) && <section className={styles.card}><a className={styles.primary} href={`/violation/${encodeURIComponent(k)}/record`}>Print the evidence book</a><p className={styles.muted}>Everything numbered as exhibits{v.record ? "" : ", with a signature line for each neighbor"}.</p></section>}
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
