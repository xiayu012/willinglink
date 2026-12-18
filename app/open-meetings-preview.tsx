"use client";

import { useEffect, useState } from "react";
import { usePrefill } from "./use-prefill";
import { DraftLinks } from "./webmail-links";
import { FillIn, type Field } from "./fill-in";
import { MEETING_STATES } from "@/workers/gmail/special-meeting-states.mjs";
import { openMeetingsLetter, MEETING_PROBLEMS } from "@/workers/gmail/open-meetings.mjs";
import styles from "./home.module.css";

// 首页浮层：董事会不开会、不通知、不让旁听、不给会议记录（2026-12-17，语义近邻里这类帖子很多）。没有后台流程：业主从自己的邮箱发。
// 加州多引读过原文的 Civil Code §§4910、4920、4925、4950。
const send = (step: string, ref: string, detail?: string) => {
  const data = JSON.stringify({ flow: "open_meetings", step, ref, detail });
  if (!navigator.sendBeacon?.("/api/fretgone/event", new Blob([data], { type: "application/json" }))) {
    fetch("/api/fretgone/event", { method: "POST", headers: { "content-type": "application/json" }, body: data, keepalive: true }).catch(() => {});
  }
};

const FIELDS: Field[] = [
  { key: "since", label: "Since when this has been going on (e.g. March 2024)" },
  { key: "hoaName", label: "HOA name" },
  { key: "name", label: "Your name" },
  { key: "home", label: "Your address or unit" },
];

export function OpenMeetingsPreview() {
  const [state, setState] = useState("");
  const [problems, setProblems] = useState<string[]>([]);
  const [to, setTo] = useState("");
  const [values, setValues] = useState<Record<string, string>>({});
  // 聊天 / 搜索框已经问清或听到的内容，自动填进来（见 use-prefill.ts）。
  usePrefill("open-meetings", (v, all) => {
    setValues((x) => ({ ...x, ...v }));
    if (v.state) setState(v.state);
    if (Array.isArray(all.problems)) setProblems(all.problems);
    if (v.to) setTo(v.to);
  });
  const [draft, setDraft] = useState("");
  const [reference] = useState(() => Math.random().toString(36).slice(2, 10));
  useEffect(() => {
    if (state) setDraft(openMeetingsLetter({ ...values, problems, state }));
  }, [state, problems, values]);
  const toggle = (key: string) => setProblems((p) => (p.includes(key) ? p.filter((k) => k !== key) : [...p, key]));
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
              <h3>Ask for the meeting, the notice and the minutes</h3>
              <p>The letter asks the board for the date of its next meeting and its agenda, whether owners may attend and speak, and the minutes of the last 12 months.</p>
            </li>
            <li>
              <h3>{state === "California" ? "California requires open, noticed meetings" : "Put it in writing"}</h3>
              <p>{state === "California" ? "Four days' notice with an agenda, owners may attend and speak, no decisions outside a meeting, and minutes within 30 days. We cite it." : "We ask the board to say in writing when it meets, how owners are told, and to share the minutes."}</p>
            </li>
            <li>
              <h3>Still nothing?</h3>
              <p>Call a special meeting or ask directors to be removed with the tools already on this page.</p>
            </li>
          </ol>
          <div className={styles.recordsNote}>
            {Object.entries(MEETING_PROBLEMS as Record<string, string>).map(([key, label]) => (
              <label key={key} style={{ display: "flex", gap: 10, alignItems: "center", minHeight: 44 }}>
                <input type="checkbox" checked={problems.includes(key)} onChange={() => toggle(key)} style={{ width: 20, height: 20 }} />
                <span>{label}</span>
              </label>
            ))}
            <input type="email" multiple placeholder="Board and manager emails" value={to} onChange={(event) => setTo(event.target.value)} />
          </div>
          <FillIn fields={FIELDS} values={values} onChange={(k, v) => setValues((x) => ({ ...x, [k]: v }))} />
          <div className={styles.idrDraftWrap}>
            <textarea className={styles.idrDraft} aria-label="Editable request about board meetings" rows={16} value={draft} onChange={(event) => setDraft(event.target.value)} />
            <DraftLinks watch className={styles.idrOpenMail} to={to} subject="Request: board meeting notice, attendance and minutes" body={draft} onOpen={() => send("draft_click", reference, state)} />
          </div>
        </>
      )}
    </div>
  );
}
