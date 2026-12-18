"use client";

import { useEffect, useMemo, useState } from "react";
import { MANIFESTS } from "@/lib/fretgone/features/defs";
import type { Answers, FeatureField } from "@/lib/fretgone/features/types";
import { FillIn, type Field } from "./fill-in";
import styles from "./home.module.css";
import { usePrefill } from "./use-prefill";
import { DraftLinks } from "./webmail-links";

// 说明书功能的通用页面（2026-12-18）：一份说明书（lib/fretgone/features/defs）画出整页——几步说明、收件人、要填的内容、
// 随填随改的信、打开邮箱。导购或聊天问清的答案自动填进来。以后加功能不再手写页面。
// 埋点只记“选了州”“点开了邮件”，不记用户写的内容。

const beacon = (flow: string, step: string, ref: string, detail?: string) => {
  const data = JSON.stringify({ flow, step, ref, detail });
  if (!navigator.sendBeacon?.("/api/fretgone/event", new Blob([data], { type: "application/json" }))) {
    fetch("/api/fretgone/event", { method: "POST", headers: { "content-type": "application/json" }, body: data, keepalive: true }).catch(() => {});
  }
};

type Pick = Extract<FeatureField, { kind: "choice" | "choices" | "check" | "state" }>;

export function ManifestTool({ id }: { id: string }) {
  const m = MANIFESTS.find((x) => x.id === id);
  const [to, setTo] = useState("");
  const [answers, setAnswers] = useState<Answers>({});
  const [draft, setDraft] = useState("");
  const [reference] = useState(() => Math.random().toString(36).slice(2, 10));
  const flow = id.replace(/-/g, "_");
  const set = (key: string, value: string | boolean | string[]) => setAnswers((a) => ({ ...a, [key]: value }));

  // 导购 / 聊天已经问清的内容：按栏位名直接填，认不得的栏位名不收。
  usePrefill(id, (texts, all) => {
    const known = new Set(m?.fields.map((f) => f.key));
    setAnswers((a) => ({ ...a, ...Object.fromEntries(Object.entries(all).filter(([k]) => known.has(k))) }));
    if (texts.to) setTo(texts.to);
  });
  useEffect(() => {
    if (m) setDraft(m.letter(answers));
  }, [m, answers]);

  const textFields = useMemo<Field[]>(() => (m?.fields ?? []).filter((f) => f.kind === "text").map((f) => ({ key: f.key, label: f.label, multiline: f.kind === "text" && f.long })), [m]);
  const picks = (m?.fields ?? []).filter((f): f is Pick => f.kind !== "text");
  if (!m) return null;
  const texts = Object.fromEntries(Object.entries(answers).filter(([, v]) => typeof v === "string")) as Record<string, string>;
  const subject = typeof m.subject === "string" ? m.subject : m.subject(answers);

  return (
    <div className={styles.idrFields}>
      <ol className={styles.processList}>
        {m.steps.map((s) => (
          <li key={s.title}>
            <h3>{s.title}</h3>
            <p>{s.text}</p>
          </li>
        ))}
      </ol>
      <div className={styles.recordsNote}>
        {picks.map((f) =>
          f.kind === "state" ? (
            <label key={f.key}>
              <span className="sr-only">{f.label}</span>
              <select value={typeof answers[f.key] === "string" ? (answers[f.key] as string) : ""} onChange={(e) => { set(f.key, e.target.value); beacon(flow, "state_chosen", reference, e.target.value); }}>
                <option value="">{f.label}</option>
                {f.states.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </label>
          ) : f.kind === "choice" ? (
            <label key={f.key}>
              <span>{f.label}</span>
              <select value={typeof answers[f.key] === "string" ? (answers[f.key] as string) : ""} onChange={(e) => set(f.key, e.target.value)}>
                <option value="">Choose one</option>
                {f.options.map((o) => (
                  <option key={o.id} value={o.id}>{o.label}</option>
                ))}
              </select>
            </label>
          ) : f.kind === "choices" ? (
            <fieldset key={f.key} style={{ border: 0, padding: 0, margin: 0 }}>
              <legend>{f.label}</legend>
              {f.options.map((o) => {
                const on = Array.isArray(answers[f.key]) && (answers[f.key] as string[]).includes(o.id);
                return (
                  <label key={o.id} style={{ display: "flex", gap: 10, alignItems: "center", minHeight: 44 }}>
                    <input type="checkbox" checked={on} onChange={() => set(f.key, f.options.map((x) => x.id).filter((x) => (x === o.id ? !on : Array.isArray(answers[f.key]) && (answers[f.key] as string[]).includes(x))))} style={{ width: 20, height: 20 }} />
                    <span>{o.label}</span>
                  </label>
                );
              })}
            </fieldset>
          ) : (
            <label key={f.key} style={{ display: "flex", gap: 10, alignItems: "center", minHeight: 44 }}>
              <input type="checkbox" checked={answers[f.key] === true} onChange={(e) => set(f.key, e.target.checked)} style={{ width: 20, height: 20 }} />
              <span>{f.label}</span>
            </label>
          ),
        )}
        <input type="email" multiple placeholder={m.recipient} value={to} onChange={(e) => setTo(e.target.value)} />
      </div>
      {textFields.length > 0 && <FillIn fields={textFields} values={texts} onChange={(k, v) => set(k, v)} />}
      <div className={styles.idrDraftWrap}>
        <textarea className={styles.idrDraft} aria-label={`Editable letter: ${m.title}`} rows={16} value={draft} onChange={(e) => setDraft(e.target.value)} />
        <DraftLinks watch className={styles.idrOpenMail} to={to} subject={subject} body={draft} onOpen={() => beacon(flow, "draft_click", reference)} />
      </div>
    </div>
  );
}
