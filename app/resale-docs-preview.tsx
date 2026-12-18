"use client";

import { useEffect, useState } from "react";
import { usePrefill } from "./use-prefill";
import { DraftLinks } from "./webmail-links";
import { FillIn, type Field } from "./fill-in";
import { MEETING_STATES } from "@/workers/gmail/special-meeting-states.mjs";
import { DOCS, resaleDocsLetter } from "@/workers/gmail/resale-docs.mjs";
import styles from "./home.module.css";

// 首页浮层：卖房、贷款要 HOA 的文件和结算单（2026-12-16，覆盖地图缺口二）。没有后台流程：业主从自己的邮箱发给董事会和物业。
// 加州（§4530）和佛州公寓（§718.116(8)）有读过原文的期限，其他州只写成交日期和请求日期。
const send = (step: string, ref: string, detail?: string) => {
  const data = JSON.stringify({ flow: "resale_docs", step, ref, detail });
  if (!navigator.sendBeacon?.("/api/fretgone/event", new Blob([data], { type: "application/json" }))) {
    fetch("/api/fretgone/event", { method: "POST", headers: { "content-type": "application/json" }, body: data, keepalive: true }).catch(() => {});
  }
};

const FIELDS: Field[] = [
  { key: "property", label: "The home you are selling (address)" },
  { key: "closingDate", label: "Closing date (e.g. January 15)" },
  { key: "buyerName", label: "Buyer's name, if you want it in the letter" },
  { key: "hoaName", label: "HOA name" },
  { key: "name", label: "Your name" },
  { key: "home", label: "Your address or unit" },
];
const LABELS: Record<string, string> = {
  governing: "Governing documents (declaration or CC&Rs, bylaws, rules)",
  assessments: "Statement of assessments, unpaid amounts, fines and fees on my account",
  budget: "Budget, reserve study and financial statements",
  violations: "Unresolved violation notices",
  insurance: "Summary of the association's insurance",
  minutes: "Board meeting minutes for the past 12 months",
  lender: "The lender's questionnaire (I will attach it)",
};

export function ResaleDocsPreview() {
  const [state, setState] = useState("");
  const [condo, setCondo] = useState(false);
  const [picked, setPicked] = useState<string[]>(["governing", "assessments"]);
  const [to, setTo] = useState("");
  const [values, setValues] = useState<Record<string, string>>({});
  // 聊天 / 搜索框已经问清或听到的内容，自动填进来（见 use-prefill.ts）。
  usePrefill("resale-docs", (v, all) => {
    setValues((x) => ({ ...x, ...v }));
    if (v.state) setState(v.state);
    if (typeof all.condo === "boolean") setCondo(all.condo);
    if (Array.isArray(all.docs)) setPicked(all.docs);
    if (v.to) setTo(v.to);
  });
  const [draft, setDraft] = useState("");
  const [reference] = useState(() => Math.random().toString(36).slice(2, 10));
  useEffect(() => {
    if (state) setDraft(resaleDocsLetter({ ...values, state, condo, docs: picked }));
  }, [state, condo, picked, values]);
  const toggle = (k: string) => setPicked((p) => (p.includes(k) ? p.filter((x) => x !== k) : [...p, k]));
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
              <h3>Ask in writing, before closing</h3>
              <p>Your buyer, lender and title company need the HOA&apos;s documents and a statement of what you owe.</p>
            </li>
            <li>
              <h3>{state === "California" ? "10 days" : state === "Florida" ? "10 business days" : state === "Illinois" ? "10 business days (condominium)" : state === "Texas" ? "10 business days (owners' association)" : "A date before closing"}</h3>
              <p>{state === "California" ? "California requires the association to deliver them within 10 days of a written request." : state === "Florida" ? "A Florida association, condominium or HOA, must issue the estoppel certificate within 10 business days of a written request." : state === "Illinois" ? "An Illinois condominium must furnish the resale information within 10 business days of a written request." : state === "Texas" ? "A Texas property owners' association must deliver the resale certificate and documents by the 10th business day after a written request. Condominiums have their own rule, which we have not read." : "We put your closing date in the letter and ask for the documents by a date before it."}</p>
            </li>
          </ol>
          <div className={styles.recordsNote}>
            {(state === "Florida" || state === "Illinois" || state === "Texas") && (
              <label style={{ display: "flex", gap: 10, alignItems: "center", minHeight: 44 }}>
                <input type="checkbox" checked={condo} onChange={(event) => setCondo(event.target.checked)} style={{ width: 20, height: 20 }} />
                <span>{state === "Texas" ? "My home is in a condominium (not a property owners' association)." : "My home is in a condominium (not a townhome HOA)."}</span>
              </label>
            )}
            <p>What do you need?</p>
            {Object.keys(DOCS).map((k) => (
              <label key={k} style={{ display: "flex", gap: 10, alignItems: "center", minHeight: 44 }}>
                <input type="checkbox" checked={picked.includes(k)} onChange={() => toggle(k)} style={{ width: 20, height: 20 }} />
                <span>{LABELS[k]}</span>
              </label>
            ))}
            <input type="email" multiple placeholder="Board and manager emails" value={to} onChange={(event) => setTo(event.target.value)} />
          </div>
          <FillIn fields={FIELDS} values={values} onChange={(k, v) => setValues((x) => ({ ...x, [k]: v }))} />
          <div className={styles.idrDraftWrap}>
            <textarea className={styles.idrDraft} aria-label="Editable request for HOA documents" rows={15} value={draft} onChange={(event) => setDraft(event.target.value)} />
            <DraftLinks watch className={styles.idrOpenMail} to={to} subject="Request for HOA documents for the sale of my home" body={draft} onOpen={() => send("draft_click", reference, state)} />
          </div>
        </>
      )}
    </div>
  );
}
