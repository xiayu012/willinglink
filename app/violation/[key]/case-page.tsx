"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, type ReactNode, useEffect, useState } from "react";
import { CourtForms } from "@/app/court-forms";
import type { View } from "@/lib/fretgone/violation/view";
import styles from "./violation.module.css";

type Send = (action: string, data?: Record<string, unknown>) => Promise<boolean>;
const values = (f: HTMLFormElement) => Object.fromEntries([...new FormData(f)].map(([k, v]) => [k, v === "on" ? true : v]));

export function CasePage({ k, v }: { k: string; v: View }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [said, setSaid] = useState("");
  const send: Send = async (action, data = {}) => {
    if (busy) return false;
    setBusy(true);
    setError("");
    setSaid("");
    try {
      const res = await fetch("/api/fretgone/violation/act", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...data, key: k, action }) });
      const x = (await res.json().catch(() => ({}))) as { error?: string; waiting?: number; sent?: boolean; paper?: boolean };
      if (!res.ok) throw new Error(x.error || "Please try again.");
      setSaid(x.waiting ? `Your approval is in. ${x.waiting} more needed.` : x.paper ? "Approved. Print and mail it today, then enter the date below." : x.sent ? "Sent." : "Saved.");
      router.refresh();
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please try again.");
      return false;
    } finally {
      setBusy(false);
    }
  };
  // 听证那几分钟里别人在投票：每 15 秒看一眼。
  const live = v.hearing?.status === "set" && v.hearing.voting === "open";
  useEffect(() => {
    if (!live) return;
    const t = setInterval(() => router.refresh(), 15_000);
    return () => clearInterval(t);
  }, [live, router]);

  return (
    <main className={styles.page}>
      <h1>{v.role === "owner" ? `A notice from ${v.hoa}` : v.role === "neighbor" ? `${v.hoa} asks what you ${v.sensed ? "noticed" : "saw"}` : v.unit || v.owner || "A violation matter"}</h1>
      <p className={styles.next}>{v.role === "board" ? v.next : v.role === "owner" ? ownerLine(v) : v.role === "decider" ? "You are asked to hear both sides and decide." : v.observed}</p>
      <p role="status" aria-live="polite" className={styles.muted}>{said}</p>
      {error && <p role="alert" className={styles.error}>{error}</p>}
      <fieldset disabled={busy} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
        {v.role === "board" ? <Board k={k} v={v} send={send} /> : v.role === "owner" ? <Owner k={k} v={v} send={send} /> : v.role === "decider" ? <><Matter v={v} /><HearingCard v={v} send={send} /><Noticed v={v} /><Photos k={k} v={v} /></> : (
          <section className={styles.card}>
            {v.stage === "closed" ? <p>This matter is closed. Thank you for your help.</p> : v.sensed ? <NoticeNow v={v} send={send} /> : null}
            {v.stage !== "closed" && <a className={v.sensed ? styles.secondary : styles.primary} href={`/violation/${encodeURIComponent(k)}/photo`}>Take a photo</a>}
            <p className={styles.muted}>Only the board sees your name. Before a hearing the owner may be shown {v.sensed ? "the dates and times, or a photo the board relies on, without your name or your words" : "a photo the board relies on, without your name"}.</p>
            <Photos k={k} v={v} bare />
          </section>
        )}
      </fieldset>
      {v.role !== "neighbor" && <p className={styles.muted}>Times are Pacific unless a time zone is shown. This link is yours alone, so do not forward it. The association decides here. This page is only the tool it uses, and it is not legal advice.</p>}
    </main>
  );
}

function ownerLine(v: View) {
  if (v.stage === "closed") return "This matter is closed.";
  if (v.offer?.open) return "The board has made you an offer. You can accept it below.";
  if (v.stage === "hearing" && v.hearing) return `The hearing is on ${v.hearing.when}. Nothing has been decided.`;
  if (v.stage === "noticed") return `Please fix it by ${v.cureDue}, or tell the board why not. No fine has been decided.`;
  if (v.stage === "heard") return "The hearing is over. The written decision is on its way.";
  if (v.account?.owed) return `${v.account.balance} is owed, due by ${v.account.due}.`;
  return "The full record is below.";
}

