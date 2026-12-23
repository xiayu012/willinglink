"use client";

import { type FormEvent, useEffect, useState } from "react";
import { duesPrefill } from "@/workers/gmail/dues-prefill.mjs";
import { MEETING_STATES } from "@/workers/gmail/special-meeting-states.mjs";
import { inDays } from "../owner-survey/content-fields";
import { type DuesContent, DuesFields, duesPayload } from "../owner-survey/dues-fields";
import { usePrefill } from "../use-prefill";
import styles from "../violation/[key]/violation.module.css";

const EMPTY: DuesContent = { background: "", tiers: [1, 2, 3].map((id) => ({ id, cost: "", does: "", leaves: "" })), day: "" };

export function DuesForm() {
  const [content, setContent] = useState<DuesContent>(EMPTY);
  const [by, setBy] = useState("owner");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => setContent((c) => (c.day ? c : { ...c, day: inDays(14) })), []);

  const [said, setSaid] = useState({ now: "", name: "", hoaName: "", state: "", kind: "hoa" });
  // 聊天里说过的先填好（2026-12-23）；他没说的那几档留空。名单和邮箱只有他自己有，不填。
  usePrefill("set-dues", (v) => {
    const x = duesPrefill(v);
    setSaid((s) => ({ now: x.now || s.now, name: v.name || s.name, hoaName: v.hoaName || s.hoaName, state: v.state || s.state, kind: v.kind === "condo" || v.kind === "hoa" ? v.kind : s.kind }));
    setContent((c) => ({
      ...c, background: v.background || c.background,
      tiers: x.tiers.length ? Array.from({ length: Math.max(2, x.tiers.length) }, (_, i) => ({ id: i + 1, ...(x.tiers[i] ?? { cost: "", does: "", leaves: "" }) })) : c.tiers,
    }));
    if (v.by === "owner" || v.by === "board") setBy(v.by);
  });
  const put = (key: keyof typeof said) => ({ value: said[key], onChange: (e: { target: { value: string } }) => setSaid({ ...said, [key]: e.target.value }) });

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/fretgone/owner-survey/start", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...d, ...duesPayload(content), dues: true, by, tz: Intl.DateTimeFormat().resolvedOptions().timeZone }) });
      const x = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(x.error);
      setSent(true);
    } catch (err) {
      setError((err instanceof Error && err.message) || "Please try again.");
    } finally {
      setBusy(false);
    }
  };
  if (sent) return <section className={styles.card} role="status"><h2>Check your email</h2><p>We sent you one link. Read it there the way your neighbors will, change what you like, and send it. No one else has been contacted.</p></section>;
  return (
    <form className={styles.form} onSubmit={submit}>
      <section className={styles.card}>
        <h2>The amounts</h2>
        <label>Dues today, per home each month<input name="now" {...put("now")} inputMode="decimal" required maxLength={20} placeholder="90" /></label>
        <DuesFields value={content} onChange={setContent} />
      </section>
      <section className={styles.card}>
        <h2>Every home</h2>
        <label>One per line: unit or address, owner’s name, email<textarea name="owners" rows={6} required maxLength={60000} autoCapitalize="none" spellCheck={false} placeholder={"12 Oak Lane, Ana Ruiz, ana@example.com\n14 Oak Lane, Sam Cole, sam@example.com\n16 Oak Lane"} /></label>
        <p className={styles.muted}>{by === "owner" ? "Put your own home on it too. " : ""}No email? Leave it out, and print a note for that door with its own link. If homes pay different shares, add each one’s percentage, for example 12.5%.</p>
      </section>
      <section className={styles.card}>
        <h2>You</h2>
        <label>I am<select value={by} onChange={(e) => setBy(e.target.value)}><option value="owner">An owner</option><option value="board">On the board</option></select></label>
        <label>Your name<input name="name" {...put("name")} required maxLength={100} autoComplete="name" /></label>
        <label>Your email<input name="email" type="email" required maxLength={254} autoComplete="email" /></label>
        <label>Association’s name<input name="hoaName" {...put("hoaName")} required maxLength={200} autoComplete="organization" /></label>
        <label>State<select name="state" required {...put("state")}><option value="" disabled>Choose</option>{MEETING_STATES.map((s) => <option key={s}>{s}</option>)}</select></label>
        <label>It is<select name="kind" {...put("kind")}><option value="hoa">A homeowners association</option><option value="condo">A condominium</option></select></label>
        <label>{by === "owner" ? "Directors’ emails (optional, you can add them later)" : "The other directors’ emails (optional)"}<textarea name="directors" rows={2} inputMode="email" autoCapitalize="none" spellCheck={false} placeholder="luis@example.com" /></label>
        <p className={styles.muted}>They hear about it when you send it to the owners, and get the result.</p>
      </section>
      {error && <p role="alert" className={styles.error}>{error}</p>}
      <button type="submit" className={styles.primary} disabled={busy}>{busy ? "Sending" : "Send it to me first"}</button>
    </form>
  );
}
