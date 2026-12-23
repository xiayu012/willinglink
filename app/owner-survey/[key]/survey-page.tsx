"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import type { BoardView, OwnerView, View } from "@/lib/fretgone/owner-survey/view";
import { NOT_A_VOTE } from "@/workers/gmail/owner-survey-count.mjs";
import styles from "../../violation/[key]/violation.module.css";
import { closeAt, type Content, ContentFields, dayOf, payload } from "../content-fields";
import { Results } from "./results";

type Send = (action: string, data?: Record<string, unknown>) => Promise<boolean>;
type Pick = View["choices"];

export function SurveyPage({ k, v }: { k: string; v: View }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [said, setSaid] = useState("");
  const send: Send = async (action, data = {}) => {
    if (busy) return false;
    setBusy(true); setError(""); setSaid("");
    try {
      const res = await fetch("/api/fretgone/owner-survey/act", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...data, key: k, action }) });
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
  return (
    <main className={styles.page}>
      <h1>{v.hoa}</h1>
      <p className={styles.next}>{v.role === "owner" ? ownerLine(v) : boardLine(v)}</p>
      <fieldset disabled={busy} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
        {v.role === "owner" ? <Owner v={v} send={send} /> : <Board k={k} v={v} send={send} />}
      </fieldset>
      {/* 放在按钮附近、页面下方：手机上点完按钮看得见。 */}
      <p role="status" aria-live="polite">{said}</p>
      {error && <p role="alert" className={styles.error}>{error}</p>}
      <p className={styles.muted}>{v.role === "owner" ? `This link is only for ${v.unit || "your home"}, so please do not forward it. ` : "This link is yours alone, so do not forward it. "}{NOT_A_VOTE} The board asks the question. This page is only the tool it uses.</p>
    </main>
  );
}

const isOpen = (v: View) => v.stage === "open" && !v.late;
function ownerLine(v: OwnerView) {
  if (v.stage === "cancelled") return "The board withdrew this survey. There is nothing to do.";
  if (isOpen(v)) return v.mine ? `Your home’s answer is in. You can change it until ${v.closes}.` : `The board wants to hear from every home before it decides. Please choose by ${v.closes}.`;
  return v.shared ? "Here is what owners said." : "The survey has closed. The board has the answers.";
}
function boardLine(v: BoardView) {
  if (v.stage === "cancelled") return "This survey was withdrawn. There is nothing to do.";
  if (v.stage === "draft") return "Read it the way owners will, then send it. No owner has been contacted yet.";
  if (isOpen(v)) return `${v.result.answered} of ${v.result.homes} homes have answered. It closes ${v.closes}.`;
  if (v.stage === "open") return "The time to answer has ended. The result is on its way.";
  return v.result.line;
}

function Question({ v }: { v: View }) {
  return <><h2>{v.question}</h2>{v.background && <p className={styles.pre}>{v.background}</p>}</>;
}
function Radios({ choices, start }: { choices: Pick; start?: number }) {
  return (
    <fieldset style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
      <legend style={{ fontWeight: 650 }}>Choose one</legend>
      {choices.map((c) => (
        <label key={c.n} className={styles.check} style={{ padding: "6px 0" }}><input type="radio" name="choice" value={c.n} required defaultChecked={start === c.n} /><span>{c.text}{c.cost && <span className={styles.muted} style={{ display: "block" }}>{c.cost}</span>}</span></label>
      ))}
    </fieldset>
  );
}
const formData = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); return Object.fromEntries(new FormData(e.currentTarget)); };

function Owner({ v, send }: { v: OwnerView; send: Send }) {
  if (v.stage === "cancelled") return null;
  const mine = v.mine && v.choices.find((c) => c.n === v.mine?.choice);
  return (
    <>
      <section className={styles.card}>
        <Question v={v} />
        {isOpen(v) ? (
          <form className={styles.form} key={`${v.mine?.choice}-${v.mine?.comment}`} onSubmit={(e) => send("answer", formData(e))}>
            {v.mine?.byBoard && <p>The board entered this answer for your home. If it is wrong, change it.</p>}
            {v.mine?.by && <p>{v.mine.by} answered for your home. A new answer replaces it.</p>}
            <Radios choices={v.choices} start={v.mine?.choice} />
            <label>Anything the board should know (optional)<textarea name="comment" rows={3} maxLength={2000} defaultValue={v.mine?.comment} /></label>
            <button type="submit" className={styles.primary}>{v.mine ? "Change my answer" : "Send my answer"}</button>
            <p className={styles.muted}>One answer counts per home. The board sees your answer and comment. Your neighbors only ever see the totals.</p>
          </form>
        ) : <p>{mine ? `Your home chose: ${mine.text}` : "Your home did not answer."}</p>}
      </section>
      {v.result && <section className={styles.card}><h2>The totals</h2><Results r={v.result} />{v.note && <><h3>From the board</h3><p className={styles.pre}>{v.note}</p></>}</section>}
    </>
  );
}

