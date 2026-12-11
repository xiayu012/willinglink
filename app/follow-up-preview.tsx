"use client";

import { useMemo, useState } from "react";
import { DraftLinks } from "./webmail-links";
import { MEETING_STATES } from "@/workers/gmail/special-meeting-states.mjs";
import styles from "./home.module.css";

// 首页浮层：让物业回话（2026-12-10，从 RI 案例 1yejsic 来：物业电话没语音信箱、邮件不回）。
// jimmy 同日纠正：业主是有动力的一方，信由业主自己写给物业、抄送我们（不是写给我们再由我们转达）。
// 两个工作日物业没回，业主的 AI 助理在对方工作时间打物业办公室座机。
const send = (step: string, ref: string, detail?: string) => {
  const data = JSON.stringify({ flow: "follow_up", step, ref, detail });
  if (!navigator.sendBeacon?.("/api/fretgone/event", new Blob([data], { type: "application/json" }))) {
    fetch("/api/fretgone/event", { method: "POST", headers: { "content-type": "application/json" }, body: data, keepalive: true }).catch(() => {});
  }
};

const TEMPLATE = [
  "Hello,",
  "",
  "I own [your address or unit] in [HOA name].",
  "",
  "My request: [one sentence: what you need, and by when]",
  "",
  "I tried your office at [office phone] and have not heard back.",
  "Please reply by email (Reply All) with an answer or a date.",
  "",
  "Thank you,",
  "[Your name]",
].join("\n");

export function FollowUpPreview() {
  const [state, setState] = useState("");
  const [manager, setManager] = useState("");
  const [board, setBoard] = useState("");
  const [draft, setDraft] = useState(TEMPLATE);
  const [reference] = useState(() => Math.random().toString(36).slice(2, 10));
  const subject = useMemo(() => (state ? `Owner request — ${state} [FG-FU-${reference}]` : ""), [state, reference]);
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
              <h3>Email your manager from here</h3>
              <p>This email asks your manager for a clear answer or a date. It goes from your own email address, so they reply to you.</p>
            </li>
            <li>
              <h3>No reply? Our AI calls them</h3>
              <p>After 2 business days without a reply, our AI calls their office during business hours, asks when you will get an answer, and emails you what they said.</p>
            </li>
          </ol>
          <div className={styles.recordsNote}>
            <label>
              <span className="sr-only">Manager email</span>
              <input type="email" placeholder="Manager email" value={manager} onChange={(event) => setManager(event.target.value)} />
            </label>
            <label>
              <span className="sr-only">Board email (copy)</span>
              <input type="email" placeholder="Board email (copy, optional)" value={board} onChange={(event) => setBoard(event.target.value)} />
            </label>
          </div>
          <div className={styles.idrDraftWrap}>
            <textarea className={styles.idrDraft} aria-label="Editable email to your manager" rows={11} value={draft} onChange={(event) => setDraft(event.target.value)} />
            <DraftLinks className={styles.idrOpenMail} to={manager} cc={[board.trim(), "contact@fretgone.com"].filter(Boolean).join(",")} subject={subject} body={draft} onOpen={() => send("draft_click", reference)} />
          </div>
        </>
      )}
    </div>
  );
}
