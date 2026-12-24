"use client";

import { useState } from "react";
import { PARTIES, thirdPartyLetter } from "@/workers/gmail/third-party.mjs";
import styles from "../violation/[key]/violation.module.css";

type Party = keyof typeof PARTIES;
const EMAIL = /^[^\s<>@,;?&]+@[^\s<>@,;?&]+\.[^\s<>@,;?&]+$/;

export function ThirdPartyForm() {
  const [a, setA] = useState<Record<string, string>>({ party: "landlord" });
  const [copied, setCopied] = useState(false);
  const set = (key: string) => (e: { target: { value: string } }) => { setCopied(false); setA((x) => ({ ...x, [key]: e.target.value })); };
  const party = PARTIES[a.party as Party];
  const letter = thirdPartyLetter(a);
  const to = EMAIL.test(a.email ?? "") ? a.email : "";
  return (
    <>
      <form className={styles.card} onSubmit={(e) => e.preventDefault()}>
        <label>Who are you writing to?<select value={a.party} onChange={set("party")}>{Object.entries(PARTIES).map(([id, p]) => <option key={id} value={id}>{p.label}</option>)}</select></label>
        <label>Their name (optional)<input type="text" maxLength={100} onChange={set("to")} /></label>
        <label>Their email (optional)<input type="email" onChange={set("email")} /></label>
        <label>Your home address or unit<input type="text" maxLength={200} onChange={set("home")} autoComplete="street-address" /></label>
        <label>Loan, policy or file number (optional)<input type="text" maxLength={100} onChange={set("reference")} /></label>
        <label>What happened, in one or two sentences<textarea rows={3} maxLength={1500} onChange={set("what")} /></label>
        <label>What you ask them to do<textarea rows={2} maxLength={600} value={a.ask ?? party.ask} onChange={set("ask")} /></label>
        <label>Your name<input type="text" maxLength={100} onChange={set("name")} autoComplete="name" /></label>
        <label>Your phone (optional)<input type="tel" maxLength={40} onChange={set("phone")} autoComplete="tel" /></label>
      </form>
      <section className={styles.card}>
        <h2>Your letter</h2>
        <p><strong>{letter.subject}</strong></p>
        <p className={styles.pre}>{letter.body}</p>
        <a className={styles.primary} href={`mailto:${to}?subject=${encodeURIComponent(letter.subject)}&body=${encodeURIComponent(letter.body)}`}>Open in my email</a>
        <button type="button" className={styles.secondary} onClick={() => { void navigator.clipboard.writeText(`${letter.subject}\n\n${letter.body}`).then(() => setCopied(true)).catch(() => {}); }}>{copied ? "Copied" : "Copy the letter"}</button>
      </section>
    </>
  );
}