const Card = ({ title, children }: { title: string; children: ReactNode }) => <section className={styles.card}><h2>{title}</h2>{children}</section>;

function Ask({ title, children, button, onSend }: { title: string; children: ReactNode; button: string; onSend: (d: Record<string, unknown>) => Promise<boolean> }) {
  const [open, setOpen] = useState(false);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = e.currentTarget;
    if (await onSend(values(f))) { f.reset(); setOpen(false); }
  };
  return (
    <details open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>{title}</summary>
      <form className={styles.form} onSubmit={submit}>
        {children}
        <button type="submit" className={styles.primary}>{button}</button>
      </form>
    </details>
  );
}
const Area = ({ name, label, required = false, rows = 3 }: { name: string; label: string; required?: boolean; rows?: number }) => <label>{label}<textarea name={name} rows={rows} required={required} maxLength={4000} /></label>;
const DateIn = ({ name, label, max, min }: { name: string; label: string; max?: string; min?: string }) => <label>{label}<input type="date" name={name} required max={max} min={min} defaultValue={max} /></label>;
const Tick = ({ name, children, required = false }: { name: string; children: ReactNode; required?: boolean }) => <label className={styles.check}><input type="checkbox" name={name} required={required} /><span>{children}</span></label>;

function Matter({ v }: { v: View }) {
  return (
    <Card title="What this is about">
      <p>The rule{v.section ? ` (${v.section})` : ""}: {v.rule}</p>
      <p>What was observed{v.observedOn ? `, on ${v.observedOn}` : ""}: {v.observed}</p>
    </Card>
  );
}

function Account({ v }: { v: View }) {
  if (!v.account) return null;
  return (
    <Card title="The account">
      <p className={styles.muted}>{v.role === "owner" ? "You and the board see the same numbers." : "The owner sees the same numbers."}</p>
      <div className={styles.money}>
        {v.account.rows.map((r, i) => <div key={i}><span>{r.on}. {r.text}</span><span>{r.amount}</span></div>)}
        <div className={styles.total}><span>Balance</span><span>{v.account.balance}</span></div>
      </div>
    </Card>
  );
}

function Photos({ k, v, send, bare = false }: { k: string; v: View; send?: Send; bare?: boolean }) {
  if (!v.photos.length) return null;
  const list = (
    <div className={styles.photos}>
      {v.photos.map((p) => (
        <figure key={p.id}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={styles.photo} loading="lazy" src={`/api/fretgone/violation/photo?key=${encodeURIComponent(k)}&id=${p.id}`} alt={`From ${p.by}, ${p.on}`} />
          <figcaption>
            <p className={styles.muted}>{p.by}, {p.on}</p>
            {p.reading && <p>{p.reading}</p>}
            {send && !p.fromOwner && <button type="button" className={styles.secondary} onClick={() => void send("share", { id: p.id, shared: !p.shared })}>{p.shared ? "Stop showing the owner" : "Show it to the owner"}</button>}
          </figcaption>
        </figure>
      ))}
    </div>
  );
  return bare ? list : <Card title="Photos">{send && <p className={styles.muted}>If the board relies on a photo, show it to the owner before the hearing. They never see who took it.</p>}{list}</Card>;
}

function NoticeNow({ v, send }: { v: View; send: Send }) {
  return (
    <form className={styles.form} onSubmit={async (e) => { e.preventDefault(); const f = e.currentTarget; if (await send("noticed", values(f))) f.reset(); }}>
      <button type="submit" className={styles.primary}>I notice it right now</button>
      <Area name="text" label="What you notice and where it is strongest (optional)" rows={2} />
      <p className={styles.muted}>Tap only when you notice it yourself, at that moment. We record the time and ask a director to check.</p>
      {v.noticed.length > 0 && <><h3>What you recorded</h3><ul>{v.noticed.map((x, i) => <li key={i}>{x.at} Pacific</li>)}</ul></>}
    </form>
  );
}

