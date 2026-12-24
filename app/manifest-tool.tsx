"use client";

import { useEffect, useMemo, useState } from "react";
import { MANIFESTS } from "@/lib/fretgone/features/defs";
import { blanksOf, type Answers, type FeatureField } from "@/lib/fretgone/features/types";
import { CourtForms } from "./court-forms";
import { CourtTrip } from "./court-trip";
import { EvidenceStart } from "./evidence-start";
import { FillIn, type Field } from "./fill-in";
import { JointLetter } from "./joint-letter";
import { LienDeadline } from "./lien-deadline";
import { MailOptions } from "./mail-options";
import { OwnerSeatsStart } from "./owner-seats-start";
import { PresuitDeadline } from "./presuit-deadline";
import { PublicRecordsDate } from "./public-records-date";
import { HazardFiling } from "./hazard-filing";
import styles from "./home.module.css";
import { usePrefill } from "./use-prefill";
import { ASK_OWNER, RENTER_LINE } from "@/workers/gmail/situations.mjs";
import { AssessmentStart } from "./assessment-start";
import { ViolationStart } from "./violation-start";
import { DraftLinks } from "./webmail-links";

// 说明书功能的通用页面（2026-12-18）：一份说明书（lib/fretgone/features/defs）画出整页——几步说明、收件人、要填的内容、
// 随填随改的信、打开邮箱。导购或聊天问清的答案自动填进来。以后加功能不再手写页面。
// 埋点只记“选了州”“点开了邮件”，不记用户写的内容。

const SAID_KEYS = ["renter", "paidSaid", "closingSaid", "reachedSaid", "approvalSaid", "askedSaid", "evidenceSaid", "collectorSaid", "homeKind"];
const takesRenter = (id: string) => id === "fine-dispute" || RENTER_LINE.has(id) || Object.hasOwn(ASK_OWNER, id);

const beacon = (flow: string, step: string, ref: string, detail?: string) => {
  const data = JSON.stringify({ flow, step, ref, detail });
  if (!navigator.sendBeacon?.("/api/fretgone/event", new Blob([data], { type: "application/json" }))) {
    fetch("/api/fretgone/event", { method: "POST", headers: { "content-type": "application/json" }, body: data, keepalive: true }).catch(() => {});
  }
};

/** 同一件事寄给另一方的第二封信。聊天里早就有，功能页上原来不出（2026-12-23 读帖自查）。答案变了就按新信重来，和第一封一样。 */
function SecondLetter({ letter, cc, onOpen }: { letter: NonNullable<ReturnType<NonNullable<(typeof MANIFESTS)[number]["second"]>>>; cc?: string; onOpen: () => void }) {
  const [to, setTo] = useState("");
  const [edit, setEdit] = useState({ from: "", text: "" });
  const text = edit.from === letter.body ? edit.text : letter.body;
  return (
    <div className={styles.idrDraftWrap}>
      <h3>{letter.title}</h3>
      <input type="email" multiple className={styles.idrTo} placeholder={letter.recipient} aria-label={letter.recipient} value={to} onChange={(e) => setTo(e.target.value)} />
      <textarea className={styles.idrDraft} aria-label={`Editable letter: ${letter.title}`} rows={12} value={text} onChange={(e) => setEdit({ from: letter.body, text: e.target.value })} />
      <DraftLinks watch={letter.watch !== false} cc={letter.watch === false ? undefined : cc} className={styles.idrOpenMail} to={to} subject={letter.subject} body={text} onOpen={onOpen} />
    </div>
  );
}

type Pick = Extract<FeatureField, { kind: "choice" | "choices" | "check" | "state" }>;

