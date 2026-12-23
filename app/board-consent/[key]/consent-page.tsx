"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";
import type { View } from "@/lib/fretgone/board-consent/view";
import styles from "../../violation/[key]/violation.module.css";

type Send = (action: string, data?: Record<string, unknown>) => Promise<boolean>;
const STATUS: Record<string, string> = { signed: "Decided in writing", meeting: "Goes to the meeting", approved: "Approved", rejected: "Not approved" };

function headline(v: View) {
  const open = v.items.filter((i) => i.status === "open");
  if (v.stage === "cancelled") return "This was withdrawn. There is nothing to do.";
  if (v.stage === "draft") return "Read the wording, sign, and send. No other director has been contacted yet.";
  if (v.stage === "signing") {
    if (v.late) return "The time to answer has ended. The result is on its way.";
    return open.some((i) => !i.signed) ? `Please answer by ${v.signBy}.` : `Your answer is in. You can change it until this is decided or ${v.signBy}.`;
  }
  if (v.stage === "meeting") return v.voting === "open" ? "The meeting is on. Join, talk, then vote here." : v.voting === "before" ? `The board meets on ${v.when}.` : "The meeting is over. The minutes are on their way.";
  return "This is decided. The papers are ready to file.";
}

export function ConsentPage({ k, v }: { k: string; v: View }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [said, setSaid] = useState("");
  const send: Send = async (action, data = {}) => {
    if (busy) return false;
    setBusy(true); setError(""); setSaid("");
    try {
      const res = await fetch("/api/fretgone/board-consent/act", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...data, key: k, action }) });
      const x = (await res.json().catch(() => ({}))) as { error?: string; said?: string };
      if (!res.ok) throw new Error(x.error || "Please try again.");
      setSaid(x.said || "Saved.");
      router.refresh();
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please try again.");
      return false;
    } finally { setBusy(false); }
  };
  const live = v.stage === "meeting" && v.voting === "open";
  useEffect(() => {
    if (!live) return;
    const t = setInterval(() => router.refresh(), 15_000);
    return () => clearInterval(t);
  }, [live, router]);

  const open = v.items.filter((i) => i.status === "open");
  const settled = v.items.filter((i) => i.status !== "open");
  const agenda = v.items.filter((i) => i.status === "meeting");
  const draft = v.stage === "draft";
  const toSign = draft ? open.filter((i) => !i.why) : open;
  const toMeet = draft ? open.filter((i) => i.why) : [];
  const notice = v.mode === "notice";
  return (
    <main className={styles.page}>
      <h1>{v.hoa}</h1>
      <p className={styles.next}>{headline(v)}</p>
      <p role="status" aria-live="polite" className={styles.muted}>{said}</p>
      {error && <p role="alert" className={styles.error}>{error}</p>}
      <fieldset disabled={busy} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
        {v.stage === "meeting" && (
          <section className={styles.card}>
            <h2>The meeting</h2>
            <p>{v.when}</p>
            {v.meetUrl && <a className={styles.primary} href={v.meetUrl} target="_blank" rel="noreferrer">Join the meeting</a>}
            {v.phone && <p>By phone: {v.phone}</p>}
            {v.voting === "open" ? <Answers key="vote" items={agenda.map((i) => ({ ...i, now: i.voted }))} choices={[["yes", "Yes"], ["no", "No"], ["abstain", "Abstain"]]} name={v.name} button="Sign my votes" onSend={(d) => send("vote", d)} />
              : <ul>{agenda.map((i) => <li key={i.id}>{i.text}{i.why && <span className={styles.muted}> {i.why}</span>}</li>)}</ul>}
            {v.voting === "before" && <p className={styles.muted}>Voting opens here ten minutes before. More than half of all directors must say yes. If an item is about a lawsuit or a named owner, your rules may let you discuss it without owners in the room.</p>}
          </section>
        )}
        {(draft || (v.stage === "signing" && !v.late)) && (
          <section className={styles.card}>
            <h2>{toSign.length ? "Your signature" : "For the meeting"}</h2>
            {draft
              ? <SignDraft v={v} toSign={toSign} toMeet={toMeet} send={send} />
              : <Answers key="sign" items={toSign.map((i) => ({ ...i, now: i.signed }))} choices={[["yes", "Agree"], ["no", "Do not agree"], ...(notice || v.mode === "respond" ? [["meet", "I want a meeting on this"] as [string, string]] : [])]} name={v.name} button="Sign my answers" onSend={(d) => send("sign", d)} />}
            {toSign.length > 0 && <p className={styles.muted}>{v.need} {notice ? "If you do not answer in writing by the deadline, you are treated as abstaining and as not demanding a meeting." : `Not answering never counts as yes. What is not signed by ${v.signBy} goes to a board meeting on ${v.when}.`}{v.law ? ` Rule used: ${v.law}, unless your bylaws say otherwise.` : ""}</p>}
          </section>
        )}
        {settled.length > 0 && v.stage !== "meeting" && (
          <section className={styles.card}>
            <h2>Where each item stands</h2>
            <ul>{settled.map((i) => <li key={i.id}>{i.text} <strong>{STATUS[i.status]}.</strong>{i.why && i.status === "meeting" && ` ${i.why}`}</li>)}</ul>
          </section>
        )}
        {v.sections.length > 0 && v.stage !== "cancelled" && (
          <section className={styles.card}>
            <h2>For the minutes</h2>
            <p>{v.items.some((i) => i.status === "signed") ? "The signed written consent, with every name and time." : "The minutes of the meeting, with every vote."}</p>
            <a className={styles.primary} href={`/board-consent/${encodeURIComponent(k)}/record`}>Open, print or save</a>
          </section>
        )}
        {v.ownerNotice && v.starter && <OwnerNotice text={v.ownerNotice} must={v.tell && v.items.some((i) => i.status === "signed")} />}
        {!draft && v.stage !== "cancelled" && (
          <section className={styles.card}>
            <h2>The directors</h2>
            <ul>{v.people.map((p) => <li key={p.id}>{p.name}{p.me ? " (you)" : ""}: {p.answered ? `answered ${p.at}` : "no answer yet"}</li>)}</ul>
          </section>
        )}
        {v.starter && (draft || v.stage === "signing" || (v.stage === "meeting" && v.voting === "before")) && <Manage v={v} send={send} />}
      </fieldset>
      <p className={styles.muted}>This link is your own signature page, so do not forward it. The board decides here. This page is only the tool it uses, and it is not legal advice.</p>
    </main>
  );
}

