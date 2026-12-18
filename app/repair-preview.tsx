"use client";

import { useEffect, useMemo, useState } from "react";
import { usePrefill } from "./use-prefill";
import { DraftLinks } from "./webmail-links";
import { FillIn, type Field } from "./fill-in";
import { MEETING_STATES } from "@/workers/gmail/special-meeting-states.mjs";
import { repairLetter } from "@/workers/gmail/repair.mjs";
import styles from "./home.module.css";

// 首页浮层：把维修办下来（2026-12-11，CA 阳台门漏水三年、CT 公共门坏了没人排期）。业主写给董事会和物业，抄送我们记期限。
const send = (step: string, ref: string, detail?: string) => {
  const data = JSON.stringify({ flow: "repair", step, ref, detail });
  if (!navigator.sendBeacon?.("/api/fretgone/event", new Blob([data], { type: "application/json" }))) {
    fetch("/api/fretgone/event", { method: "POST", headers: { "content-type": "application/json" }, body: data, keepalive: true }).catch(() => {});
  }
};

const FIELDS: Field[] = [
  { key: "problem", label: "What needs fixing (e.g. rain comes in at the balcony door)" },
  { key: "where", label: "Where (e.g. Unit 3B balcony)" },
  { key: "firstReported", label: "When you first reported it (e.g. March 2023)" },
  { key: "history", label: "Requests since then, one per line (date and how)", multiline: true },
  { key: "damage", label: "Damage so far (e.g. warped flooring)" },
  { key: "access", label: "When they can get in (e.g. weekdays after 5 p.m.)" },
  { key: "hoaName", label: "HOA name" },
  { key: "name", label: "Your name" },
  { key: "home", label: "Your address or unit" },
];

export function RepairPreview() {
  const [state, setState] = useState("");
  const [to, setTo] = useState("");
  const [values, setValues] = useState<Record<string, string>>({});
  // 聊天 / 搜索框已经问清或听到的内容，自动填进来（见 use-prefill.ts）。
  usePrefill("repair", (v, all) => {
    setValues((x) => ({ ...x, ...v }));
    if (v.state) setState(v.state);
    if (typeof all.urgent === "boolean") setUrgent(all.urgent);
    if (v.to) setTo(v.to);
  });
  const [draft, setDraft] = useState("");
  const [reference] = useState(() => Math.random().toString(36).slice(2, 10));
  const [urgent, setUrgent] = useState(false);
  useEffect(() => { if (state) setDraft(repairLetter({ ...values, urgent })); }, [state, values, urgent]);
  const subject = useMemo(() => (state ? `${urgent ? "Urgent repair request" : "Repair request"} — ${state} [FG-RP-${reference}]` : ""), [state, reference, urgent]);
  const fields = urgent
    ? [...FIELDS.slice(0, 2), { key: "cannot", label: "What you can't do because of it (e.g. I can't use any water)" }, { key: "tempFix", label: "Temporary fix you want to arrange (e.g. my plumber clearing the line)" }, ...FIELDS.slice(2)]
    : FIELDS;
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
              <h3>Send a written repair request</h3>
              <p>With the dates you already asked, and a date to answer by.</p>
            </li>
            <li>
              <h3>{urgent ? "No answer in 2 days" : "No answer in 14 days"}</h3>
              <p>{state === "California" ? "We send you a meet-and-confer request. The board can't refuse it." : "We send you a follow-up letter."}</p>
            </li>
          </ol>
          <div className={styles.recordsNote}>
            <label>
              <span className="sr-only">Board and manager emails</span>
              <input type="email" multiple placeholder="Board and manager emails" value={to} onChange={(event) => setTo(event.target.value)} />
            </label>
          </div>
          <label className={styles.recordsNote} style={{ display: "flex", gap: 10, alignItems: "center", minHeight: 44 }}>
            <input type="checkbox" checked={urgent} onChange={(event) => setUrgent(event.target.checked)} style={{ width: 20, height: 20 }} />
            <span>It&apos;s urgent: sewage, no water, no heat, or an active leak. The board gets 2 days instead of 14.</span>
          </label>
          <FillIn fields={fields} values={values} onChange={(k, v) => setValues((x) => ({ ...x, [k]: v }))} />
          <div className={styles.idrDraftWrap}>
            <textarea className={styles.idrDraft} aria-label="Editable repair request to your board" rows={14} value={draft} onChange={(event) => setDraft(event.target.value)} />
            <DraftLinks className={styles.idrOpenMail} to={to} cc="contact@fretgone.com" subject={subject} body={draft} onOpen={() => send("draft_click", reference, state)} />
          </div>
        </>
      )}
    </div>
  );
}
