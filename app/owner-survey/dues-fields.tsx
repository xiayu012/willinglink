"use client";

import { useState } from "react";
import styles from "../violation/[key]/violation.module.css";
import { closeAt, inDays } from "./content-fields";

export type Tier = { id: number; cost: string; does: string; leaves: string };
export type DuesContent = { background: string; tiers: Tier[]; day: string };
export const duesPayload = (c: DuesContent) => ({ background: c.background, options: c.tiers.map(({ cost, does, leaves }) => ({ cost, does, leaves })), closeAt: closeAt(c.day) });

const SHOW = [
  ["90", "mowing, insurance and small repairs", "the cracked road and the roof, which keep getting worse"],
  ["120", "mowing, insurance, small repairs, and the road repaired next year", "the pool"],
  ["150", "mowing, insurance, small repairs, the road, and the pool open again in two years", ""],
];

/** 几档会费：每档多少、修什么、不修什么（2026-12-23）。发起页和草稿页共用。问题是固定的，不用他写。 */
export function DuesFields({ value, onChange }: { value: DuesContent; onChange: (c: DuesContent) => void }) {
  const [next, setNext] = useState(() => Math.max(0, ...value.tiers.map((c) => c.id)) + 1);
  const set = (x: Partial<DuesContent>) => onChange({ ...value, ...x });
  const change = (id: number, x: Partial<Tier>) => set({ tiers: value.tiers.map((c) => (c.id === id ? { ...c, ...x } : c)) });
  return (
    <>
      {value.tiers.map((c, i) => (
        <div key={c.id} className={styles.form} role="group" aria-label={`Amount ${i + 1}`} style={{ borderTop: i ? "1px solid #c7d0c7" : undefined, paddingTop: i ? 16 : 0 }}>
          <label>Amount {i + 1}: dollars per home, each month<input inputMode="decimal" required maxLength={20} value={c.cost} onChange={(e) => change(c.id, { cost: e.target.value })} placeholder={SHOW[i]?.[0]} /></label>
          <label>What it pays for<textarea rows={2} required maxLength={400} value={c.does} onChange={(e) => change(c.id, { does: e.target.value })} placeholder={SHOW[i]?.[1]} /></label>
          <label>What it leaves undone (optional)<textarea rows={2} maxLength={400} value={c.leaves} onChange={(e) => change(c.id, { leaves: e.target.value })} placeholder={SHOW[i]?.[2]} /></label>
          {value.tiers.length > 2 && <button type="button" className={styles.secondary} onClick={() => set({ tiers: value.tiers.filter((x) => x.id !== c.id) })}>Remove amount {i + 1}</button>}
        </div>
      ))}
      {value.tiers.length < 4 && <button type="button" className={styles.secondary} onClick={() => { set({ tiers: [...value.tiers, { id: next, cost: "", does: "", leaves: "" }] }); setNext(next + 1); }}>Add another amount</button>}
      <p className={styles.muted}>One of them can be what homes pay today. Owners can also pick “None of these”.</p>
      <label>What owners need to know first (optional)<textarea rows={4} maxLength={4000} value={value.background} onChange={(e) => set({ background: e.target.value })} placeholder="Dues have not changed in seven years. The road repair was quoted at $48,000, and reserves hold $6,000." /></label>
      <label>Last day to choose<input type="date" required value={value.day} min={value.day ? inDays(3) : undefined} max={value.day ? inDays(60) : undefined} onChange={(e) => set({ day: e.target.value })} /></label>
    </>
  );
}
