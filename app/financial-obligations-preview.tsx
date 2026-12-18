"use client";

import { useEffect, useMemo, useState } from "react";
import { usePrefill } from "./use-prefill";
import { DraftLinks } from "./webmail-links";
import { FillIn, type Field } from "./fill-in";
import {
  OBLIGATION_STATES,
  dutyLine,
  financialDuties,
  obligationsLetterDraft,
  obligationsLetterSubject,
} from "@/workers/gmail/financial-obligations.mjs";
import styles from "./home.module.css";

// 首页浮层：Make your HOA fulfill its financial obligations（jimmy 2026-12-12）。
// 选州 → 列出这个州要 HOA 做的财务事项（加州带条文，其它州说大意）→ 勾选 → 走现成的联名信流程 [FG-SM]：
// 邻居用邮件签名、我们投递、14 天没书面答复发跟进信。董事会还不理：先提 ADR（不带清单），再到 Injunctive relief 填联名信编号，清单和签名带过去。
type Duty = { id: string; label: string; text: string; cite?: string };

const FIELDS: Field[] = [
  { key: "community", label: "Community name" },
  // 日期框：收信端只认 YYYY-MM-DD 这类写法，随手写的 "Jan 20" 会被悄悄丢掉（2026-12-12 测试发现）。
  { key: "deliverBy", label: "Deliver by (for example the date of the board vote)", type: "date" },
  { key: "name", label: "Your name" },
  { key: "home", label: "Your home (address or unit)" },
];

const send = (step: string, ref: string, detail?: string) => {
  const data = JSON.stringify({ flow: "financial_obligations", step, ref, detail });
  if (!navigator.sendBeacon?.("/api/fretgone/event", new Blob([data], { type: "application/json" }))) {
    fetch("/api/fretgone/event", { method: "POST", headers: { "content-type": "application/json" }, body: data, keepalive: true }).catch(() => {});
  }
};

export function FinancialObligationsPreview() {
  const [state, setState] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [values, setValues] = useState<Record<string, string>>({});
  // 聊天 / 搜索框已经问清或听到的内容，自动填进来（见 use-prefill.ts）。
  usePrefill("financial-obligations", (v) => {
    setValues((x) => ({ ...x, ...v }));
    if (v.state) setState(v.state);
  });
  const [draft, setDraft] = useState("");
  const [reference] = useState(() => Math.random().toString(36).slice(2, 10));
  const plan = state ? financialDuties(state) : null;
  const duties: Duty[] = plan?.duties ?? [];

  // 换州时默认全选：四项义务通常一起要。
  useEffect(() => {
    if (!state) return;
    setPicked(financialDuties(state).duties.map((d: Duty) => d.id));
    send("state_chosen", reference, state);
  }, [state, reference]);
  useEffect(() => {
    if (!state) return;
    const items = duties.filter((d) => picked.includes(d.id)).map(dutyLine);
    setDraft(obligationsLetterDraft({ ...values, items }));
  }, [state, picked, values]); // eslint-disable-line react-hooks/exhaustive-deps
  const subject = useMemo(() => (state ? obligationsLetterSubject(state, reference) : ""), [state, reference]);
  const toggle = (id: string) => setPicked((xs) => (xs.includes(id) ? xs.filter((x) => x !== id) : duties.map((d) => d.id).filter((x) => x === id || xs.includes(x))));

  return (
    <div className={styles.idrFields}>
      <div className={styles.recordsNote}>
        <label>
          <span className="sr-only">Select your property state</span>
          <select value={state} onChange={(event) => setState(event.target.value)}>
            <option value="" disabled>
              Select your state
            </option>
            {OBLIGATION_STATES.map((name: string) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </label>
      </div>
      {plan && (
        <>
          <p className={styles.recordsNote}>{plan.intro}</p>
          <fieldset style={{ border: 0, padding: 0, margin: 0, display: "grid", gap: 10, justifyItems: "start", textAlign: "left" }}>
            <legend className="sr-only">What to ask the board for</legend>
            {duties.map((d) => (
              <label key={d.id} style={{ display: "flex", gap: 10, alignItems: "flex-start", width: "100%" }}>
                <input
                  type="checkbox"
                  style={{ width: 20, height: 20, minWidth: 20, flex: "none", margin: 0 }}
                  checked={picked.includes(d.id)}
                  onChange={() => toggle(d.id)}
                />
                <span>
                  <strong>{d.label}.</strong> {d.text}
                  {d.cite ? ` (${d.cite}).` : "."}
                </span>
              </label>
            ))}
          </fieldset>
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
                Offer <a href="#adr-preview">ADR</a>, then ask a court to order the HOA through{" "}
                <a href="#injunctive-relief-preview">Injunctive relief</a>. Give it your letter&apos;s reference and the list and signatures carry over.
              </p>
            </li>
          </ol>
          <FillIn fields={FIELDS} values={values} onChange={(k, v) => setValues((x) => ({ ...x, [k]: v }))} />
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
              disabled={!picked.length}
              onOpen={() => send("draft_click", reference, `${state} ${picked.length}`)}
            />
          </div>
          <p className={styles.freeUseNote}>{picked.length ? "General information, not legal advice." : "Check at least one item above."}</p>
        </>
      )}
    </div>
  );
}
