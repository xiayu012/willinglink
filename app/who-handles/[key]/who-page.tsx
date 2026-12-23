"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import type { StarterView, View } from "@/lib/fretgone/who-handles/view";
import { dayOf } from "../../owner-survey/content-fields";
import styles from "../../violation/[key]/violation.module.css";
import { type List, ListFields, payload } from "../list-fields";
import { Line, type LineView } from "./line";

type Send = (action: string, data?: Record<string, unknown>) => Promise<boolean>;
const formData = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); return Object.fromEntries(new FormData(e.currentTarget)); };
const plain = { border: 0, padding: 0, margin: 0, minWidth: 0 } as const;

export function WhoPage({ k, v }: { k: string; v: View }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [said, setSaid] = useState("");
  const send: Send = async (action, data = {}) => {
    if (busy) return false;
    setBusy(true); setError(""); setSaid("");
    try {
      const res = await fetch("/api/fretgone/who-handles/act", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...data, key: k, action }) });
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
  const live = ["open", "follow", "final", "agreed"].includes(v.stage);
  const status = <><p role="status" aria-live="polite">{said}</p>{error && <p role="alert" className={styles.error}>{error}</p>}</>;
  return (
    <main className={styles.page}>
      <h1>{v.place}</h1>
      <p className={styles.next}>{headline(v)}</p>
      <fieldset disabled={busy} style={plain}>
        {v.role === "starter" && v.draft ? <Draft v={v} draft={v.draft} send={send} status={status} /> : <>
          {live && <Answers key={JSON.stringify(v.lines.map((l) => [l.my, l.state]))} v={v} send={send} status={status} />}
          {v.stage === "closed" && <section className={styles.card}>{v.lines.map((l) => <div key={l.id}><h2>{l.n}. {l.text}</h2><Line l={l} /></div>)}</section>}
          {live && <Add v={v} send={send} />}
          {live && v.role === "starter" && <Manage v={v} send={send} />}
          {!live && status}
          {v.stage !== "cancelled" && <p style={{ marginBottom: 16 }}><a className={styles.secondary} href={`/who-handles/${encodeURIComponent(k)}/record`}>Print the record</a></p>}
        </>}
      </fieldset>
      <p className={styles.muted}>This link is yours alone, so do not forward it. Everyone on the list sees every answer: {v.people.map((p) => p.label).join(", ")}.</p>
    </main>
  );
}

function headline(v: View) {
  const loose = v.lines.filter((l) => l.state === "none" || l.state === "waiting").length;
  const some = loose === 1 ? "One matter still has no one." : `${loose} matters still have no one.`;
  if (v.stage === "cancelled") return `${v.me.starter ? "You" : v.from} withdrew this list. There is nothing to do.`;
  if (v.stage === "draft") return "Read it, then send it. No one has been contacted yet.";
  if (v.stage === "closed") return "Everything on this list is done.";
  if (v.stage === "agreed") return "Every matter has someone. Mark each one done when it is.";
  if (v.stage === "open") return v.me.starter ? `They have until ${v.due} to answer.` : `${v.from} asks each of you to say which of these you will handle. Please answer by ${v.due}.`;
  if (v.stage === "follow") return `${some} Take it, or name the document that puts it on someone else, by ${v.due}.`;
  return some;
}

/** 每行选“我来办”或“不归我”。发起人也能认，默认收起来：是他在问。 */
function Answers({ v, send, status }: { v: View; send: Send; status: React.ReactNode }) {
  const [picks, setPicks] = useState<Record<string, string>>(Object.fromEntries(v.lines.map((l) => [l.id, l.my ? (l.my.mine ? "yes" : "no") : ""])));
  const submit = (e: FormEvent<HTMLFormElement>) => {
    const d = formData(e);
    send("answer", { answers: v.lines.filter((l) => picks[l.id]).map((l) => ({ item: l.id, mine: picks[l.id], by: d[`by-${l.id}`] ?? "", note: d[`note-${l.id}`] ?? "" })) });
  };
  const choose = (l: LineView) => (
    <fieldset style={plain}>
      <legend style={{ fontWeight: 650 }}>{v.me.starter ? "Your own answer" : "Your answer"}</legend>
      {[["yes", "I will handle it"], ["no", "Not mine"]].map(([id, words]) => <label key={id} className={styles.check}><input type="radio" name={`pick-${l.id}`} checked={picks[l.id] === id} onChange={() => setPicks({ ...picks, [l.id]: id })} />{words}</label>)}
      {picks[l.id] === "yes" && <><label>Done by<input type="date" name={`by-${l.id}`} required min={dayOf(new Date())} defaultValue={l.my?.mine ? l.my.by : ""} /></label><label>What you will do (optional)<textarea name={`note-${l.id}`} rows={2} maxLength={1000} defaultValue={l.my?.mine ? l.my.note : ""} /></label></>}
      {picks[l.id] === "no" && <label>Why it is not yours, and whose it is<textarea name={`note-${l.id}`} rows={2} required minLength={5} maxLength={1000} defaultValue={l.my && !l.my.mine ? l.my.note : ""} placeholder="Section 9 of the lease puts the front yard on the owner." /></label>}
    </fieldset>
  );
  return (
    <form onSubmit={submit}>
      {v.background && <section className={styles.card}><h2>From {v.from}</h2><p className={styles.pre}>{v.background}</p></section>}
      {v.lines.map((l) => (
        <section key={l.id} className={styles.card}>
          <h2>{l.n}. {l.text}</h2>
          {l.think && <p className={styles.muted}>{v.me.starter ? "You think" : `${v.from} thinks`} this is for {l.think}.</p>}
          <Line l={l} />
          {l.state !== "done" && (v.me.starter ? <details><summary>Take it yourself, or say it is not yours</summary>{choose(l)}</details> : choose(l))}
          {l.state !== "done" && (l.my?.mine || (v.me.starter && l.takers.length > 0)) && <button type="button" className={styles.secondary} onClick={() => send("done", { item: l.id })}>Mark it done</button>}
          {l.state === "done" && v.me.starter && <button type="button" className={styles.secondary} onClick={() => send("undo", { item: l.id })}>It is not done</button>}
        </section>
      ))}
      {status}
      {v.lines.some((l) => l.state !== "done") && <p style={{ marginBottom: 16 }}><button type="submit" className={v.me.starter ? styles.secondary : styles.primary}>{v.lines.some((l) => l.my) ? "Change my answers" : v.me.starter ? "Save my own answers" : "Send my answers"}</button></p>}
    </form>
  );
}