function Board({ k, v, send }: { k: string; v: BoardView; send: Send }) {
  if (v.stage === "cancelled") return null;
  if (v.stage === "draft") return <Draft v={v} send={send} />;
  const open = isOpen(v);
  const comments = v.homes.filter((h) => h.comment);
  const quiet = v.homes.filter((h) => h.choice === null);
  const nameOf = (n: number | null) => v.choices.find((c) => c.n === n)?.text ?? "";
  return (
    <>
      <section className={styles.card}>
        <Question v={v} />
        <Results r={v.result} />
        {v.waiting > 0 && <p className={styles.muted}>{v.waiting} emails are still going out. We send the rest within ten minutes.</p>}
        {v.bad.length > 0 && <p className={styles.error}>We could not confirm delivery to {v.bad.join(", ")}. Check the address below, or ask them in person.</p>}
        {!open && v.stage === "closed" && <a className={styles.primary} href={`/owner-survey/${encodeURIComponent(k)}/record`}>Print it for the meeting</a>}
      </section>
      {v.stage === "closed" && <Share v={v} send={send} />}
      {v.stage === "closed" && (
        <section className={styles.card}>
          <h2>If the board goes ahead</h2>
          <p>A survey does not decide anything. If the choice changes your governing documents, owners have to approve it. If it charges every home, check what vote that takes.</p>
          <div className={styles.actions}><a className={styles.secondary} href="/amendment">Change your HOA’s rules</a><a className={styles.secondary} href="/#special-assessment-vote-preview">Raise the money</a></div>
        </section>
      )}
      {comments.length > 0 && <section className={styles.card}><h2>Comments</h2><ul>{comments.map((h) => <li key={h.home}><strong>{h.unit}</strong> ({nameOf(h.choice)}): <span className={styles.pre}>{h.comment}</span></li>)}</ul></section>}
      <section className={styles.card}>
        <h2>Home by home</h2>
        {quiet.length > 0 && <><h3>No answer yet: {quiet.length}</h3><p>{quiet.map((h) => `${h.unit}${h.email ? "" : " (no email)"}`).join(", ")}</p></>}
        {v.result.answered > 0 && <details><summary>Who chose what</summary><ul>{v.homes.filter((h) => h.choice !== null).map((h) => <li key={h.home}>{h.unit}{h.names && `, ${h.names}`}: {nameOf(h.choice)}{h.byBoard && " (entered by the board)"}</li>)}</ul></details>}
        {open && <Enter v={v} send={send} />}
        {open && <Contact v={v} send={send} />}
      </section>
      {open && <Manage v={v} send={send} />}
    </>
  );
}

const contentOf = (v: BoardView): Content => ({ question: v.question, background: v.background, choices: v.options.map((o, i) => ({ id: i + 1, text: o.text, cost: o.cost === null ? "" : String(o.cost), per: o.per })), day: dayOf(new Date(v.closeAt)) });
function Draft({ v, send }: { v: BoardView; send: Send }) {
  const [editing, setEditing] = useState(false);
  const [content, setContent] = useState<Content>(() => contentOf(v));
  const missing = v.homes.filter((h) => !h.email);
  if (editing) return (
    <section className={styles.card}>
      <h2>Change the survey</h2>
      <form className={styles.form} onSubmit={async (e) => { e.preventDefault(); if (await send("edit", payload(content))) setEditing(false); }}>
        <ContentFields value={content} onChange={setContent} homes={v.homes.length} />
        <div className={styles.actions}><button type="submit" className={styles.primary}>Save</button><button type="button" className={styles.secondary} onClick={() => { setContent(contentOf(v)); setEditing(false); }}>Leave it as it was</button></div>
      </form>
    </section>
  );
  return (
    <>
      <section className={styles.card}>
        <h2>What owners will get</h2>
        <div className={styles.letter}>{v.preview}</div>
        <p>It goes to {v.emails} email {v.emails === 1 ? "address" : "addresses"} for {v.reachable} of {v.homes.length} homes{v.directors > 1 ? ", and the other directors are told" : ""}.</p>
        {missing.length > 0 && <p>No email on your list: {missing.map((h) => h.unit).join(", ")}. Ask them in person and enter their answer here, or add an email below.</p>}
        <div className={styles.actions}>
          <button type="button" className={styles.primary} onClick={() => send("send")}>Send it to all owners</button>
          <button type="button" className={styles.secondary} onClick={() => setEditing(true)}>Change the survey</button>
        </div>
      </section>
      <section className={styles.card}>
        <Contact v={v} send={send} />
        <details><summary>Stop this</summary><p>Nothing has been sent, and nothing will be.</p><button type="button" className={styles.secondary} onClick={() => send("cancel")}>Stop it</button></details>
      </section>
    </>
  );
}

