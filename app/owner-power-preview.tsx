"use client";

import { useEffect, useMemo, useState } from "react";
import { usePrefill } from "./use-prefill";
import { DraftLinks } from "./webmail-links";
import { FillIn, type Field } from "./fill-in";
import {
  ARIZONA_PETITION,
  AGENCY_LABELS,
  FIELD_LABELS,
  POWERS,
  POWER_STATES,
  askLine,
  bindingDraft,
  bindingSubject,
  citedStates,
  powerFor,
  powerLetterDraft,
  powerLetterSubject,
} from "@/workers/gmail/owner-powers.mjs";
import styles from "./home.module.css";

// 首页浮层：六个「有推动力」的功能共用（xia 2026-12-12，和 ChatGPT 讨论定的）。
// 选州 → 核对过条文的州陈列五项（什么触发、HOA 必须做什么、期限、不做怎么办、得到什么）；其它州说大意 →
// 勾选要董事会做的事 → 前五个走现成的联名信 [FG-SM]；Get a binding order 发 [FG-BO]，回一份申请材料包。
type Ask = { id: string; label: string; text: string; cite?: string };
type Mechanism = Record<keyof typeof FIELD_LABELS, string>;
type Plan = { cited: boolean; state: string; cite: string; scope: string; mechanism: Mechanism | null; tip: string; intro?: string; office?: boolean; asks: Ask[] };
export type PowerId = "reverse-rule" | "hold-meeting" | "hold-election" | "reject-budget" | "hoa-audit" | "binding-order";

const RELATED: Record<PowerId, { label: string; href: string }[]> = {
  "reverse-rule": [
    { label: "Change your HOA’s rules", href: "/amendment" },
    { label: "Injunctive relief", href: "#injunctive-relief-preview" },
  ],
  "hold-meeting": [
    { label: "Remove directors or call a vote", href: "#special-meeting-preview" },
    { label: "Make your HOA hold an election", href: "#hold-election-preview" },
    { label: "Injunctive relief", href: "#injunctive-relief-preview" },
  ],
  "hold-election": [{ label: "Injunctive relief", href: "#injunctive-relief-preview" }],
  "reject-budget": [
    { label: "Remove directors or call a vote", href: "#special-meeting-preview" },
    { label: "Tell every owner before the board spends the money", href: "#expense-discussion-preview" },
  ],
  "hoa-audit": [
    { label: "Get the HOA's rules, documents and financial records", href: "#records-preview" },
    { label: "Injunctive relief", href: "#injunctive-relief-preview" },
  ],
  "binding-order": [{ label: "Injunctive relief", href: "#injunctive-relief-preview" }],
};

const LETTER_FIELDS: Field[] = [
  { key: "community", label: "Community name" },
  { key: "deliverBy", label: "Deliver by (for example the date of the board vote)" },
  { key: "name", label: "Your name" },
  { key: "home", label: "Your home (address or unit)" },
];

const AGENCY_FIELDS: Field[] = [
  { key: "hoa", label: "HOA name" },
  { key: "issues", label: "What the HOA did wrong (one issue per line, with the section of your documents or the law)", multiline: true },
  { key: "fix", label: "What the HOA should do to fix it", multiline: true },
  { key: "discovered", label: "When you found out" },
  { key: "tried", label: "What you already tried" },
  { key: "name", label: "Your name" },
  { key: "home", label: "Your home (address or unit)" },
];

const send = (flow: string, step: string, ref: string, detail?: string) => {
  const data = JSON.stringify({ flow, step, ref, detail });
  if (!navigator.sendBeacon?.("/api/fretgone/event", new Blob([data], { type: "application/json" }))) {
    fetch("/api/fretgone/event", { method: "POST", headers: { "content-type": "application/json" }, body: data, keepalive: true }).catch(() => {});
  }
};

