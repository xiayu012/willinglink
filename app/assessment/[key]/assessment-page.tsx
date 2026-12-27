"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, type ReactNode, useEffect, useState } from "react";
import styles from "@/app/violation/[key]/violation.module.css";
import type { View } from "@/lib/fretgone/assessment/view";

type Send = (action: string, data?: Record<string, unknown>) => Promise<boolean>;
type BoardView = NonNullable<View["board"]>;
type OwnerView = NonNullable<View["owner"]>;
const values = (f: HTMLFormElement) => Object.fromEntries([...new FormData(f)].map(([k, v]) => [k, v === "on" ? true : v]));

export function AssessmentPage({ k, v }: { k: string; v: View }) {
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
      const res = await fetch("/api/fretgone/assessment/act", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...data, key: k, action }) });
      const x = (await res.json().catch(() => ({}))) as { error?: string; waiting?: number; sent?: boolean; paper?: number; voted?: boolean };
      if (!res.ok) throw new Error(x.error || "Please try again.");
      setSaid(x.waiting ? `Your approval is in. ${x.waiting} more needed.` : x.paper ? `Sent. ${x.paper} without an email: print and mail those today, under Letters.` : x.sent ? "Sent." : x.voted ? "Your vote is counted." : "Saved.");
      router.refresh();
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please try again.");
      return false;
    } finally {
      setBusy(false);
    }
  };
  // 会上大家在投票：每 20 秒看一眼。
  const live = v.voting && Boolean(v.meeting?.over);
  useEffect(() => {
    if (!live) return;
    const t = setInterval(() => router.refresh(), 20_000);
    return () => clearInterval(t);
  }, [live, router]);
  return (
    <main className={styles.page}>
      <h1>{v.motion ? `${v.hoa}: ${v.motion.title.toLowerCase()}` : v.dues ? `${v.hoa}: monthly dues` : v.board ? v.project : `${v.hoa}: ${v.emergency ? "emergency special assessment" : v.loan ? "association loan" : "special assessment"}`}</h1>
      <p className={styles.next}>{v.board ? v.board.next : v.owner ? ownerLine(v, v.owner) : ""}</p>
      <p role="status" aria-live="polite" className={styles.muted}>{said}</p>
      {error && <p role="alert" className={styles.error}>{error}</p>}
      <fieldset disabled={busy} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
        {v.board ? <Board v={v} b={v.board} send={send} /> : v.owner ? <Owner v={v} o={v.owner} send={send} /> : null}
      </fieldset>
      <p className={styles.muted}>This link is yours alone, so do not forward it. The association decides here. This page is only the tool it uses, and it is not legal advice.</p>
    </main>
  );
}