/** 当场记下的时间：董事、委员、业主看同一张单子，只有董事看得到邻居写的话。 */
function Noticed({ v, send }: { v: View; send?: Send }) {
  if (!v.sensed || (!v.noticed.length && !send)) return null;
  return (
    <Card title="When it was noticed">
      {v.noticed.length > 0 ? <ul>{v.noticed.map((x, i) => <li key={i}>{x.at}. {x.by}: {x.text}</li>)}</ul> : <p>No times recorded yet. Ask the homes nearby below: each gets a page to tap when they notice it, and you get an email to check at once.</p>}
      {send ? (
        <>
          <p className={styles.muted}>Before a hearing the owner sees these dates and times, and what directors found, but not who the neighbors are or what they wrote.</p>
          {([true, false] as const).map((noticed) => <Ask key={String(noticed)} title={noticed ? "I checked and noticed it too" : "I checked and did not notice it"} button="Record it with the time" onSend={(d) => send("checked", { ...d, noticed })}><label>Where you checked<input name="text" required maxLength={300} placeholder="Third floor hallway, outside 302" /></label></Ask>)}
        </>
      ) : <p className={styles.muted}>Recorded at the time by people nearby and by directors who went to check. {v.role === "owner" ? "If you were away or something else explains a time, say so in your statement." : "Names are left out."}</p>}
    </Card>
  );
}

function Letters({ v, send }: { v: View; send?: Send }) {
  if (!v.sent.length) return null;
  return (
    <Card title="Letters">
      {v.sent.map((l) => (
        <details key={l.id}>
          <summary>{l.title}, {l.on}</summary>
          <p className={styles.letter}>{l.body}</p>
          {l.unsure && <p className={styles.error}>We could not confirm that this email was accepted. Ask the owner whether it arrived.</p>}
          {l.mailedOn && <p className={styles.muted}>Mailed on paper {l.mailedOn}{l.tracking ? `, tracking ${l.tracking}` : ""}</p>}
          {send && (
            <>
              <button type="button" className={styles.secondary} onClick={() => print(l.body)}>Print it</button>
              <Ask title="Record that you mailed it" button="Save" onSend={(d) => send("mailed", { ...d, id: l.id })}>
                <DateIn name="on" label="Day it was mailed" max={v.today} />
                <label>Tracking number, if any<input name="tracking" maxLength={60} autoComplete="off" /></label>
              </Ask>
            </>
          )}
        </details>
      ))}
    </Card>
  );
}

function print(text: string) {
  const w = window.open("", "_blank");
  if (!w) return;
  w.document.title = "Letter";
  const pre = w.document.createElement("pre");
  pre.style.cssText = "white-space:pre-wrap;font:12pt/1.5 Georgia,serif;margin:0.75in";
  pre.textContent = text;
  w.document.body.appendChild(pre);
  w.print();
}

const History = ({ v }: { v: View }) => (v.events.length ? <Card title="What has happened"><ol>{v.events.map((e, i) => <li key={i} className={styles.pre}>{e.text}<br /><span className={styles.muted}>{e.who ? `${e.who}, ` : ""}{e.on}</span></li>)}</ol></Card> : null);