export function OwnerPowerPreview({ id }: { id: PowerId }) {
  const power = POWERS[id];
  const agency = power.mode === "agency";
  const [state, setState] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [values, setValues] = useState<Record<string, string>>({});
  // 聊天 / 搜索框已经问清或听到的内容，自动填进来（见 use-prefill.ts）。
  // 每个功能用自己的编号接答案（和它的链接 #<编号>-preview 对应），六个页面互不串。
  usePrefill(id, (v) => {
    setValues((x) => ({ ...x, ...v }));
    if (v.state) setState(v.state);
  });
  const [draft, setDraft] = useState("");
  const [reference] = useState(() => Math.random().toString(36).slice(2, 10));
  const plan: Plan | null = state ? powerFor(id, state) : null;
  const asks: Ask[] = plan?.asks ?? [];
  // binding order 只在核对过原文、有部门受理的州给草稿；其它州指向 Injunctive relief。
  const canDraft = !!plan && (agency ? plan.cited || !!plan.office : true);
  const fields: Field[] = agency ? AGENCY_FIELDS : power.extraField ? [LETTER_FIELDS[0], power.extraField, ...LETTER_FIELDS.slice(1)] : LETTER_FIELDS;

  // 换州时默认全选。
  useEffect(() => {
    if (!state) return;
    setPicked((powerFor(id, state)?.asks ?? []).map((a: Ask) => a.id));
    send(power.flow, "state_chosen", reference, state);
  }, [state, reference, id, power.flow]);
  useEffect(() => {
    if (!state) return;
    if (agency) setDraft(bindingDraft(values));
    else setDraft(powerLetterDraft({ ...values, extra: values.rule, items: asks.filter((a) => picked.includes(a.id)).map(askLine) }));
  }, [state, picked, values]); // eslint-disable-line react-hooks/exhaustive-deps
  const subject = useMemo(() => (!state ? "" : agency ? bindingSubject(state, reference) : powerLetterSubject(state, reference)), [state, reference, agency]);
  const toggle = (x: string) => setPicked((xs) => (xs.includes(x) ? xs.filter((y) => y !== x) : asks.map((a) => a.id).filter((y) => y === x || xs.includes(y))));
  const checked = citedStates(id);

  return (
    <div className={styles.idrFields}>
      <h2>{power.title}</h2>
      <div className={styles.recordsNote}>
        <label>
          <span className="sr-only">Select your property state</span>
          <select value={state} onChange={(event) => setState(event.target.value)}>
            <option value="" disabled>
              Select your state
            </option>
            {POWER_STATES.map((name: string) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </label>
      </div>
      {plan && (
        <>
          {plan.mechanism ? (
            <>
              <p className={styles.recordsNote}>
                {plan.state} law ({plan.cite}){plan.scope ? `. ${plan.scope}` : "."}
              </p>
              <dl style={{ display: "grid", gap: 8, margin: 0, textAlign: "left", width: "100%" }}>
                {(Object.keys(FIELD_LABELS) as (keyof typeof FIELD_LABELS)[]).map((k) => (
                  <div key={k}>
                    <dt style={{ fontWeight: 600 }}>{(agency ? AGENCY_LABELS : FIELD_LABELS)[k]}</dt>
                    <dd style={{ margin: 0 }}>{plan.mechanism?.[k]}</dd>
                  </div>
                ))}
              </dl>
              {plan.tip && <p className={styles.recordsNote}>{plan.tip}</p>}
              {id === "binding-order" && plan.state === "Arizona" && (
                <p className={styles.recordsNote}>
                  <a href={ARIZONA_PETITION.formUrl} target="_blank" rel="noopener noreferrer">
                    Open the current petition form (Rev. {ARIZONA_PETITION.formRev})
                  </a>
                </p>
              )}
            </>
          ) : (
            <p className={styles.recordsNote}>
              {plan.intro} We have checked the law in {new Intl.ListFormat("en").format(checked)}.
            </p>
          )}
          {!agency && asks.length > 0 && (
            <fieldset style={{ border: 0, padding: 0, margin: 0, display: "grid", gap: 10, justifyItems: "start", textAlign: "left" }}>
              <legend className="sr-only">What to ask the board for</legend>
              {asks.map((a) => (
                <label key={a.id} style={{ display: "flex", gap: 10, alignItems: "flex-start", width: "100%" }}>
                  <input
                    type="checkbox"
                    style={{ width: 20, height: 20, minWidth: 20, flex: "none", margin: 0 }}
                    checked={picked.includes(a.id)}
                    onChange={() => toggle(a.id)}
                  />
                  <span>
                    <strong>{a.label}.</strong> {a.text}
                    {a.cite ? ` (${a.cite}).` : "."}
                  </span>
                </label>
              ))}
            </fieldset>
          )}
          {!agency && (
            <ol className={styles.processList}>
              <li>
                <h3>Neighbors sign by email</h3>
                <p>One per home. Their email addresses stay private.</p>
              </li>
              <li>
                <h3>We deliver the letter</h3>
                <p>No written answer in 14 days? We send you a follow-up.</p>
              </li>
              <li>
                <h3>Still ignored?</h3>
                <p>
                  Take the same list to <a href="#adr-preview">ADR</a>, then to <a href="#injunctive-relief-preview">Injunctive relief</a>. Nothing to fill in again.
                </p>
              </li>
            </ol>
          )}
          {agency && plan.cited && (
            <ol className={styles.processList}>
              <li>
                <h3>Tell us what happened</h3>
                <p>The issues, and what the HOA should do.</p>
              </li>
              <li>
                <h3>We email you a packet</h3>
                <p>{plan.state === "Nevada" ? "The certified letter to send first, and how to file Form 530." : "The issues written out for the state's petition form, and each step after."}</p>
              </li>
              <li>
                <h3>You file it</h3>
                <p>The state decides, not us. Its order binds the HOA.</p>
              </li>
            </ol>
          )}
          {canDraft && (
            <>
              <FillIn fields={fields} values={values} onChange={(k, v) => setValues((x) => ({ ...x, [k]: v }))} />
              <div className={styles.idrDraftWrap}>
                <textarea
                  className={styles.idrDraft}
                  aria-label="Editable email to FretGone"
                  rows={12}
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                />
                <DraftLinks
                  className={styles.idrOpenMail}
                  to="contact@fretgone.com"
                  subject={subject}
                  body={draft}
                  disabled={!agency && !picked.length}
                  onOpen={() => send(power.flow, "draft_click", reference, `${state} ${agency ? "agency" : picked.length}`)}
                />
              </div>
            </>
          )}
          <p className={styles.recordsNote}>
            {RELATED[id].map((r, i) => (
              <span key={r.href}>
                {i ? " · " : "See also: "}
                <a href={r.href}>{r.label}</a>
              </span>
            ))}
          </p>
          <p className={styles.freeUseNote}>{!agency && !picked.length ? "Check at least one item above." : "General information, not legal advice."}</p>
        </>
      )}
    </div>
  );
}