function Add({ v, send }: { v: View; send: Send }) {
  return (
    <section className={styles.card}>
      <details>
        <summary>Someone else has to answer</summary>
        <form className={styles.form} onSubmit={async (e) => { const f = e.currentTarget; if (await send("add", formData(e))) f.reset(); }}>
          <p>Add them, and they get this list with their own link. {v.me.starter ? "" : `${v.from} is told that you added them.`}</p>
          <label>Who they are<input name="part" required maxLength={80} placeholder="the owner of the home" /></label>
          <label>Name (optional)<input name="name" maxLength={100} /></label>
          <label>Email<input name="email" type="email" required maxLength={254} /></label>
          <button type="submit" className={styles.secondary}>Add them</button>
        </form>
      </details>
    </section>
  );
}

function Manage({ v, send }: { v: StarterView; send: Send }) {
  const [sure, setSure] = useState(false);
  const fix = v.contacts.filter((c) => !c.answered);
  return (
    <section className={styles.card}>
      <h2>The people on it</h2>
      <ul>{v.contacts.map((c) => <li key={c.id}>{c.label}, {c.email}{c.bad && <span className={styles.error}> We could not confirm delivery. Check the address.</span>}</li>)}</ul>
      {fix.length > 0 && v.stage !== "agreed" && <details><summary>Correct an email address</summary>
        <form className={styles.form} onSubmit={async (e) => { const f = e.currentTarget; if (await send("contact", formData(e))) f.reset(); }}>
          <label>Whose<select name="id">{fix.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></label>
          <label>New email<input name="email" type="email" required maxLength={254} /></label>
          <button type="submit" className={styles.secondary}>Change it and send the list there</button>
        </form></details>}
      {sure ? <div className={styles.actions}><button type="button" className={styles.secondary} onClick={() => send("stop")}>Yes, withdraw it</button><button type="button" className={styles.secondary} onClick={() => setSure(false)}>Keep it</button></div>
        : <button type="button" className={styles.secondary} onClick={() => setSure(true)}>Withdraw the list</button>}
    </section>
  );
}

function Draft({ v, draft, send, status }: { v: StarterView; draft: NonNullable<StarterView["draft"]>; send: Send; status: React.ReactNode }) {
  const [edit, setEdit] = useState(false);
  const [list, setList] = useState<List>({
    place: v.place, background: v.background, day: dayOf(new Date(draft.replyAt)),
    others: draft.others.map((o, i) => ({ id: i + 1, ...o })), items: draft.items.map((x, i) => ({ id: i + 1, text: x.text, who: x.who === null ? "" : String(x.who + 1) })),
  });
  if (edit) return (
    <form className={styles.form} onSubmit={async (e) => { e.preventDefault(); if (await send("edit", { ...payload(list), tz: Intl.DateTimeFormat().resolvedOptions().timeZone })) setEdit(false); }}>
      <ListFields value={list} onChange={setList} me={v.me.part} />
      {status}
      <div className={styles.actions}><button type="submit" className={styles.primary}>Save</button><button type="button" className={styles.secondary} onClick={() => setEdit(false)}>Back</button></div>
    </form>
  );
  return (
    <section className={styles.card}>
      <h2>What {v.contacts[0]?.label} will read</h2>
      <p className={styles.letter}>{draft.preview}</p>
      {v.contacts.length > 1 && <p>The same letter goes to {v.contacts.slice(1).map((c) => c.label).join(", ")}.</p>}
      {status}
      <div className={styles.actions}><button type="button" className={styles.primary} onClick={() => send("send")}>Send it to everyone</button><button type="button" className={styles.secondary} onClick={() => setEdit(true)}>Change it</button></div>
    </section>
  );
}
