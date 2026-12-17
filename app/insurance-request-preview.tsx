"use client";

import { useEffect, useState } from "react";
import { DraftLinks } from "./webmail-links";
import { FillIn, type Field } from "./fill-in";
import { MEETING_STATES } from "@/workers/gmail/special-meeting-states.mjs";
import { insuranceRequestLetter, INSURANCE_NEEDS } from "@/workers/gmail/insurance-request.mjs";
import styles from "./home.module.css";

// 首页浮层：协会保险（2026-12-17，覆盖地图缺口约 560 帖）。没有后台流程；加州多引读过原文的 Civil Code §5300(b)(9)。
const send = (step: string, ref: string, detail?: string) => {
  const data = JSON.stringify({ flow: "insurance_request", step, ref, detail });
  if (!navigator.sendBeacon?.("/api/fretgone/event", new Blob([data], { type: "application/json" }))) {
    fetch("/api/fretgone/event", { method: "POST", headers: { "content-type": "application/json" }, body: data, keepalive: true }).catch(() => {});
  }
};

const FIELDS: Field[] = [
  { key: "claimNote", label: "If there is a claim, what it was (e.g. the October water loss)" },
  { key: "hoaName", label: "HOA name" },
  { key: "name", label: "Your name" },
  { key: "home", label: "Your address or unit" },
];

export function InsuranceRequestPreview() {
  const [state, setState] = useState("");
  const [needs, setNeeds] = useState<string[]>([]);
  const [to, setTo] = useState("");
  const [values, setValues] = useState<Record<string, string>>({});
  const [draft, setDraft] = useState("");
  const [reference] = useState(() => Math.random().toString(36).slice(2, 10));
  useEffect(() => {
    if (state) setDraft(insuranceRequestLetter({ ...values, needs, state }));
  }, [state, needs, values]);
  const toggle = (key: string) => setNeeds((p) => (p.includes(key) ? p.filter((k) => k !== key) : [...p, key]));
  return (
    <div className={styles.idrFields}>
      <div className={styles.recordsNote}>
        <label>
          <span className="sr-only">Select your property state</span>
          <select value={state} onChange={(event) => { setState(event.target.value); send("state_chosen", reference, event.target.value); }}>
            <option value="" disabled>
              Select your state
            </option>
            {MEETING_STATES.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </label>
      </div>
      {state && (
        <>
          <ol className={styles.processList}>
            <li>
              <h3>See what the association insures</h3>
              <p>The master policy decides what you must insure yourself. The letter asks for the declarations page, the limits and the deductible, and what is covered inside your unit.</p>
            </li>
            <li>
              <h3>{state === "California" ? "California gives you the right to see the policies" : "Ask for the proof you need"}</h3>
              <p>{state === "California" ? "The association must summarize its insurance each year and let members review and copy the policies. We cite it." : "If a lender or buyer needs it, we ask for a certificate of insurance. If your fees jumped, we ask what changed."}</p>
            </li>
          </ol>
          <div className={styles.recordsNote}>
            {Object.entries(INSURANCE_NEEDS as Record<string, string>).map(([key, label]) => (
              <label key={key} style={{ display: "flex", gap: 10, alignItems: "center", minHeight: 44 }}>
                <input type="checkbox" checked={needs.includes(key)} onChange={() => toggle(key)} style={{ width: 20, height: 20 }} />
                <span>{label}</span>
              </label>
            ))}
            <input type="email" multiple placeholder="Board and manager emails" value={to} onChange={(event) => setTo(event.target.value)} />
          </div>
          <FillIn fields={FIELDS} values={values} onChange={(k, v) => setValues((x) => ({ ...x, [k]: v }))} />
          <div className={styles.idrDraftWrap}>
            <textarea className={styles.idrDraft} aria-label="Editable request about association insurance" rows={16} value={draft} onChange={(event) => setDraft(event.target.value)} />
            <DraftLinks className={styles.idrOpenMail} to={to} subject="Request: the association's insurance policies" body={draft} onOpen={() => send("draft_click", reference, state)} />
          </div>
        </>
      )}
    </div>
  );
}