function ownerLine(v: View, o: OwnerView) {
  if (v.motion) return v.result || !v.voting ? (v.stage === "voting" ? "The result is on its way." : "This is closed.") : v.secret ? `The meeting is on ${v.meeting?.when}.` : o.vote?.counted ? "Your home’s vote is in." : "Your home has not voted yet.";
  if (v.dues?.settled) return `Dues are ${o.share} a month for your home from ${v.dues.from}.`;
  if (v.dues && (v.stage === "failed" || v.stage === "closed" || (v.result && !v.result.passed))) return "Dues stay as they are.";
  if (v.dues && !v.voting) return "The result is on its way. Dues stay as they are until then.";
  if (v.stage === "closed") return "This is closed.";
  if (v.stage === "failed" || (v.result && !v.result.passed)) return "It did not pass. You owe nothing for this.";
  if (o.levied && o.loan && o.owes && !o.overdue) return `Your home pays ${o.loan.monthly} a month.${o.loan.next ? ` The next payment is due ${o.loan.next}.` : ""}`;
  if (o.levied) return !o.owes ? "Your home has paid in full. Thank you." : o.overdue ? `${o.overdue} is past due.` : `Your home owes ${o.balance}. The dates are below.`;
  if (v.voting && v.mode !== "board" && !v.secret) return o.vote?.counted ? "Your home’s vote is in." : "Your home has not voted yet.";
  if (v.voting) return `The meeting is on ${v.meeting?.when}. ${v.dues ? "Dues stay as they are until then." : "Nothing is owed yet."}`;
  return "The result is on its way. Nothing is owed yet.";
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
const DateIn = ({ name, label, max, min, value }: { name: string; label: string; max?: string; min?: string; value?: string }) => <label>{label}<input type="date" name={name} required max={max} min={min} defaultValue={value ?? max} /></label>;
const Money = ({ name, label }: { name: string; label: string }) => <label>{label}<input name={name} inputMode="decimal" required autoComplete="off" /></label>;
const Tick = ({ name, children }: { name: string; children: ReactNode }) => <label className={styles.check}><input type="checkbox" name={name} required /><span>{children}</span></label>;

/** 打印：每一份一页。 */
function print(texts: string[]) {
  const w = window.open("", "_blank");
  if (!w) return;
  w.document.title = "Special assessment";
  for (const t of texts) {
    const pre = w.document.createElement("pre");
    pre.style.cssText = "white-space:pre-wrap;font:12pt/1.5 Georgia,serif;margin:0.75in;break-after:page";
    pre.textContent = t;
    w.document.body.appendChild(pre);
  }
  w.print();
}

function About({ v }: { v: View }) {
  if (v.motion) return (
    <Card title={v.motion.title}>
      {v.motion.text && <p className={styles.pre}>{v.motion.text}</p>}
      {v.motion.candidates.length > 0 && <p>Candidates: {v.motion.candidates.join(", ")}.</p>}
      {v.reason && <p>{v.reason}</p>}
      {v.threshold.map((t) => <p key={t}>{t}</p>)}
      {v.meeting && v.voting && (
        <>
          <p>Meeting: {v.meeting.when}{v.meeting.phone ? `. By phone: ${v.meeting.phone}` : ""}</p>
          {v.meeting.url && <div className={styles.actions}><a className={styles.secondary} href={v.meeting.url} target="_blank" rel="noreferrer">Join the meeting</a></div>}
        </>
      )}
      {v.count && (v.voting || v.result) && <p><strong>{v.result ? "The count" : "So far"}: {v.count.text}.</strong></p>}
      {v.result && !v.count && v.result.text && <p><strong>{v.result.text}</strong></p>}
    </Card>
  );
  return (
    <Card title={v.dues ? "The proposal" : v.board ? "The numbers" : v.project}>
      {v.reason && <p>{v.reason}</p>}
      {v.dues ? <><p>{v.dues.monthly} a month from {v.dues.from}.{v.dues.now && ` Before that: ${v.dues.now}.`}</p>{v.dues.lines && <p className={styles.pre}>{v.dues.lines}</p>}</> : <p>Cost: {v.total}.{v.reserves ? ` From reserves: ${v.reserves}. From owners: ${v.raise}.` : ""}</p>}
      {v.loan && (
        <>
          <p>The association borrows {v.stage === "levied" || v.stage === "closed" ? "" : "up to "}{v.loan.amount} at {v.stage === "levied" || v.stage === "closed" ? "" : "up to "}{v.loan.rate} a year for {v.loan.term}. All homes together repay about {v.loan.monthly} a month, {v.loan.total} in all. {v.loan.interest} of that is interest.</p>
          {v.loan.spend && <p className={styles.pre}>How the money will be spent: {v.loan.spend}</p>}
        </>
      )}
      {v.threshold.map((t) => <p key={t}>{t}</p>)}
      {v.meeting && v.voting && (
        <>
          <p>Meeting: {v.meeting.when}{v.meeting.phone ? `. By phone: ${v.meeting.phone}` : ""}</p>
          {v.meeting.url && <div className={styles.actions}><a className={styles.secondary} href={v.meeting.url} target="_blank" rel="noreferrer">Join the meeting</a></div>}
        </>
      )}
      {v.count && (v.voting || v.result) && <p><strong>{v.result ? "The count" : "So far"}: {v.count.text}.</strong></p>}
      {v.result && !v.count && v.result.text && <p><strong>The count: {v.result.text}.</strong></p>}
    </Card>
  );
}

function Owner({ v, o, send }: { v: View; o: OwnerView; send: Send }) {
  const mayVote = v.voting && v.mode !== "board" && !v.secret && !(o.vote && ["paper", "meeting"].includes(o.vote.method));
  const [yes, setYes] = useState(o.vote ? (o.vote.yes ? "yes" : "no") : "");
  const said = v.mode === "reject" ? { yes: "Let it stand", no: "Reject it" } : { yes: "Approve", no: "Do not approve" };
  const dead = v.stage === "failed" || (v.stage === "closed" && !v.dues?.settled) || (v.result && !v.result.passed);
  return (
    <>
      {mayVote && (
        <Card title={v.online ? "Your vote" : "How your home will vote"}>
          {!v.online && <p>The vote that counts is your signed ballot, or your vote at the meeting. Telling the board here helps it plan.</p>}
          <form className={styles.form} onSubmit={(e) => { e.preventDefault(); void send("vote", { ...values(e.currentTarget), yes }); }}>
            <div className={styles.actions} role="group" aria-label="Your vote">
              {(["yes", "no"] as const).map((x) => <button key={x} type="button" aria-pressed={yes === x} className={yes === x ? styles.primary : styles.secondary} onClick={() => setYes(x)}>{said[x]}</button>)}
            </div>
            <label>{v.online ? "Type your full name to sign" : "Your full name"}<input name="name" required maxLength={100} autoComplete="name" defaultValue={o.name} /></label>
            <Area name="text" label="Anything the board should know (optional)" rows={2} />
            <button type="submit" className={styles.primary} disabled={!yes}>{o.vote ? "Change it" : v.online ? "Cast my home’s vote" : "Tell the board"}</button>
          </form>
          <p className={styles.muted}>One vote per home. The board sees how each home votes. Other owners see only the totals.</p>
          {o.ballot && <button type="button" className={styles.secondary} onClick={() => print([o.ballot])}>Print the ballot to sign</button>}
        </Card>
      )}
      {v.voting && o.vote && !mayVote && <Card title="Your vote"><p>The board has recorded your home’s vote: {o.vote.yes ? said.yes.toLowerCase() : said.no.toLowerCase()}.</p></Card>}
      {v.motion && v.voting && o.ballot && !mayVote && <Card title="Your ballot"><button type="button" className={styles.secondary} onClick={() => print([o.ballot])}>Print the ballot to sign</button></Card>}
      {!dead && !v.dues && !v.motion && (
        <Card title={o.levied ? "Your account" : "Your home’s share"}>
          {o.loan ? (
            <>
              <p>{o.unit ? `${o.unit}: ` : ""}<strong>{o.loan.monthly} a month</strong> for {o.loan.term}{o.levied ? "" : ", if it goes ahead"}</p>
              <p>First payment {o.loan.first}, last {o.loan.last}. That is {o.share} in all: {o.loan.work} for the work and {o.loan.interest} in interest.</p>
            </>
          ) : <p>{o.unit ? `${o.unit}: ` : ""}<strong>{o.share}</strong>{o.levied ? "" : " if it goes ahead"}</p>}
          <div className={styles.money}>
            {o.loan && o.levied && <div><span>Paid so far</span><span>{o.loan.paid}</span></div>}
            {!o.loan && o.lines.map((l) => <div key={l.due}><span>Due {l.due}</span><span>{l.paid ? "Paid" : l.open !== l.amount && o.levied ? `${l.open} of ${l.amount} left` : l.amount}</span></div>)}
            {o.levied && <div className={styles.total}><span>Still to pay</span><span>{o.balance}</span></div>}
          </div>
          {v.howToPay && <p>How to pay: {v.howToPay}</p>}
          {o.plan && <p className={styles.pre}>Your payment plan, until {o.plan.until}: {o.plan.text}</p>}
          {o.levied && o.owes && (
            <>
              <Ask title="Ask for a payment plan" button="Send to the board" onSend={(d) => send("ask_plan", d)}><Area name="text" label="What you can pay, and when" required /></Ask>
              <Ask title="I have paid" button="Tell the board" onSend={(d) => send("paid", d)}><Money name="amount" label="Amount" /><DateIn name="on" label="Paid on" max={v.today} /><label>Check or confirmation number (optional)<input name="text" maxLength={200} autoComplete="off" /></label></Ask>
            </>
          )}
        </Card>
      )}
      {!dead && v.dues && <Card title="Your home"><p>{o.unit ? `${o.unit}: ` : ""}<strong>{o.share} a month</strong>{v.dues.settled ? ` from ${v.dues.from}` : ` from ${v.dues.from}, if it goes ahead`}</p>{v.howToPay && <p>How to pay: {v.howToPay}</p>}</Card>}
      <About v={v} />
      {(v.stage !== "closed" || o.talk.length > 0) && (
        <Card title="You and the board">
          {o.talk.map((t, i) => <div key={i}><p className={styles.pre}>{t.text}</p><p className={styles.muted}>{t.mine ? "You" : "The board"}, {t.on}</p></div>)}
          {v.stage !== "closed" && <Ask title="Ask a question, or say why you disagree" button="Send to the board" onSend={(d) => send("say", d)}><Area name="text" label="Your message" required rows={5} /></Ask>}
        </Card>
      )}
      {o.letters.length > 0 && <Card title="Letters">{o.letters.map((l) => <details key={l.id}><summary>{l.subject}</summary><p className={styles.muted}>{l.on}</p><p className={styles.letter}>{l.body}</p></details>)}</Card>}
    </>
  );
}

function Draft({ d, v, b, send }: { d: BoardView["drafts"][number]; v: View; b: BoardView; send: Send }) {
  const [edit, setEdit] = useState<string | null>(null);
  const people = b.homes.reduce((a, h) => a + h.mails.length, 0);
  const money = d.kind === "levy" || d.kind === "emergency";
  return (
    <section className={styles.card}>
      <h2>{d.title}</h2>
      <p className={styles.muted}>Goes to {people} owner{people === 1 ? "" : "s"}. Under this text each one also gets {v.motion ? "their own link" : v.dues ? "their own amount and link" : "their own share, dates and link"}.{money ? ` It needs ${d.needs} of ${b.directors.length} director${b.directors.length === 1 ? "" : "s"}: ${d.approved} so far. Your approval is your vote as a director, ${v.motion ? "and with a majority the result goes to every home." : v.dues ? "and with a majority the new dues are adopted." : "and it also approves the reminders before and after each payment date."}` : d.kind === "notice" && v.mode !== "board" && !v.secret ? " Approving also approves one reminder to homes that have not voted." : ""}</p>
      {edit === null ? <p className={styles.letter}>{d.body}</p> : <label>Edit the letter<textarea rows={18} value={edit} onChange={(e) => setEdit(e.target.value)} /></label>}
      <div className={styles.actions}>
        {edit === null ? (
          <>
            <button type="button" className={styles.primary} disabled={d.mine && d.needs > d.approved} onClick={() => void send("approve", { id: d.id })}>{d.mine && d.needs > d.approved ? "You approved this" : d.needs > d.approved + 1 ? "Approve" : "Approve and send"}</button>
            <button type="button" className={styles.secondary} onClick={() => setEdit(d.body)}>Edit</button>
            {["withdrawn", "final"].includes(d.kind) && <button type="button" className={styles.secondary} onClick={() => void send("drop", { id: d.id })}>Discard</button>}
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

const Pick = ({ b, only }: { b: BoardView; only?: (h: BoardView["homes"][number]) => boolean }) => <label>Home<select name="home" required defaultValue=""><option value="" disabled>Choose the home</option>{b.homes.filter(only ?? (() => true)).map((h) => <option key={h.home} value={h.home}>{h.unit}</option>)}</select></label>;

function CloseVote({ v, b, send }: { v: View; b: BoardView; send: Send }) {
  if (!v.meeting?.over) return <p className={styles.muted}>You can close it after the meeting on {v.meeting?.when}.</p>;
  if (v.motion?.elect) return (
    <form className={styles.form} onSubmit={(e) => { e.preventDefault(); void send("close", values(e.currentTarget)); }}>
      {v.motion.candidates.map((n, i) => <Money key={n} name={`c${i}`} label={`Votes for ${n}`} />)}
      <Tick name="signed">{v.motion.secretLaw ? "Our independent inspector of elections counted these ballots." : "These are the signed ballots and the votes at the meeting."}</Tick>
      <button type="submit" className={styles.primary}>Enter the result</button>
    </form>
  );
  if (v.motion?.open && !v.secret) return (
    <div className={styles.actions}>
      <button type="button" className={styles.primary} onClick={() => void send("close", { adopted: "yes" })}>It carried: write the letter</button>
      <button type="button" className={styles.secondary} onClick={() => void send("close", { adopted: "no" })}>It did not</button>
    </div>
  );
  if (v.mode === "board") return (
    <div className={styles.actions}>
      <button type="button" className={styles.primary} onClick={() => void send("close", { adopted: "yes" })}>The board adopted it</button>
      <button type="button" className={styles.secondary} onClick={() => void send("close", { adopted: "no" })}>It did not</button>
    </div>
  );
  if (v.secret) return (
    <form className={styles.form} onSubmit={(e) => { e.preventDefault(); void send("close", values(e.currentTarget)); }}>
      <Money name="yes" label="Ballots for" /><Money name="no" label="Ballots against" />
      {v.motion?.open && <label>Did it carry<select name="adopted" required defaultValue=""><option value="" disabled>Choose</option><option value="yes">It carried</option><option value="no">It did not</option></select></label>}
      <Tick name="signed">Our independent inspector of elections counted these ballots.</Tick>
      <button type="submit" className={styles.primary}>Enter the result</button>
    </form>
  );
  return <button type="button" className={styles.primary} onClick={() => void send("close")}>Close the vote and write the letter</button>;
}

function Board({ v, b, send }: { v: View; b: BoardView; send: Send }) {
  const [all, setAll] = useState(false);
  const levied = !v.dues && (v.stage === "levied" || v.stage === "closed" && b.homes.some((h) => h.paid !== "$0"));
  const waiting = b.talk.filter((t) => !t.answered);
  const shown = all ? b.homes : b.homes.slice(0, 12);
  const votes = v.voting && v.mode !== "board" && !v.secret;
  const unsent = b.homes.flatMap((h) => h.mails.filter((m) => !m.email).map((m) => ({ ...m, unit: h.unit })));
  return (
    <>
      {b.drafts.map((d) => <Draft key={d.id} d={d} v={v} b={b} send={send} />)}
      {waiting.length > 0 && (
        <Card title="Owners who wrote">
          {waiting.map((t) => (
            <div key={t.id}>
              <p className={styles.pre}><strong>{t.from}</strong>{t.kind === "ask_plan" ? " asks for a payment plan: " : ": "}{t.text}</p>
              <p className={styles.muted}>{t.on}</p>
              {v.stage !== "closed" && v.stage !== "draft" && <Ask title="Answer" button="Send the answer" onSend={(d) => send("answer", { ...d, id: t.person })}><Area name="text" label="Your answer" required /></Ask>}
              {t.kind === "ask_plan" && v.stage === "levied" && <Ask title="Agree to a plan" button="Agree and tell them" onSend={(d) => send("plan", { ...d, home: t.home })}><Area name="text" label="The plan, for example $100 on the first of each month" required /><DateIn name="until" label="Runs until" min={v.today} /></Ask>}
            </div>
          ))}
        </Card>
      )}
      <About v={v} />
      {v.voting && <Card title={v.mode === "board" ? "After the meeting" : "Close the vote"}><CloseVote v={v} b={b} send={send} /></Card>}
      <Card title={levied ? "Payments" : votes ? "Votes" : "Homes"}>
        {levied && <p>Collected {b.collected}. Still out {b.outstanding}.{b.lateCount ? ` ${b.lateCount} past due.` : ""}</p>}
        <div className={styles.money}>
          {shown.map((h) => <div key={h.home}><span>{h.unit}</span><span>{levied ? (h.owes ? (h.late ? `${h.late} past due${h.plan ? ", on a plan" : ""}` : v.loan ? `Up to date${h.plan ? ", on a plan" : ""}` : `${h.balance} to pay${h.plan ? ", on a plan" : ""}`) : "Paid") : votes ? (h.vote?.counted ? (h.vote.yes ? "For" : "Against") : h.vote ? `Plans ${h.vote.yes ? "for" : "against"}` : "Not yet") : h.share}</span></div>)}
        </div>
        {b.homes.length > 12 && <button type="button" className={styles.secondary} onClick={() => setAll(!all)}>{all ? "Show fewer" : `Show all ${b.homes.length}`}</button>}
        {votes && (
          <Ask title="Record a paper ballot or a vote at the meeting" button="Save the vote" onSend={(d) => send("vote", d)}>
            <Pick b={b} />
            <label>Vote<select name="yes" required defaultValue=""><option value="" disabled>Choose</option><option value="yes">{v.mode === "reject" ? "Lets it stand" : "For"}</option><option value="no">{v.mode === "reject" ? "Rejects it" : "Against"}</option><option value="clear">Remove the vote we entered</option></select></label>
            <label>How<select name="method" defaultValue="paper"><option value="paper">Signed ballot</option><option value="meeting">At the meeting</option></select></label>
            <Tick name="signed">We have the signed ballot, or they voted at the meeting.</Tick>
          </Ask>
        )}
        {v.stage === "levied" && (
          <>
            {(v.loan || b.installments > 1) && (
              <Ask title="Record what is due so far, for every home that paid" button="Save" onSend={(d) => send("month", { except: b.homes.filter((h) => d[`no:${h.home}`]).map((h) => h.home) })}>
                <p>Tick the homes that have not paid. Every other home is recorded as paid up to today.</p>
                {b.homes.filter((h) => h.owes).map((h) => <label key={h.home} className={styles.check}><input type="checkbox" name={`no:${h.home}`} /><span>{h.unit}</span></label>)}
              </Ask>
            )}
            <Ask title="Record a payment" button="Save" onSend={(d) => send("money", d)}><Pick b={b} only={(h) => h.owes} /><Money name="amount" label="Amount" /><DateIn name="on" label="Received on" max={v.today} /><label>Note, such as the check number (optional)<input name="note" maxLength={200} autoComplete="off" /></label></Ask>
            <Ask title="Take back a payment entered by mistake" button="Take it back" onSend={(d) => send("undo", d)}><Pick b={b} only={(h) => h.paid !== "$0"} /></Ask>
          </>
        )}
        {unsent.length > 0 && v.stage !== "closed" && (
          <Ask title={`${unsent.length} without an email. Add one`} button="Save" onSend={(d) => send("contact", d)}>
            <label>Owner<select name="id" required defaultValue=""><option value="" disabled>Choose</option>{unsent.map((m) => <option key={m.id} value={m.id}>{m.unit}{m.name ? `, ${m.name}` : ""}</option>)}</select></label>
            <label>Email<input type="email" name="email" required /></label>
          </Ask>
        )}
      </Card>
      {b.sent.length > 0 && (
        <Card title="Letters">
          {b.sent.map((l) => (
            <details key={l.id} open={l.paper.length > 0 || l.trouble.length > 0 || undefined}>
              <summary>{l.title}, {l.on}</summary>
              <p>{l.sent} emailed.{l.waiting ? ` ${l.waiting} still going out.` : ""}{l.paper.length ? ` ${l.paper.length} on paper.` : ""}</p>
              {l.trouble.length > 0 && <p className={styles.error}>Not confirmed: {l.trouble.join(", ")}. Ask whether it arrived.</p>}
              <div className={styles.actions}>
                {l.paper.length > 0 && <button type="button" className={styles.primary} onClick={() => print(l.paper)}>{l.paper.length === 1 ? "Print the letter to mail" : `Print the ${l.paper.length} letters to mail`}</button>}
                <button type="button" className={styles.secondary} onClick={() => print([`${l.title}\n${v.hoa}: ${v.project}\n\nWho was told, and when (Pacific time)\n\n${l.proof.join("\n")}`])}>Print the list of who was told</button>
              </div>
            </details>
          ))}
        </Card>
      )}
      {v.dues && ["failed", "closed"].includes(v.stage) && (
        <Card title={v.dues.settled ? "From here on" : "Next"}>
          <p>{v.dues.settled ? "This amount applies to every home until owners settle on another one. If a home does not pay, start with a reminder." : "Dues stay as they are. You can ask every home again, with other amounts."}</p>
          <div className={styles.actions}>{v.dues.settled && <a className={styles.secondary} href="/#board-dues-notice-preview">Remind an owner about unpaid dues</a>}<a className={styles.secondary} href="/set-dues">Ask every home again</a></div>
        </Card>
      )}
      <Card title="The rules we follow here"><ul>{b.notes.map((n) => <li key={n}>{n}</li>)}</ul></Card>
      {["draft", "voting", "levied"].includes(v.stage) && (
        <Card title="What you can do">
          {!v.emergency && (v.stage === "draft" || v.voting) && (
            <Ask title={v.voting ? "Move the meeting and tell everyone again" : "Change the meeting"} button="Save and write the notice" onSend={(d) => { const at = new Date(String(d.at)); return send("meeting", { at: Number.isNaN(at.getTime()) ? "" : at.toISOString(), tz: Intl.DateTimeFormat().resolvedOptions().timeZone }); }}>
              <label>Date and time, {b.noticeMin} to {b.noticeMax} days from now<input type="datetime-local" name="at" required /></label>
            </Ask>
          )}
          {v.stage !== "levied" && !v.motion && <Ask title={v.dues ? "Change the start date" : "Change the payment dates"} button="Save" onSend={(d) => send("dates", d)}><DateIn name="dueOn" label={v.dues ? "New dues start" : "First payment due"} value={b.dueOn} min={v.today} />{!v.dues && !v.loan && <label>Monthly payments<input type="number" name="installments" min={1} max={60} defaultValue={b.installments} required /></label>}</Ask>}
          {b.mayTerms && <Ask title={v.stage === "draft" ? "Change the loan’s terms" : "Enter the lender’s final terms"} button="Save" onSend={(d) => send("terms", d)}><label>Interest rate, percent a year<input name="rate" inputMode="decimal" required autoComplete="off" defaultValue={b.rate} /></label><label>Years to repay<input name="years" inputMode="decimal" required autoComplete="off" defaultValue={b.years} /></label></Ask>}
          {["voting", "levied"].includes(v.stage) && <Ask title="A home has a new owner" button="Save" onSend={(d) => send("sold", d)}><Pick b={b} /><label>New owner’s name<input name="name" required maxLength={100} autoComplete="off" /></label><label>Email (optional)<input type="email" name="email" autoComplete="off" /></label><p>What the home owes stays with the home. The old owner’s link stops working.</p></Ask>}
          {b.mayEmergency && <Ask title="It cannot wait for the vote" button="Write the emergency notice" onSend={(d) => send("emergency", d)}><p>{b.emergencyRule}</p><Area name="text" label="Why it cannot wait, and why it was not foreseen. Name the professional who said so." required rows={5} /><Tick name="sure">This is true, and we will use the money only for this.</Tick></Ask>}
          {v.stage === "voting" && <Ask title="Withdraw it" button="Write the letter" onSend={(d) => send("withdraw", d)}><Area name="text" label="What happens next (optional)" /></Ask>}
          {v.stage === "levied" && <Ask title="The work is done" button="Write the closing letter" onSend={(d) => send("final", d)}><Money name="spent" label="What it cost in the end" /><Area name="leftUse" label="If money is left, what happens to it" /></Ask>}
          <Ask title="Add a director" button="Add" onSend={(d) => send("director", d)}><label>Email<input type="email" name="email" required /></label></Ask>
          <p className={styles.muted}>Directors here: {b.directors.join(", ")}</p>
        </Card>
      )}
      {b.events.length > 0 && <Card title="What has happened"><ol>{b.events.map((e, i) => <li key={i}>{e.text}<br /><span className={styles.muted}>{e.on}</span></li>)}</ol></Card>}
    </>
  );
}
