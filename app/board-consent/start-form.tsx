"use client";

import { type FormEvent, useEffect, useState } from "react";
import { CONSENT, consentRule, KINDS, mustMeet, needText, noticeDays } from "@/workers/gmail/board-consent-states.mjs";
import styles from "../violation/[key]/violation.module.css";

const STATES = Object.keys(CONSENT).sort();
type Item = { id: number; kind: string; text: string };
const local = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16);

export function StartForm() {
  const [state, setState] = useState("");
  const [kind, setKind] = useState("hoa");
  const [allowed, setAllowed] = useState(false);
  const [items, setItems] = useState<Item[]>([{ id: 1, kind: "pay", text: "" }]);
  const [meetAt, setMeetAt] = useState("");
  const [picked, setPicked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const rule = consentRule(state, kind, allowed);
  const unread = Boolean(state) && !(CONSENT as Record<string, Record<string, { law: string }>>)[state][kind].law;
  const kinds = items.map((i) => i.kind);
  const signable = kinds.some((k) => !mustMeet(rule, k));
  const lead = noticeDays(rule, kinds) + (signable ? 4 : 1);

  // 会议时间先替他填好：签字给足一周，晚上七点。他自己改过就不再动。
  useEffect(() => {
    if (picked) return;
    const d = new Date(Date.now() + (lead + (signable ? 4 : 1)) * 864e5);
    d.setHours(19, 0, 0, 0);
    setMeetAt(local(d));
  }, [lead, picked, signable]);

  const change = (id: number, x: Partial<Item>) => setItems((all) => all.map((i) => (i.id === id ? { ...i, ...x } : i)));
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/fretgone/board-consent/start", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({
        state, kind, bylawsAllow: allowed, hoaName: d.hoaName, name: d.name, email: d.email, directors: d.directors, items: items.map(({ kind: k, text }) => ({ kind: k, text })),
        meetAt: new Date(meetAt).toISOString(), tz: Intl.DateTimeFormat().resolvedOptions().timeZone }) });
      const x = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(x.error);
      setSent(true);
    } catch (err) {
      setError((err instanceof Error && err.message) || "Please try again.");
    } finally {
      setBusy(false);
    }
  };
  if (sent) return <section className={styles.card} role="status"><h2>Check your email</h2><p>We sent you one link. Read your items there, sign, and send them. No other director has been contacted.</p></section>;
  return (
    <form className={styles.form} onSubmit={submit}>
      <section className={styles.card}>
        <h2>Your association</h2>
        <label>State<select value={state} required onChange={(e) => setState(e.target.value)}><option value="">Choose</option>{STATES.map((s) => <option key={s}>{s}</option>)}</select></label>
        <label>Kind of community<select value={kind} onChange={(e) => setKind(e.target.value)}><option value="hoa">Houses or townhomes</option><option value="condo">Condominium</option></select></label>
        <label>Association’s name<input name="hoaName" required maxLength={200} autoComplete="organization" /></label>
        {unread && <label className={styles.check}><input type="checkbox" checked={allowed} onChange={(e) => setAllowed(e.target.checked)} /><span>Our bylaws or trust let directors decide in writing. We found no state law on this.</span></label>}
      </section>
      <section className={styles.card}>
        <h2>What to decide</h2>
        {items.map((i, n) => {
          const why = state ? mustMeet(rule, i.kind) : "";
          return (
            <div key={i.id} className={styles.form}>
              <label>{items.length > 1 ? `Item ${n + 1}: what kind` : "What kind"}<select value={i.kind} onChange={(e) => change(i.id, { kind: e.target.value })}>{Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
              <label>Write the decision itself, with the name and amount<textarea rows={2} required maxLength={1000} value={i.text} onChange={(e) => change(i.id, { text: e.target.value })} placeholder="Reimburse Pat Lee $240 for the gate lock bought on May 3" /></label>
              {why && <p className={styles.muted}>This one goes straight to the meeting. {why}</p>}
              {items.length > 1 && <button type="button" className={styles.secondary} onClick={() => setItems((all) => all.filter((x) => x.id !== i.id))}>Remove item {n + 1}</button>}
            </div>
          );
        })}
        {items.length < 10 && <button type="button" className={styles.secondary} onClick={() => setItems((all) => [...all, { id: Math.max(...all.map((x) => x.id)) + 1, kind: "pay", text: "" }])}>Add another item</button>}
      </section>
      <section className={styles.card}>
        <h2>The directors</h2>
        <label>Your name<input name="name" required maxLength={100} autoComplete="name" /></label>
        <label>Your email<input name="email" type="email" required maxLength={254} autoComplete="email" /></label>
        <label>Every other director’s email<textarea name="directors" required rows={3} inputMode="email" autoCapitalize="none" spellCheck={false} placeholder={"ann@example.com\nluis@example.com"} /></label>
        <p className={styles.muted}>List all of them. A decision signed without one director can be thrown out.</p>
      </section>
      <section className={styles.card}>
        <h2>{signable ? "If someone does not sign" : "The meeting"}</h2>
        <label>Meeting time<input type="datetime-local" required value={meetAt} min={meetAt ? local(new Date(Date.now() + lead * 864e5)) : undefined} onChange={(e) => { setPicked(true); setMeetAt(e.target.value); }} /></label>
        <p className={styles.muted}>{signable ? "If everything is signed, this meeting never happens. " : ""}It is online, we make the room, and directors vote on their own pages. It must be at least {lead} days away so everyone gets proper notice.</p>
        {state && signable && <p className={styles.muted}>{needText(rule, 5).startsWith("All 5") ? "Every director must sign." : `With five directors, for example: ${needText(rule, 5)}`}{rule.law ? ` That is the rule in ${rule.law}, for an incorporated association. If your bylaws say directors must meet, use the meeting.` : ""}</p>}
      </section>
      {error && <p role="alert" className={styles.error}>{error}</p>}
      <button type="submit" className={styles.primary} disabled={busy}>{busy ? "Sending" : "Send it to me first"}</button>
    </form>
  );
}
