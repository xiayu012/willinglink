"use client";

import { closeAt, inDays } from "../owner-survey/content-fields";
import styles from "../violation/[key]/violation.module.css";

export type Other = { id: number; part: string; name: string; email: string };
/** who 是“觉得该谁办”那个人的 id；空着就是说不准。 */
export type Matter = { id: number; text: string; who: string };
export type List = { place: string; background: string; others: Other[]; items: Matter[]; day: string };

export const newDay = () => inDays(10);
const nextId = (rows: { id: number }[]) => Math.max(0, ...rows.map((r) => r.id)) + 1;
export const payload = (l: List) => ({
  place: l.place, background: l.background, replyAt: closeAt(l.day), others: l.others.map(({ part, name, email }) => ({ part, name, email })),
  items: l.items.map((i) => { const at = l.others.findIndex((o) => String(o.id) === i.who); return { text: i.text, who: at < 0 ? null : at }; }),
});

/** 哪里、哪几方、哪几件事、哪天前回。发起页和草稿页共用。 */
export function ListFields({ value, onChange }: { value: List; onChange: (l: List) => void }) {
  const set = (x: Partial<List>) => onChange({ ...value, ...x });
  const other = (id: number, x: Partial<Other>) => set({ others: value.others.map((o) => (o.id === id ? { ...o, ...x } : o)) });
  const item = (id: number, x: Partial<Matter>) => set({ items: value.items.map((i) => (i.id === id ? { ...i, ...x } : i)) });
  return (
    <>
      <section className={styles.card}>
        <h2>Who is involved</h2>
        <label>Address or place<input required maxLength={200} value={value.place} onChange={(e) => set({ place: e.target.value })} placeholder="1284 Desert Willow Lane" /></label>
        {value.others.map((o, i) => (
          <div key={o.id} className={styles.form} role="group" aria-label={`Person ${i + 1}`}>
            <label>Who they are<input required maxLength={80} value={o.part} onChange={(e) => other(o.id, { part: e.target.value })} placeholder={["the leasing company", "the homeowners association"][i] ?? "the owner upstairs"} /></label>
            <label>Name (optional)<input maxLength={100} value={o.name} onChange={(e) => other(o.id, { name: e.target.value })} /></label>
            <label>Email<input required type="email" maxLength={254} value={o.email} onChange={(e) => other(o.id, { email: e.target.value })} /></label>
            {value.others.length > 1 && <button type="button" className={styles.secondary} onClick={() => set({ others: value.others.filter((x) => x.id !== o.id), items: value.items.map((x) => (x.who === String(o.id) ? { ...x, who: "" } : x)) })}>Remove {o.part || `person ${i + 1}`}</button>}
          </div>
        ))}
        {value.others.length < 7 && <button type="button" className={styles.secondary} onClick={() => set({ others: [...value.others, { id: nextId(value.others), part: "", name: "", email: "" }] })}>Add another person</button>}
        <p className={styles.muted}>Someone missing, such as an owner you have never been told about? Send it without them. Whoever knows them can add them.</p>
      </section>
      <section className={styles.card}>
        <h2>What has to be handled</h2>
        {value.items.map((x, i) => (
          <div key={x.id} className={styles.form} role="group" aria-label={`Matter ${i + 1}`}>
            <label>{i + 1}. One matter<textarea rows={2} required maxLength={500} value={x.text} onChange={(e) => item(x.id, { text: e.target.value })} placeholder={["Plant the front yard tree the association says is missing", "Give us the gate code"][i] ?? ""} /></label>
            <label>Who you think should handle it<select value={x.who} onChange={(e) => item(x.id, { who: e.target.value })}><option value="">Not sure</option>{value.others.filter((o) => o.part.trim()).map((o) => <option key={o.id} value={String(o.id)}>{o.name ? `${o.name} (${o.part})` : o.part}</option>)}</select></label>
            {value.items.length > 1 && <button type="button" className={styles.secondary} onClick={() => set({ items: value.items.filter((y) => y.id !== x.id) })}>Remove matter {i + 1}</button>}
          </div>
        ))}
        {value.items.length < 12 && <button type="button" className={styles.secondary} onClick={() => set({ items: [...value.items, { id: nextId(value.items), text: "", who: "" }] })}>Add another matter</button>}
        <label>What they need to know first (optional)<textarea rows={4} maxLength={3000} value={value.background} onChange={(e) => set({ background: e.target.value })} placeholder="What happened, and what your lease or the rules say about it, in the words you remember." /></label>
        <label>Last day to answer<input type="date" required value={value.day} min={inDays(3)} max={inDays(60)} onChange={(e) => set({ day: e.target.value })} /></label>
      </section>
    </>
  );
}