function HearingCard({ v, send }: { v: View; send: Send }) {
  const h = v.hearing;
  const [found, setFound] = useState<boolean | null>(null);
  if (!h || h.status === "draft") return null;
  const open = h.status === "set" && h.voting === "open" && (v.stage === "hearing" || v.stage === "heard");
  return (
    <Card title="The hearing">
      <p>{h.when}</p>
      {h.fine && <p>Fine to consider: {h.fine}</p>}
      {h.status === "set" && h.voting !== "closed" && h.url && (
        <div className={styles.actions}>
          <a className={styles.primary} href={h.url} target="_blank" rel="noreferrer" onClick={() => { if (v.role === "owner") void send("came"); }}>Join the hearing</a>
          {h.phone && <span className={styles.muted}>By phone: {h.phone}</span>}
        </div>
      )}
      {h.statement && v.role !== "owner" && <div><h3>The owner’s written statement</h3><p className={styles.letter}>{h.statement}</p></div>}
      {v.role === "owner" && h.status === "set" && (
        <Ask title={h.statement ? "Change your written statement" : "Write a statement instead of, or besides, attending"} button="Give it to the board" onSend={(d) => send("statement", d)}><Area name="text" label="Your statement" required rows={6} /></Ask>
      )}
      {v.role !== "owner" && h.votes.length > 0 && <ul>{h.votes.map((x) => <li key={x.name}>{x.name}: {x.found ? "it happened" : "it did not"}{h.fine && x.found ? (x.fine ? ", fine approved" : ", no fine") : ""}</li>)}</ul>}
      {v.role !== "owner" && h.status === "set" && h.voting === "before" && <p className={styles.muted}>{h.mayVote ? "Voting opens on this page ten minutes before the hearing." : "In your state a committee votes on this, not the board."}</p>}
      {open && h.mayVote && (
        <form className={styles.form} onSubmit={(e) => { e.preventDefault(); if (found !== null) void send("vote", { ...values(e.currentTarget), found }); }}>
          <p className={styles.muted}>Hear the owner first. {h.votes.length} of {h.deciders} have voted. More than half must agree.</p>
          <label>Your full name<input name="name" defaultValue={v.myName} required maxLength={100} autoComplete="name" /></label>
          <div className={styles.actions} role="group" aria-label="Did it happen?">
            <button type="button" aria-pressed={found === true} className={found === true ? styles.primary : styles.secondary} onClick={() => setFound(true)}>Yes, the rule was broken</button>
            <button type="button" aria-pressed={found === false} className={found === false ? styles.primary : styles.secondary} onClick={() => setFound(false)}>No</button>
          </div>
          {found && h.fine && (h.cured ? <p>It was fixed before the hearing, so no fine can be decided.</p> : <Tick name="fine">I also approve the fine of {h.fine}.</Tick>)}
          <button type="submit" className={styles.primary} disabled={found === null}>{h.voted ? "Change my vote" : "Cast my vote"}</button>
        </form>
      )}
    </Card>
  );
}

function Owner({ k, v, send }: { k: string; v: View; send: Send }) {
  const open = v.stage !== "closed";
  return (
    <>
      {v.offer?.open && (
        <Card title="The board’s offer">
          <p className={styles.pre}>{v.offer.terms}</p>
          <p>You would owe {v.offer.amount} in all, by {v.offer.due}.</p>
          <form className={styles.form} onSubmit={(e) => { e.preventDefault(); void send("accept", values(e.currentTarget)); }}>
            <label>Type your full name to accept<input name="name" required maxLength={100} autoComplete="name" /></label>
            <button type="submit" className={styles.primary}>Accept these terms</button>
          </form>
        </Card>
      )}
      {v.offer?.accepted && <Card title="You accepted the offer"><p className={styles.pre}>{v.offer.terms}</p><p>{v.offer.amount} in all, by {v.offer.due}.</p></Card>}
      <Matter v={v} />
      {open && (
        <Card title="Your answer">
          {!v.fixedOn && <><a className={styles.primary} href={`/violation/${encodeURIComponent(k)}/photo`}>It is fixed. Take a photo</a></>}
          {v.stage === "noticed" && !v.askedHearing && <Ask title="I want a hearing" button="Ask for a hearing" onSend={(d) => send("hearing", d)}><Area name="text" label="Anything the board should know first (optional)" /></Ask>}
          {v.askedHearing && <p>You asked for a hearing. The board will send you the time.</p>}
          {["noticed", "decided", "demand"].includes(v.stage) && !v.askedTime && <Ask title="I need more time" button="Ask for more time" onSend={(d) => send("time", d)}><DateIn name="due" label="I can be done by" min={v.today} /><Area name="text" label="Why (optional)" /></Ask>}
          {v.askedTime && <p>You asked for more time. The board will answer in writing.</p>}
          <Ask title="I disagree, or have something to say" button="Send to the board" onSend={(d) => send("say", d)}><Area name="text" label="Your message. It becomes part of the record both sides see." required rows={5} /></Ask>
        </Card>
      )}
      <HearingCard v={v} send={send} />
      <Noticed v={v} />
      <Account v={v} />
      <Photos k={k} v={v} />
      <Letters v={v} />
      <History v={v} />
    </>
  );
}