export function ManifestTool({ id }: { id: string }) {
  const m = MANIFESTS.find((x) => x.id === id);
  const [to, setTo] = useState("");
  const [answers, setAnswers] = useState<Answers>(() => ({ ...m?.defaults }));
  const [draft, setDraft] = useState("");
  const [reference] = useState(() => Math.random().toString(36).slice(2, 10));
  const flow = id.replace(/-/g, "_");
  const set = (key: string, value: string | boolean | string[]) => setAnswers((a) => ({ ...a, [key]: value }));

  // 导购 / 聊天已经问清的内容：按栏位名直接填，认不得的栏位名不收。
  usePrefill(id, (texts, all) => {
    // 聊天里从他的话认出的处境（租客、付过钱等）不是页面栏位，也要带过来。
    const known = new Set([...(m?.fields.map((f) => f.key) ?? []), ...SAID_KEYS]);
    setAnswers((a) => ({ ...a, ...Object.fromEntries(Object.entries(all).filter(([k]) => known.has(k))) }));
    if (texts.to) setTo(texts.to);
  });
  useEffect(() => {
    if (!m) return;
    const g = m.fields.find((f) => f.kind === "state" && ((f.required && (!f.requiredWhen || f.requiredWhen(answers))) || f.gate));
    if (!g || answers[g.key]) setDraft(m.letter(answers));
  }, [m, answers]);

  // 必须先选州的功能（各州的信不一样）：没选州之前只显示选州这一栏，信也不生成。
  const gate = m?.fields.find((f) => f.kind === "state" && ((f.required && (!f.requiredWhen || f.requiredWhen(answers))) || f.gate));
  const open = !gate || (typeof answers[gate.key] === "string" && answers[gate.key] !== "");
  const shown = (m?.fields ?? []).filter((f) => !f.when || f.when(answers));
  const textFields = useMemo<Field[]>(() => (m?.fields ?? []).filter((f) => f.kind === "text").map((f) => ({ key: f.key, label: f.label, multiline: f.kind === "text" && f.long })), [m]);
  const picks = shown.filter((f): f is Pick => f.kind !== "text" && f !== gate);
  if (!m) return null;
  const texts = Object.fromEntries(Object.entries(answers).filter(([, v]) => typeof v === "string")) as Record<string, string>;
  const subject = typeof m.subject === "string" ? m.subject : m.subject(answers, reference);
  const note = m.note?.(answers);
  const second = m.second?.(answers);
  // 收件人和能不能发邮件由功能自己定的（例如举报给哪个部门）。
  const sendTo = to || (m.sendTo?.(answers) ?? "");
  const mailable = m.mailable?.(answers) ?? true;
  const labelOf = (f: FeatureField) => f.labelFor?.(answers) ?? f.label;
  const steps = typeof m.steps === "function" ? m.steps(answers) : m.steps;
  const stateOf = gate && typeof answers[gate.key] === "string" ? (answers[gate.key] as string) : undefined;

  const stateSelect = (f: Extract<FeatureField, { kind: "state" }>) => (
    <label key={f.key}>
      <span className="sr-only">{f.label}</span>
      <select value={typeof answers[f.key] === "string" ? (answers[f.key] as string) : ""} onChange={(e) => { set(f.key, e.target.value); beacon(flow, "state_chosen", reference, e.target.value); }}>
        <option value="" disabled={!!gate}>{f.label}</option>
        {f.states.map((x) => (
          <option key={x} value={x}>{x}</option>
        ))}
      </select>
    </label>
  );
  if (gate && gate.kind === "state" && !open) return <div className={styles.idrFields}><div className={styles.recordsNote}>{stateSelect(gate)}</div></div>;

  const pickInput = (f: Pick) =>
          f.kind === "state" ? (
            stateSelect(f)
          ) : f.kind === "choice" ? (
            <label key={f.key}>
              <span>{labelOf(f)}</span>
              <select value={typeof answers[f.key] === "string" ? (answers[f.key] as string) : ""} onChange={(e) => set(f.key, e.target.value)}>
                {m.defaults?.[f.key] === undefined && <option value="">Choose one</option>}
                {f.options.map((o) => (
                  <option key={o.id} value={o.id}>{o.label}</option>
                ))}
              </select>
            </label>
          ) : f.kind === "choices" ? (
            <fieldset key={f.key} style={{ border: 0, padding: 0, margin: 0 }}>
              <legend>{labelOf(f)}</legend>
              {f.options.map((o) => {
                const on = Array.isArray(answers[f.key]) && (answers[f.key] as string[]).includes(o.id);
                return (
                  <label key={o.id} style={{ display: "flex", gap: 10, alignItems: "center", minHeight: 44 }}>
                    <input type="checkbox" checked={on} onChange={() => set(f.key, f.options.map((x) => x.id).filter((x) => (x === o.id ? !on : Array.isArray(answers[f.key]) && (answers[f.key] as string[]).includes(x))))} style={{ width: 20, height: 20, flexShrink: 0 }} />
                    <span>{o.label}</span>
                  </label>
                );
              })}
            </fieldset>
          ) : (
            <label key={f.key} style={{ display: "flex", gap: 10, alignItems: "center", minHeight: 44 }}>
              <input type="checkbox" checked={answers[f.key] === true} onChange={(e) => set(f.key, e.target.checked)} style={{ width: 20, height: 20, flexShrink: 0 }} />
              <span>{labelOf(f)}</span>
            </label>
          );
  const given = (f: FeatureField) => answers[f.key] === true || (typeof answers[f.key] === "string" && answers[f.key] !== "" && answers[f.key] !== m.defaults?.[f.key]);
  const more = shown.filter((f) => f.more);
  const textsOf = (some: boolean) => textFields.filter((t) => shown.some((f) => f.key === t.key && !!f.more === some));

  return (
    <div className={styles.idrFields}>
      {gate && gate.kind === "state" && <div className={styles.recordsNote}>{stateSelect(gate)}</div>}
      <ol className={styles.processList}>
        {steps.map((s) => (
          <li key={s.title}>
            <h3>{s.title}</h3>
            <p>{s.text}{s.href && <a href={s.href} target="_blank" rel="noopener noreferrer" style={{ display: "flex", alignItems: "center", minHeight: 44, textDecoration: "underline", fontWeight: 600 }}>Open the form</a>}</p>
          </li>
        ))}
      </ol>
      <div className={styles.recordsNote}>
        {picks.filter((f) => !f.more).map(pickInput)}
        {takesRenter(id) && (
          <label style={{ display: "flex", gap: 10, alignItems: "center", minHeight: 44 }}>
            <input type="checkbox" checked={answers.renter === true} onChange={(e) => set("renter", e.target.checked)} style={{ width: 20, height: 20, flexShrink: 0 }} />
            <span>I rent this home. I am not its owner.</span>
          </label>
        )}
        {note && <p>{note}</p>}
        {mailable && <input type="email" multiple placeholder={m.recipient} aria-label={m.recipient} value={sendTo} onChange={(e) => setTo(e.target.value)} />}
      </div>
      {textsOf(false).length > 0 && <FillIn fields={textsOf(false)} values={texts} onChange={(k, v) => set(k, v)} />}
      {more.length > 0 && (
        <details className={styles.moreFields} open={more.some(given) || undefined}>
          <summary>Does any of this fit? Add it and the letter changes</summary>
          <div className={styles.recordsNote}>{picks.filter((f) => f.more).map(pickInput)}</div>
          {textsOf(true).length > 0 && <FillIn fields={textsOf(true)} values={texts} onChange={(k, v) => set(k, v)} />}
        </details>
      )}
      {/* 没有信、也不能发邮件（例如这个州没有可用的规定）：不留一个空框。 */}
      {(draft || mailable) && <div className={styles.idrDraftWrap}>
        <textarea className={styles.idrDraft} aria-label={`Editable letter: ${m.title}`} rows={16} value={draft} onChange={(e) => setDraft(e.target.value)} />
        {mailable && <DraftLinks watch={typeof m.watch === "function" ? m.watch(answers) : m.watch !== false} cc={m.cc} className={styles.idrOpenMail} to={sendTo} subject={subject} body={draft} onOpen={() => beacon(flow, "draft_click", reference, stateOf)} />}
      </div>}
      {second && <SecondLetter letter={second} cc={m.cc} onOpen={() => beacon(flow, "second_click", reference, stateOf)} />}
      {id === "urgent-stop" && <EvidenceStart answers={answers} />}
      {id === "special-assessment-vote" && <AssessmentStart answers={answers} />}
      {id === "harassment-order" && <EvidenceStart kind="harassment" answers={answers} />}
      {id === "board-violation-notice" && <ViolationStart answers={answers} />}
      {m.joint && draft && <JointLetter items={m.joint(answers)} answers={answers} onOpen={() => beacon("special_meeting", "draft_click", reference, `${id} ${stateOf ?? ""}`.trim())} />}
      {id === "developer-turnover" && <OwnerSeatsStart answers={answers} />}
      {m.forms && <CourtForms forms={m.forms(answers)} blanks={blanksOf(m, answers)} filing={m.filing?.(answers, new Date().toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" }))} onFill={() => beacon(flow, "forms_filled", reference, stateOf)} />}
      {m.courtTrip && stateOf && <CourtTrip kind={m.courtKind} state={stateOf} place={typeof answers.county === "string" && answers.county ? `${answers.county} County` : typeof answers.place === "string" ? answers.place : ""} statement={m.forms?.(answers).some((f) => !f.file.startsWith("harassment/")) ? "" : draft} />}
      {(typeof m.paper === "function" ? m.paper(answers) : m.paper) && draft && <MailOptions letter={draft} extra={m.paperExtra?.(answers) ?? undefined} onPick={(step) => beacon(flow, step, reference, stateOf)} />}
      {id === "contest-lien" && <LienDeadline answers={answers} notice={draft} printable={stateOf !== "Indiana"} />}
      {id === "public-records" && <PublicRecordsDate answers={answers} letter={draft} />}
      {id === "presuit-offer" && <PresuitDeadline answers={answers} paper={draft} printable={false} />}
      {id === "report-hazard" && <HazardFiling answers={answers} report={draft} />}
    </div>
  );
}