type Choice = [string, string];
function Answers({ items, choices, name, button, onSend }: { items: { id: string; n: number; text: string; now: string }[]; choices: Choice[]; name: string; button: string; onSend: (d: Record<string, unknown>) => Promise<boolean> }) {
  const [picked, setPicked] = useState<Record<string, string>>(() => Object.fromEntries(items.map((i) => [i.id, i.now])));
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    await onSend({ answers: picked, name: new FormData(e.currentTarget).get("name") });
  };
  return (
    <form className={styles.form} onSubmit={submit}>
      {items.map((i) => (
        <fieldset key={i.id} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
          <legend style={{ fontWeight: 650 }}>{items.length > 1 ? `${i.n}. ` : ""}{i.text}</legend>
          {choices.map(([value, label]) => (
            <label key={value} className={styles.check}><input type="radio" name={i.id} value={value} required checked={picked[i.id] === value} onChange={() => setPicked((p) => ({ ...p, [i.id]: value }))} /><span>{label}</span></label>
          ))}
        </fieldset>
      ))}
      <label>Type your name to sign<input name="name" required maxLength={100} defaultValue={name} autoComplete="name" /></label>
      <button type="submit" className={styles.primary}>{items.some((i) => i.now) ? "Change and sign again" : button}</button>
    </form>
  );
}

/** 发起人的草稿：他发出就是同意自己列的事项，一次点完。 */
function SignDraft({ v, toSign, toMeet, send }: { v: View; toSign: View["items"]; toMeet: View["items"]; send: Send }) {
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    await send("send", { name: new FormData(e.currentTarget).get("name"), answers: Object.fromEntries(toSign.map((i) => [i.id, "yes"])) });
  };
  const others = v.people.filter((p) => !p.me).map((p) => p.name).join(", ");
  return (
    <form className={styles.form} onSubmit={submit}>
      {toSign.length > 0 && <><p>You agree that the board decides:</p><ul>{toSign.map((i) => <li key={i.id}>{i.text}</li>)}</ul></>}
      {toMeet.length > 0 && <>{toSign.length > 0 && <h3>For the meeting</h3>}<ul>{toMeet.map((i) => <li key={i.id}>{i.text} <span className={styles.muted}>{i.why}</span></li>)}</ul><p>The meeting is on {v.when}. Notice goes out {toSign.length ? "when the signing ends" : "now"}.</p></>}
      <p>It goes to {others}.</p>
      <label>Type your name to sign<input name="name" required maxLength={100} defaultValue={v.name} autoComplete="name" /></label>
      <button type="submit" className={styles.primary}>{toSign.length ? "Sign and send to the others" : "Send the meeting notice"}</button>
    </form>
  );
}

function OwnerNotice({ text, must }: { text: string; must: boolean }) {
  const [copied, setCopied] = useState(false);
  return (
    <section className={styles.card}>
      <h2>For the owners</h2>
      <p>{must ? "Your state requires telling all owners promptly. Post it or email it today." : "Post this where you post board notices, or email it to owners."}</p>
      <div className={styles.letter}>{text}</div>
      <button type="button" className={styles.secondary} onClick={async () => { try { await navigator.clipboard.writeText(text); setCopied(true); } catch { setCopied(false); } }}>{copied ? "Copied" : "Copy the text"}</button>
    </section>
  );
}

function Manage({ v, send }: { v: View; send: Send }) {
  const replaceable = v.stage === "meeting" ? [] : v.people.filter((p) => !p.starter && !p.everSigned);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = e.currentTarget;
    if (await send("replace", Object.fromEntries(new FormData(f)))) f.reset();
  };
  return (
    <section className={styles.card}>
      {replaceable.length > 0 && (
        <details>
          <summary>Wrong email address?</summary>
          <form className={styles.form} onSubmit={submit}>
            <label>Which director<select name="id">{replaceable.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
            <label>The right email<input name="email" type="email" required /></label>
            <button type="submit" className={styles.secondary}>Replace it</button>
          </form>
        </details>
      )}
      <details>
        <summary>{v.stage === "meeting" ? "Call off the meeting" : "Stop this"}</summary>
        <p>{v.stage === "draft" ? "Nothing has been sent, and nothing will be." : "The other directors are told it was withdrawn. Anything already decided stays decided."}</p>
        <button type="button" className={styles.secondary} onClick={() => send("cancel")}>{v.stage === "meeting" ? "Call it off" : "Stop it"}</button>
      </details>
    </section>
  );
}
