"use client";

import { useState } from "react";
import { costText, PER } from "@/workers/gmail/owner-survey-count.mjs";
import styles from "../violation/[key]/violation.module.css";

export type Choice = { id: number; text: string; cost: string; per: string };
export type Content = { question: string; background: string; choices: Choice[]; day: string };

const pad = (n: number) => String(n).padStart(2, "0");
export const dayOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const inDays = (n: number) => dayOf(new Date(Date.now() + n * 864e5));
/** 截止都落在那天晚上九点，好记。 */
export const closeAt = (day: string) => { const d = new Date(`${day}T21:00:00`); return Number.isNaN(d.getTime()) ? "" : d.toISOString(); };
export const payload = (c: Content) => ({ question: c.question, background: c.background, options: c.choices.map(({ text, cost, per }) => ({ text, cost, per })), closeAt: closeAt(c.day) });

/** 问题、说明、方案、截止日。发起页和草稿页共用。 */
export function ContentFields({ value, onChange, homes = 0 }: { value: Content; onChange: (c: Content) => void; homes?: number }) {
  const [next, setNext] = useState(() => Math.max(0, ...value.choices.map((c) => c.id)) + 1);
  const set = (x: Partial<Content>) => onChange({ ...value, ...x });
  const change = (id: number, x: Partial<Choice>) => set({ choices: value.choices.map((c) => (c.id === id ? { ...c, ...x } : c)) });
  return (
    <>
      <label>The question<input required maxLength={300} value={value.question} onChange={(e) => set({ question: e.target.value })} placeholder="Who should take care of the brick wall around the neighborhood?" /></label>
      <label>What owners need to know first (optional)<textarea rows={4} maxLength={4000} value={value.background} onChange={(e) => set({ background: e.target.value })} placeholder="The association has always repaired and insured the wall. We found the original plat, and it says each owner is responsible for the part on their lot." /></label>
      {value.choices.map((c, i) => {
        const n = Number(c.cost.replace(/[$,\s]/g, ""));
        const said = c.cost.trim() && Number.isFinite(n) ? costText({ cost: n, per: c.per }, homes) : "";
        return (
          <div key={c.id} className={styles.form} role="group" aria-label={`Choice ${i + 1}`}>
            <label>Choice {i + 1}<textarea rows={2} required maxLength={500} value={c.text} onChange={(e) => change(c.id, { text: e.target.value })} placeholder={["The association keeps repairing and insuring the whole wall", "Each owner repairs and insures the part on their own lot"][i] ?? ""} /></label>
            <label>What it costs, in dollars (leave empty if you do not know)<input inputMode="decimal" maxLength={30} value={c.cost} onChange={(e) => change(c.id, { cost: e.target.value })} placeholder="60" /></label>
            {c.cost.trim() && n !== 0 && <label>That is<select value={c.per} onChange={(e) => change(c.id, { per: e.target.value })}>{Object.entries(PER).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>}
            {said && <p className={styles.muted}>Owners will read: {said}</p>}
            {value.choices.length > 2 && <button type="button" className={styles.secondary} onClick={() => set({ choices: value.choices.filter((x) => x.id !== c.id) })}>Remove choice {i + 1}</button>}
          </div>
        );
      })}
      {value.choices.length < 6 && <button type="button" className={styles.secondary} onClick={() => { set({ choices: [...value.choices, { id: next, text: "", cost: "", per: "year" }] }); setNext(next + 1); }}>Add another choice</button>}
      <p className={styles.muted}>Owners can also pick “None of these”, so nobody is pushed into an answer.</p>
      <label>Last day to answer<input type="date" required value={value.day} min={value.day ? inDays(3) : undefined} max={value.day ? inDays(60) : undefined} onChange={(e) => set({ day: e.target.value })} /></label>
    </>
  );
}
