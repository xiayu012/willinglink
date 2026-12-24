"use client";

import Link from "next/link";
import { useState } from "react";
import { everyHomeNote, KINDS } from "@/workers/gmail/every-home.mjs";
import styles from "../violation/[key]/violation.module.css";
import { DraftLinks } from "@/app/webmail-links";

type Kind = keyof typeof KINDS;

export function EveryHomeForm() {
  const [a, setA] = useState<Record<string, string>>({ kind: "facts" });
  const [copied, setCopied] = useState(false);
  const set = (key: string) => (e: { target: { value: string } }) => { setCopied(false); setA((x) => ({ ...x, [key]: e.target.value })); };
  const letter = everyHomeNote(a);
  return (
    <>
      <form className={styles.card} onSubmit={(e) => e.preventDefault()}>
        <label>What is the note for?<select value={a.kind} onChange={set("kind")}>{Object.entries(KINDS).map(([id, k]) => <option key={id} value={id}>{k.label}</option>)}</select></label>
        <label>About what, in a few words<input type="text" maxLength={120} onChange={set("about")} /></label>
        <label>{KINDS[a.kind as Kind].what}<textarea rows={5} maxLength={2000} onChange={set("what")} /></label>
        <label>What you have done about it (optional)<textarea rows={2} maxLength={800} onChange={set("done")} /></label>
        <label>What you do not know yet (optional)<textarea rows={2} maxLength={600} onChange={set("open")} /></label>
        <label>One thing you ask of neighbors (optional)<textarea rows={2} maxLength={600} onChange={set("ask")} /></label>
        <label>Your name<input type="text" maxLength={100} onChange={set("name")} autoComplete="name" /></label>
        <label>Your unit or address<input type="text" maxLength={100} onChange={set("home")} autoComplete="street-address" /></label>
        <label>Your phone (optional)<input type="tel" maxLength={40} onChange={set("phone")} autoComplete="tel" /></label>
      </form>
      <section className={styles.card}>
        <h2>Your note</h2>
        <p><strong>{letter.subject}</strong></p>
        <p className={styles.pre}>{letter.body}</p>
        <p className={styles.muted}>Put your neighbors’ addresses in Bcc, so nobody’s email is shown to the others. Print a copy for any home you have no email for.</p>
        <DraftLinks className={styles.primary} subject={letter.subject} body={letter.body} />
        <button type="button" className={styles.secondary} onClick={() => { void navigator.clipboard.writeText(`${letter.subject}\n\n${letter.body}`).then(() => setCopied(true)).catch(() => {}); }}>{copied ? "Copied" : "Copy the note"}</button>
        <p><Link href="/owner-survey">Need each home to answer? Give every home the choices and what each costs.</Link></p>
      </section>
    </>
  );
}
