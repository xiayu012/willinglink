"use client";

import { type FormEvent, useEffect, useState } from "react";
import { usePrefill } from "../use-prefill";
import styles from "../violation/[key]/violation.module.css";
import { type List, ListFields, newDay, payload } from "./list-fields";

const EMPTY: List = { place: "", background: "", others: [{ id: 1, part: "", name: "", email: "" }, { id: 2, part: "", name: "", email: "" }], items: [{ id: 1, text: "", who: "" }, { id: 2, text: "", who: "" }], day: "" };
// 监票清单（2026-12-24）：选举或罢免点票时，把该认的几件事一次列给董事会、物业和监票人。只是预填，一行一行都能改。
const COUNT_WATCH = {
  others: ["the board secretary", "the manager", "the inspector of elections"],
  items: [
    "Keep every ballot, envelope and proxy sealed until the count, and say where they are held and by whom",
    "Say who counts, and how that person is independent of the candidates",
    "Give the date, time and place of the count, and let any owner or candidate watch it",
    "Share the list of who is eligible to vote before the count",
    "Say in writing how a disputed ballot or proxy is set aside and decided",
    "Announce the number of votes for each candidate or choice the same day",
    "Keep all ballots and the tally afterwards and let owners inspect them",
  ],
};
const split = (x: string | undefined, most: number) => (x ?? "").split(/[;\n]+/).map((s) => s.trim()).filter(Boolean).slice(0, most);

export function StartForm() {
  const [list, setList] = useState<List>(EMPTY);
  const [me, setMe] = useState({ part: "", name: "", email: "" });
  const [state, setState] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => setList((l) => (l.day ? l : { ...l, day: newDay() })), []);
  // 聊天里说过的先填好：几件事、几方，用分号隔开。
  usePrefill("who-handles", (v) => {
    const matters = split(v.matters, 12), others = split(v.others, 7);
    setList((l) => ({
      ...l, place: v.place || l.place, background: v.background || l.background,
      items: matters.length ? matters.map((text, i) => ({ id: i + 1, text, who: "" })) : l.items,
      others: others.length ? others.map((part, i) => ({ id: i + 1, part, name: "", email: "" })) : l.others,
    }));
    setState(v.state || "");
    setMe((m) => ({ ...m, part: v.part || m.part, name: v.name || m.name }));
  });

  const countWatch = () => setList((l) => ({
    ...l,
    others: COUNT_WATCH.others.map((part, i) => l.others.find((o) => o.part === part) ?? { id: i + 1, part, name: "", email: "" }),
    items: COUNT_WATCH.items.map((text, i) => ({ id: i + 1, text, who: "" })),
  }));

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/fretgone/who-handles/start", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...payload(list), ...me, tz: Intl.DateTimeFormat().resolvedOptions().timeZone }) });
      const x = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(x.error);
      setSent(true);
    } catch (err) {
      setError((err instanceof Error && err.message) || "Please try again.");
    } finally {
      setBusy(false);
    }
  };
  if (sent) return <section className={styles.card} role="status"><h2>Check your email</h2><p>We sent you one link. Read the letter there the way the others will see it, change what you like, and send it. No one else has been contacted.</p></section>;
  return (
    <form className={styles.form} onSubmit={submit}>
      <section className={styles.card}>
        <h2>You</h2>
        <label>Who you are in this<input required maxLength={80} value={me.part} onChange={(e) => setMe({ ...me, part: e.target.value })} placeholder="the tenant" /></label>
        <label>Your name<input required maxLength={100} autoComplete="name" value={me.name} onChange={(e) => setMe({ ...me, name: e.target.value })} /></label>
        <label>Your email<input required type="email" maxLength={254} autoComplete="email" value={me.email} onChange={(e) => setMe({ ...me, email: e.target.value })} /></label>
      </section>
      <section className={styles.card}>
        <h2>Watching an election or recall count?</h2>
        <p>Start from a checklist of who keeps the ballots sealed, who counts and who may watch. Change any line. Remove anyone you do not need.</p>
        <button type="button" className={styles.secondary} onClick={countWatch}>Use the count checklist</button>
      </section>
      <ListFields value={list} onChange={setList} me={me.part} state={state} />
      {error && <p role="alert" className={styles.error}>{error}</p>}
      <button type="submit" className={styles.primary} disabled={busy}>{busy ? "Sending" : "Send it to me first"}</button>
    </form>
  );
}
