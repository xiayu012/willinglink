"use client";

import { type Dispatch, type SetStateAction, useState } from "react";
import { costText, PER } from "@/workers/gmail/owner-survey-count.mjs";
import styles from "../violation/[key]/violation.module.css";
import { shrink } from "./shrink";
import { tr } from "./zh";

/** id：草稿里已经存好的那张；image：刚选的，和表单一起交。 */
export type Picture = { url: string; id?: string; image?: { data: string; mime: string } };
export type Choice = { id: number; text: string; cost: string; per: string; pic?: Picture | null };
export type Content = { question: string; background: string; choices: Choice[]; many: boolean; day: string };

const pad = (n: number) => String(n).padStart(2, "0");
export const dayOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const inDays = (n: number) => dayOf(new Date(Date.now() + n * 864e5));
/** 截止都落在那天晚上九点，好记。 */
export const closeAt = (day: string) => { const d = new Date(`${day}T21:00:00`); return Number.isNaN(d.getTime()) ? "" : d.toISOString(); };
export const payload = (c: Content) => ({ question: c.question, background: c.background, options: c.choices.map(({ text, cost, per, pic }) => ({ text, cost, per, pic: pic?.id, image: pic?.image })), many: c.many, closeAt: closeAt(c.day) });

/** 问题、说明、方案、截止日。发起页和草稿页共用。 */
export function ContentFields({ value, onChange, homes = 0, zh = false }: { value: Content; onChange: Dispatch<SetStateAction<Content>>; homes?: number; zh?: boolean }) {
  const t = tr(zh);
  const [next, setNext] = useState(() => Math.max(0, ...value.choices.map((c) => c.id)) + 1);
  const [bad, setBad] = useState(0);
  const set = (x: Partial<Content>) => onChange({ ...value, ...x });
  const change = (id: number, x: Partial<Choice>) => set({ choices: value.choices.map((c) => (c.id === id ? { ...c, ...x } : c)) });
  const picture = async (id: number, input: HTMLInputElement) => {
    const file = input.files?.[0];
    if (!file) return;
    setBad(0);
    const image = await shrink(file).catch(() => null);
    input.value = "";
    if (!image) { setBad(id); return; }
    // 缩图要一会儿，这时他可能又改了别的：交回函数，按最新的内容改。
    onChange((now) => ({ ...now, choices: now.choices.map((c) => (c.id === id ? { ...c, pic: { url: `data:${image.mime};base64,${image.data}`, image } } : c)) }));
  };
  return (
    <>
      <label>{t("The question")}<input required maxLength={300} value={value.question} onChange={(e) => set({ question: e.target.value })} placeholder="Who should take care of the brick wall around the neighborhood?" /></label>
      <label>{t("What owners need to know first (optional)")}<textarea rows={value.background.length > 400 ? 14 : 4} maxLength={4000} value={value.background} onChange={(e) => set({ background: e.target.value })} placeholder="The association has always repaired and insured the wall. We found the original plat, and it says each owner is responsible for the part on their lot." /></label>
      {value.choices.map((c, i) => {
        const n = Number(c.cost.replace(/[$,\s]/g, ""));
        const said = c.cost.trim() && Number.isFinite(n) ? costText({ cost: n, per: c.per }, homes) : "";
        return (
          <div key={c.id} className={styles.form} role="group" aria-label={`${t("Choice")} ${i + 1}`}>
            <label>{t("Choice")} {i + 1}<textarea rows={2} required maxLength={500} value={c.text} onChange={(e) => change(c.id, { text: e.target.value })} placeholder={["The association keeps repairing and insuring the whole wall", "Each owner repairs and insures the part on their own lot"][i] ?? ""} /></label>
            <label>{t("What it costs, in dollars (leave empty if you do not know)")}<input inputMode="decimal" maxLength={30} value={c.cost} onChange={(e) => change(c.id, { cost: e.target.value })} placeholder="60" /></label>
            {c.cost.trim() && n !== 0 && <label>{t("That is")}<select value={c.per} onChange={(e) => change(c.id, { per: e.target.value })}>{Object.entries(PER).map(([k, v]) => <option key={k} value={k}>{t(v as string)}</option>)}</select></label>}
            {said && <p className={styles.muted}>{t("Owners will read: ")}{said}</p>}
            {c.pic && <img src={c.pic.url} alt={`Choice ${i + 1}`} className={styles.surveyPic} />}
            <label>{t(c.pic ? "Use another picture" : "A picture owners will see (optional)")}<input type="file" accept="image/*" onChange={(e) => picture(c.id, e.currentTarget)} /></label>
            {bad === c.id && <p role="alert" className={styles.error}>{t("We could not read that picture. Try a JPEG or PNG file.")}</p>}
            {c.pic && <button type="button" className={styles.secondary} onClick={() => change(c.id, { pic: null })}>{t("Remove the picture")}</button>}
            {value.choices.length > 2 && <button type="button" className={styles.secondary} onClick={() => set({ choices: value.choices.filter((x) => x.id !== c.id) })}>{t("Remove choice")} {i + 1}</button>}
          </div>
        );
      })}
      {value.choices.length < 6 && <button type="button" className={styles.secondary} onClick={() => { set({ choices: [...value.choices, { id: next, text: "", cost: "", per: "year" }] }); setNext(next + 1); }}>{t("Add another choice")}</button>}
      <label className={styles.check}><input type="checkbox" checked={value.many} onChange={(e) => set({ many: e.target.checked })} /><span>{t("Owners can choose more than one")}<span className={styles.muted} style={{ display: "block" }}>{t("Each home picks every choice it would accept, and you see how many homes accept each one.")}</span></span></label>
      <p className={styles.muted}>{t("Owners can also pick “None of these”, so nobody is pushed into an answer.")}</p>
      <label>{t("Last day to answer")}<input type="date" required value={value.day} min={value.day ? inDays(3) : undefined} max={value.day ? inDays(60) : undefined} onChange={(e) => set({ day: e.target.value })} /></label>
    </>
  );
}