function Draft({ d, v, send }: { d: View["drafts"][number]; v: View; send: Send }) {
  const [edit, setEdit] = useState<string | null>(null);
  return (
    <section className={styles.card}>
      <h2>{d.title}</h2>
      <p className={styles.muted}>{v.ownerEmail ? `Goes to ${v.ownerEmail} when you approve.` : "There is no email for the owner, so you print and mail this one."}{d.needs > 1 ? ` ${d.approved} of ${d.needs} directors have approved.` : ""}{d.kind === "notice" ? " Approving also approves one reminder three days before the date." : ""}</p>
      {edit === null ? <p className={styles.letter}>{d.body}</p> : <label>Edit the letter<textarea rows={18} value={edit} onChange={(e) => setEdit(e.target.value)} /></label>}
      <div className={styles.actions}>
        {edit === null ? (
          <>
            <button type="button" className={styles.primary} disabled={d.mine && d.needs > d.approved} onClick={() => void send("approve", { id: d.id })}>{d.mine && d.needs > d.approved ? "You approved this" : d.needs > d.approved + 1 ? "Approve" : v.ownerEmail ? "Approve and send" : "Approve"}</button>
            <button type="button" className={styles.secondary} onClick={() => setEdit(d.body)}>Edit</button>
            {!["notice", "decision"].includes(d.kind) && <button type="button" className={styles.secondary} onClick={() => void send("drop", { id: d.id })}>Discard</button>}
          </>
        ) : (
          <>
            <button type="button" className={styles.primary} onClick={async () => { if (await send("save", { id: d.id, text: edit })) setEdit(null); }}>Save</button>
            <button type="button" className={styles.secondary} onClick={() => setEdit(null)}>Cancel</button>
          </>
        )}
      </div>
    </section>
  );
}

