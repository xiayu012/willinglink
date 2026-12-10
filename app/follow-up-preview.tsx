"use client";

import { useMemo, useState } from "react";
import { DraftLinks } from "./webmail-links";
import { MEETING_STATES } from "@/workers/gmail/special-meeting-states.mjs";
import styles from "./home.module.css";

// 首页浮层：让物业回话（2026-12-10，从 RI 案例 1yejsic 来：物业电话没语音信箱、邮件不回）。
// 业主写一句要什么 → 我们发给物业 → 两个工作日没回，业主的 AI 助理在对方工作时间打物业办公室座机。
const send = (step: string, ref: string, detail?: string) => {
  const data = JSON.stringify({ flow: "follow_up", step, ref, detail });
  if (!navigator.sendBeacon?.("/api/fretgone/event", new Blob([data], { type: "application/json" }))) {
    fetch("/api/fretgone/event", { method: "POST", headers: { "content-type": "application/json" }, body: data, keepalive: true }).catch(() => {});
  }
};

const TEMPLATE = [
  "Hello FretGone,",
  "",
  "HOA name: ",
  "Manager email: ",
  "Manager office phone: ",
  "What you need (one sentence): ",
  "",
  "Your name: ",
  "Your home (address or unit): ",
].join("\n");

export function FollowUpPreview() {
  const [state, setState] = useState("");
  const [draft, setDraft] = useState(TEMPLATE);
  const [reference] = useState(() => Math.random().toString(36).slice(2, 10));
  const subject = useMemo(() => (state ? `Get the manager to answer — ${state} [FG-FU-${reference}]` : ""), [state, reference]);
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
              <h3>We email your manager today</h3>
              <p>One clear request, with you copied. Their reply comes straight to you.</p>
            </li>
            <li>
              <h3>No answer in 2 business days?</h3>
              <p>Your AI assistant calls their office during business hours, asks when you will get an answer, and emails you what they said. Office lines only.</p>
            </li>
          </ol>
          <div className={styles.idrDraftWrap}>
            <textarea className={styles.idrDraft} aria-label="Editable email to FretGone" rows={10} value={draft} onChange={(event) => setDraft(event.target.value)} />
            <DraftLinks className={styles.idrOpenMail} to="contact@fretgone.com" subject={subject} body={draft} onOpen={() => send("draft_click", reference)} />
          </div>
        </>
      )}
    </div>
  );
}