function Share({ v, send }: { v: BoardView; send: Send }) {
  if (v.shared) return <section className={styles.card}><h2>Owners have the totals</h2>{v.note && <p className={styles.pre}>{v.note}</p>}</section>;
  return (
    <section className={styles.card}>
      <h2>Tell the owners</h2>
      <form className={styles.form} onSubmit={(e) => send("share", formData(e))}>
        <p>Every owner gets the totals above. Names and comments stay with the board.</p>
        <label>What the board will do next (optional)<textarea name="note" rows={3} maxLength={3000} placeholder="We will talk about this at the January meeting and bring a draft amendment for you to vote on." /></label>
        <button type="submit" className={styles.primary}>Send the totals to all owners</button>
      </form>
    </section>
  );
}

function Enter({ v, send }: { v: BoardView; send: Send }) {
  const homes = v.homes.filter((h) => h.choice === null || h.byBoard);
  if (!homes.length) return null;
  const submit = async (e: FormEvent<HTMLFormElement>) => { const f = e.currentTarget; if (await send("enter", formData(e))) f.reset(); };
  return (
    <details>
      <summary>Someone told you in person?</summary>
      <form className={styles.form} onSubmit={submit}>
        <label>Which home<select name="home" required defaultValue=""><option value="" disabled>Choose</option>{homes.map((h) => <option key={h.home} value={h.home}>{h.unit}{h.names && `, ${h.names}`}</option>)}</select></label>
        <Radios choices={v.choices} />
        <label>What they said (optional)<textarea name="comment" rows={2} maxLength={2000} /></label>
        <button type="submit" className={styles.secondary}>Enter their answer</button>
        <p className={styles.muted}>It is marked as entered by the board. If they answer on their own page later, theirs counts.</p>
      </form>
    </details>
  );
}
function Contact({ v, send }: { v: BoardView; send: Send }) {
  if (!v.contacts.length) return null;
  const submit = async (e: FormEvent<HTMLFormElement>) => { const f = e.currentTarget; if (await send("contact", formData(e))) f.reset(); };
  return (
    <details>
      <summary>Add or correct an email</summary>
      <form className={styles.form} onSubmit={submit}>
        <label>Which owner<select name="id" required defaultValue=""><option value="" disabled>Choose</option>{v.contacts.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}</select></label>
        <label>The right email<input name="email" type="email" required maxLength={254} /></label>
        <button type="submit" className={styles.secondary}>{v.stage === "draft" ? "Save it" : "Save and send it there"}</button>
      </form>
    </details>
  );
}
function Manage({ v, send }: { v: BoardView; send: Send }) {
  return (
    <section className={styles.card}>
      <details>
        <summary>Give owners more time</summary>
        <form className={styles.form} onSubmit={(e) => { const d = formData(e); send("extend", { closeAt: closeAt(String(d.day)) }); }}>
          <label>New last day<input type="date" name="day" required /></label>
          <button type="submit" className={styles.secondary}>Keep it open</button>
        </form>
      </details>
      <details><summary>Close it now</summary><p>No more answers after this. Every director gets the result.</p><button type="button" className={styles.secondary} onClick={() => send("close")}>Close the survey</button></details>
      <details><summary>Withdraw it</summary><p>Owners who got it are told it was withdrawn. No result is sent.</p><button type="button" className={styles.secondary} onClick={() => send("cancel")}>Withdraw the survey</button></details>
    </section>
  );
}