function SetHearing({ v, send }: { v: View; send: Send }) {
  const r = v.rules;
  const [amount, setAmount] = useState(r?.fine ?? "");
  if (!r) return null;
  return (
    <Ask title={v.stage === "hearing" ? "Move the hearing" : "Set a hearing"} button="Write the hearing notice" onSend={(d) => {
      const at = new Date(String(d.at));
      return send("hearing", { ...d, at: Number.isNaN(at.getTime()) ? "" : at.toISOString(), tz: Intl.DateTimeFormat().resolvedOptions().timeZone });
    }}>
      <label>Date and time, at least {r.noticeDays} days from now<input type="datetime-local" name="at" required /></label>
      <p className={styles.muted}>{r.stated ? `Your state sets this notice period${r.law ? ` (${r.law})` : ""}.` : r.law ? `${r.law} requires notice and a chance to be heard, without a number of days. We use ${r.noticeDays}.` : `We found no state law on this for your community, so your governing documents decide. We use ${r.noticeDays} days.`} The meeting is online, and we make the room.</p>
      <label>Fine to consider (leave empty for none)<input name="amount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="50" autoComplete="off" /></label>
      {amount && (
        <>
          {(r.daily || r.weekly) && <label>How it is charged<select name="per" defaultValue="once"><option value="once">One time</option>{r.daily && <option value="day">For each day it continues</option>}{r.weekly && <option value="week">For each 7 days it continues</option>}</select></label>}
          <Tick name="scheduleOk" required>This amount is in the fine schedule the owners already have.</Tick>
          {r.safety && <Tick name="safety">The board made a written health or safety finding in an open meeting that allows more than the usual limit.</Tick>}
        </>
      )}
      {r.committee && (
        <>
          <label>Committee members’ emails, at least three<textarea name="committee" rows={3} required /></label>
          <Tick name="committeeOk" required>None of them is an officer, director or employee of the association, or a close relative of one.</Tick>
        </>
      )}
      {r.notes.length > 0 && <ul className={styles.muted}>{r.notes.map((n: string) => <li key={n}>{n}</li>)}</ul>}
      {r.paper && <p>Your state also asks for this notice on paper, by hand or by certified mail. After you approve it, print it and mail it the same day.</p>}
    </Ask>
  );
}

const AskNeighbors = ({ v, send }: { v: View; send: Send }) => (
  <Ask title={v.sensed ? "Ask neighbors to record when they notice it" : "Ask neighbors for a photo"} button={v.sensed ? "Send them the link" : "Send them the camera link"} onSend={(d) => send("neighbors", d)}>
    <label>Their emails<textarea name="emails" rows={2} required /></label>
    <p className={styles.muted}>{v.sensed ? "Each gets a page with one button. We do not tell the owner who they are." : "Each gets a link that opens the camera. We do not tell the owner who they are."}</p>
  </Ask>
);

