"use client";

import { useEffect, useMemo, useState } from "react";
import { usePrefill } from "./use-prefill";
import { DraftLinks } from "./webmail-links";
import { FillIn, type Field } from "./fill-in";
import {
  OBLIGATION_STATES,
  dutyLine,
  financialDuties,
  injunctiveDraft,
  injunctiveRoute,
  injunctiveSubject,
} from "@/workers/gmail/financial-obligations.mjs";
import { PRESUIT_STATES } from "@/workers/gmail/presuit-offer.mjs";
import styles from "./home.module.css";

// 首页浮层：Injunctive relief，放在 ADR 旁边（jimmy 2026-12-12）。
// 请法院命令 HOA 履行法律或章程规定的义务。FretGone 不能下命令，只帮业主准备去申请。
// 要命令什么：可以直接勾选和「履行财务义务」同一份清单，也可以自己写；之前联名信的编号填上，事项和签名记录自动继承。
type Duty = { id: string; label: string; text: string; cite?: string };
type Step = { title: string; text: string };

const FIELDS: Field[] = [
  { key: "other", label: "Anything else the HOA must do, one per line", multiline: true },
  { key: "hoa", label: "HOA name" },
  { key: "earlier", label: "Earlier FretGone reference, like FG-SM-ab12cd34 (if any)" },
  { key: "tried", label: "What you already tried (letters, IDR, ADR, dates)", multiline: true },
  { key: "name", label: "Your name" },
  { key: "home", label: "Your home (address or unit)" },
];

const send = (step: string, ref: string, detail?: string) => {
  const data = JSON.stringify({ flow: "injunctive_relief", step, ref, detail });
  if (!navigator.sendBeacon?.("/api/fretgone/event", new Blob([data], { type: "application/json" }))) {
    fetch("/api/fretgone/event", { method: "POST", headers: { "content-type": "application/json" }, body: data, keepalive: true }).catch(() => {});
  }
};

export function InjunctiveReliefPreview() {
  const [state, setState] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [values, setValues] = useState<Record<string, string>>({});
  // 聊天 / 搜索框已经问清或听到的内容，自动填进来（见 use-prefill.ts）。
  usePrefill("injunctive-relief", (v) => {
    setValues((x) => ({ ...x, ...v }));
    if (v.state) setState(v.state);
  });
  const [draft, setDraft] = useState("");
  const [reference] = useState(() => Math.random().toString(36).slice(2, 10));
  const route: { headline: string; steps: Step[] } | null = state ? injunctiveRoute(state) : null;
  const duties: Duty[] = state ? financialDuties(state).duties : [];

  useEffect(() => {
    if (state) send("state_chosen", reference, state);
  }, [state, reference]);
  useEffect(() => {
    if (!state) return;
    const other = (values.other || "").split("\n").map((l) => l.replace(/^\s*[-*•\d.)]+\s*/, "").trim()).filter(Boolean);
    const orders = [...duties.filter((d) => picked.includes(d.id)).map(dutyLine), ...other];
    setDraft(injunctiveDraft({ hoa: values.hoa, earlier: values.earlier, tried: (values.tried || "").replace(/\s+/g, " ").trim(), name: values.name, home: values.home, orders }));
  }, [state, picked, values]); // eslint-disable-line react-hooks/exhaustive-deps
  const subject = useMemo(() => (state ? injunctiveSubject(state, reference) : ""), [state, reference]);
  const toggle = (id: string) => setPicked((xs) => (xs.includes(id) ? xs.filter((x) => x !== id) : duties.map((d) => d.id).filter((x) => x === id || xs.includes(x))));
  const hasOrder = picked.length > 0 || Boolean((values.other || "").trim()) || /FG-SM-/i.test(values.earlier || "");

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
      {route && (
        <>
          <p className={styles.recordsNote}>{route.headline}</p>
          {PRESUIT_STATES.includes(state) && (
            <p className={styles.recordsNote}>
              In {state}{state === "Wisconsin" ? " condominiums" : ""}, a written offer comes before most lawsuits between an owner and the association. <a href="#presuit-offer-preview">Prepare the offer first</a>.
            </p>
          )}
          <ol className={styles.processList}>
            {route.steps.map((step) => (
              <li key={step.title}>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
          <p className={styles.recordsNote}>What should the court order the HOA to do?</p>
          <fieldset style={{ border: 0, padding: 0, margin: 0, display: "grid", gap: 10, justifyItems: "start", textAlign: "left" }}>
            <legend className="sr-only">Financial obligations</legend>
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
              disabled={!hasOrder}
              onOpen={() => send("draft_click", reference, state)}
            />
          </div>
          <p className={styles.freeUseNote}>
            {hasOrder
              ? "FretGone cannot order your HOA; a court decides. General information, not legal advice."
              : "Check an item, write what the HOA must do, or give your joint letter's reference."}
          </p>
        </>
      )}
    </div>
  );
}
