"use client";

import { type FormEvent, useState } from "react";
import type { BoardView } from "@/lib/fretgone/owner-survey/view";
import styles from "../../violation/[key]/violation.module.css";
import type { Send } from "./survey-page";

type AdoptView = NonNullable<BoardView["adopt"]>;
const read = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); return Object.fromEntries(new FormData(e.currentTarget)); };

/** 没有邮箱的户：一户一页，带它自己的链接，贴门上或当面给。 */
export function Slips({ texts }: { texts: string[] }) {
  const print = () => {
    const w = window.open("", "_blank");
    if (!w) return;
    w.document.title = "Notes for homes without an email";
    for (const x of texts) {
      const pre = w.document.createElement("pre");
      pre.style.cssText = "white-space:pre-wrap;overflow-wrap:anywhere;font:12pt/1.5 Georgia,serif;margin:0.75in;break-after:page";
      pre.textContent = x;
      w.document.body.appendChild(pre);
    }
    w.print();
  };
  return (
    <section className={styles.card}>
      <h2>{texts.length === 1 ? "1 home has no email" : `${texts.length} homes have no email`}</h2>
      <p>Print a note for each one, with its own link, and leave it at the door.</p>
      <button type="button" className={styles.secondary} onClick={print}>{texts.length === 1 ? "Print the note" : `Print the ${texts.length} notes`}</button>
    </section>
  );
}

/** 业主发起的：把董事请进来，下一步只有董事能走。 */
export function BringBoard({ v, send }: { v: BoardView; send: Send }) {
  if (v.stage !== "open" && v.stage !== "closed") return null;
  const joined = v.directors - 1;
  return (
    <section className={styles.card}>
      <h2>Bring in the board</h2>
      <p>{joined > 0 ? `${joined} ${joined === 1 ? "director is" : "directors are"} on this page. ` : ""}{v.dues ? "Only the board can make the amount the rule. Directors you add see the answers and get the next step ready to start." : "The board decides what happens next. Directors you add see the answers and comments, and get the result."}</p>
      <form className={styles.form} onSubmit={async (e) => { const f = e.currentTarget; if (await send("directors", read(e))) f.reset(); }}>
        <label>Directors’ emails<textarea name="directors" rows={2} required defaultValue={v.suggest} inputMode="email" autoCapitalize="none" spellCheck={false} placeholder="luis@example.com" /></label>
        {v.suggest && <p className={styles.muted}>This is who your records request went to. Take out anyone who is not on the board or the manager.</p>}
        <button type="submit" className={v.stage === "closed" ? styles.primary : styles.secondary}>Add them</button>
      </form>
      {v.stage === "closed" && <details><summary>If the board does nothing</summary><p>Owners can ask for a meeting themselves and put {v.dues ? "the dues" : "this question"} on its agenda. Neighbors who answered here are the ones to ask for signatures.</p><a className={styles.secondary} href="/#special-meeting-preview">Call a meeting of owners</a></details>}
    </section>
  );
}

/** 结束后：把大家选出来的数变成规矩。州规则和要几天，跟着选的那一档变。 */
export function Adopt({ v, a, send }: { v: BoardView; a: AdoptView; send: Send }) {
  const [monthly, setMonthly] = useState(a.pick || a.tiers[0]?.cost || 0);
  const [docs, setDocs] = useState("silent");
  if (a.started) {
    const s = a.started;
    return (
      <section className={styles.card}>
        <h2>{s.settled ? `Settled: ${s.monthly} a month` : "The board’s step has started"}</h2>
        <p>{s.settled ? `It applies to every home from ${s.settled}.` : s.draft ? `A notice for ${s.monthly} a month is written and waits for a director to approve it.` : `${s.monthly} a month goes to the meeting on ${s.when}.`}</p>
        {s.url && <a className={styles.primary} href={s.url}>{s.draft ? "Read and approve the notice" : "Open the votes and letters"}</a>}
      </section>
    );
  }
  const tier = a.tiers.find((x) => x.cost === monthly) ?? a.tiers[0];
  if (!tier) return null;
  const vote = docs === "vote";
  const check = (name: string, words: string) => <label className={styles.check}><input type="checkbox" name={name} /><span>{words}</span></label>;
  return (
    <section className={styles.card}>
      <h2>Make it the rule for every home</h2>
      <p>{vote ? "Your documents ask for an owner vote, so the amount becomes the rule only if enough owners approve it." : tier.step} We write the notice, count, and tell every home the result. Nothing goes out until you approve it.</p>
      <form className={styles.form} onSubmit={(e) => { const d = read(e); const at = new Date(String(d.at)); void send("adopt", { ...d, monthly, docs, at: Number.isNaN(at.getTime()) ? "" : at.toISOString() }); }}>
        <label>The amount<select value={monthly} onChange={(e) => setMonthly(Number(e.target.value))}>{a.tiers.map((x) => <option key={x.cost} value={x.cost}>{x.label}{x.cost === a.pick ? " (most support)" : ""}</option>)}</select></label>
        <details><summary>What your state asks for</summary><ul>{tier.notes.map((n) => <li key={n}>{n}</li>)}</ul></details>
        <label>What your own documents say about raising dues<select value={docs} onChange={(e) => setDocs(e.target.value)}><option value="silent">Nothing, or I am not sure</option><option value="none">The board decides</option><option value="vote">Owners have to vote</option></select></label>
        {vote && (
          <>
            <label>Percentage needed<input name="docsPct" inputMode="decimal" maxLength={6} placeholder="67" /></label>
            <label>Counted against<select name="docsBase" defaultValue="all"><option value="all">All homes</option><option value="voting">The votes cast</option></select></label>
            <label>Share of homes that must take part, if any<input name="quorum" inputMode="decimal" maxLength={6} placeholder="25" /></label>
          </>
        )}
        <label>The yearly budget in short, one line each<textarea name="lines" rows={6} required maxLength={6000} placeholder={"Income from dues: $57,600\nMowing and snow: $18,000\nInsurance: $14,500\nRoad repair: $15,000\nReserves: $10,100, set by the 2026 reserve study"} /></label>
        <label>Online meeting, {tier.noticeMin} to {tier.noticeMax} days from now. We make the room.<input type="datetime-local" name="at" required /></label>
        <label>New dues start, at least {tier.dueMin} days after the meeting<input type="date" name="dueOn" required /></label>
        <label>How to pay (optional)<input name="howToPay" maxLength={500} placeholder="Same as today: by check or through the portal" /></label>
        <label>Your name<input name="name" required maxLength={100} autoComplete="name" /></label>
        <label>Your role (optional)<input name="role" maxLength={100} placeholder="President" /></label>
        {(tier.votes || vote) && check("online", "Our documents or state law let owners vote online. If not, owners sign a paper ballot or vote at the meeting.")}
        {(tier.votes || vote) && a.byShare && check("byShare", "Our documents count votes by ownership percentage, not one per home.")}
        <button type="submit" className={styles.primary}>Write the notice</button>
      </form>
    </section>
  );
}