function Board({ k, v, send }: { k: string; v: View; send: Send }) {
  const live = v.stage !== "closed" && v.stage !== "draft";
  const before = v.stage === "noticed" || v.stage === "hearing";
  return (
    <>
      {v.drafts.map((d) => <Draft key={d.id} d={d} v={v} send={send} />)}
      {live && v.fixedPhoto && !v.fixedOn && (
        <Card title="Is it fixed?">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={styles.photo} src={`/api/fretgone/violation/photo?key=${encodeURIComponent(k)}&id=${v.fixedPhoto}`} alt="What the owner sent" />
          <p>{v.photos.find((p) => p.id === v.fixedPhoto)?.reading}</p>
          <div className={styles.actions}>
            <button type="button" className={styles.primary} onClick={async () => { if (await send("fixed", { on: v.today })) await send("close"); }}>Yes, write the closing letter</button>
            <a className={styles.secondary} href={`/violation/${encodeURIComponent(k)}/photo`}>Check it myself with a photo</a>
          </div>
          <Ask title="Not yet" button="Write the answer" onSend={(d) => send("not_fixed", d)}><Area name="text" label="What is still missing" required /></Ask>
        </Card>
      )}
      {live && v.askedTime && (
        <Card title={`The owner asks for time until ${v.askedTime}`}>
          <button type="button" className={styles.primary} onClick={() => void send("more_time", { due: v.askedTimeOn })}>Agree, write the letter</button>
          <Ask title="Another date" button="Write the letter" onSend={(d) => send("more_time", d)}><DateIn name="due" label="New date" min={v.today} /></Ask>
          <Ask title="Keep the date" button="Write the answer" onSend={(d) => send("no_more_time", d)}><Area name="text" label="Why (optional)" /></Ask>
        </Card>
      )}
      {v.stage !== "closed" && <Noticed v={v} send={send} />}
      {v.stage === "draft" && <Card title="Before you send it"><AskNeighbors v={v} send={send} /></Card>}
      <HearingCard v={v} send={send} />
      {v.stage === "decided" && v.account?.owed || v.stage === "demand" ? (
        <Card title="Next">
          <Ask title="Offer to settle" button="Write the offer" onSend={(d) => send("settlement", d)}>
            <Area name="terms" label="What the owner does (for example: ends the short-term rental and removes the listing)" required />
            <label>Amount they pay in all from here<input name="amount" inputMode="decimal" required placeholder="0" autoComplete="off" /></label>
            <DateIn name="due" label="By" min={v.today} />
          </Ask>
          {v.stage === "decided" && <button type="button" className={styles.secondary} onClick={() => void send("demand")}>Write a final request</button>}
        </Card>
      ) : null}
      {v.offer && <Card title={v.offer.accepted ? `Settled with ${v.offer.accepted}` : "Your offer"}><p className={styles.pre}>{v.offer.terms}</p><p>{v.offer.amount} by {v.offer.due}{v.offer.accepted || v.offer.open ? "" : ". The offer has ended."}</p></Card>}
      <Account v={v} />
      {live && v.account?.owed && <Card title="Money received"><Ask title="Record a payment" button="Save" onSend={(d) => send("money", d)}><label>Amount<input name="amount" inputMode="decimal" required autoComplete="off" /></label><DateIn name="on" label="Received on" max={v.today} /></Ask></Card>}
      {v.court && (
        <Card title="If you go to court">
          <p>{v.court.text}</p>
          {v.court.forms && <CourtForms forms={[{ file: "sc100.pdf", name: "SC-100-claim.pdf", title: "SC-100, plaintiff’s claim", values: v.court.forms }]} blanks={["The owner’s full address, if it is not already there", "The phone, and the name and title of the person who appears", "Whether the association filed more than 12 small claims in the last 12 months", "The signature and date"]} />}
          {!v.court.forms && v.court.owed && !v.court.lawyer && <details><summary>Facts to copy onto the claim form</summary><p className={styles.letter}>{v.court.facts}</p><button type="button" className={styles.secondary} onClick={() => print(v.court?.facts ?? "")}>Print it</button></details>}
          <p>To have a judge order it to stop, or where a lawyer is required, give your lawyer the full record. It holds every letter, date, photo, vote and payment. We do not write the lawsuit.</p>
          <a className={styles.secondary} href={`/violation/${encodeURIComponent(k)}/record`}>Open the full record</a>
        </Card>
      )}
      {live && (
        <Card title="What you can do">
          {before && <SetHearing v={v} send={send} />}
          <a className={styles.secondary} href={`/violation/${encodeURIComponent(k)}/photo`}>Add a photo or screenshot</a>
          <AskNeighbors v={v} send={send} />
          <Ask title="Write to the owner" button="Write the letter" onSend={(d) => send("reply", d)}><Area name="text" label="Your message" required rows={5} /></Ask>
          {before && !v.askedTime && <Ask title="Give more time" button="Write the letter" onSend={(d) => send("more_time", d)}><DateIn name="due" label="New date" min={v.today} /></Ask>}
          {!v.fixedOn && <Ask title="It is fixed" button="Save the date" onSend={(d) => send("fixed", d)}><DateIn name="on" label="Day it was fixed" max={v.today} /></Ask>}
          <Ask title="Close the matter" button="Write the closing letter" onSend={(d) => send("close", d)}><Area name="text" label="Reason (optional)" /></Ask>
        </Card>
      )}
      <Photos k={k} v={v} send={send} />
      <Letters v={v} send={send} />
      <Card title="Directors on this">
        <ul>{v.directors.map((d) => <li key={d}>{d}</li>)}</ul>
        {v.stage !== "closed" && <Ask title="Add a director" button="Add" onSend={(d) => send("director", d)}><label>Email<input type="email" name="email" required /></label></Ask>}
        <p className={styles.muted}>Do not change a gate code, cut off a service or post a name to put pressure on an owner. It can turn a strong case into a claim against the association.</p>
      </Card>
      <History v={v} />
    </>
  );
}
