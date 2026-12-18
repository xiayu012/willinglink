"use client";

import { useEffect, useState } from "react";
import { usePrefill } from "./use-prefill";
import { DraftLinks } from "./webmail-links";
import { FillIn, type Field } from "./fill-in";
import { MEETING_STATES } from "@/workers/gmail/special-meeting-states.mjs";
import { CHANGES, changeRequestLetter } from "@/workers/gmail/change-request.mjs";
import styles from "./home.module.css";

// 首页浮层：申请批准修改自己的单元（2026-12-16，覆盖地图缺口四：空调、太阳能、烘干机排气、网线、安全纱窗）。
// 没有后台流程：业主从自己的邮箱发给董事会和物业。残疾相关的需要多一段联邦公平住房法；加州多一段 §4765（读过原文）。
const send = (step: string, ref: string, detail?: string) => {
  const data = JSON.stringify({ flow: "change_request", step, ref, detail });
  if (!navigator.sendBeacon?.("/api/fretgone/event", new Blob([data], { type: "application/json" }))) {
    fetch("/api/fretgone/event", { method: "POST", headers: { "content-type": "application/json" }, body: data, keepalive: true }).catch(() => {});
  }
};

const FIELDS: Field[] = [
  { key: "details", label: "What you plan to do (e.g. a ductless mini-split on the back wall)" },
  { key: "applied", label: "Optional: when you applied (e.g. October 2)" },
  { key: "approval", label: "Optional: when they approved it in writing, if they did (e.g. October 20)" },
  { key: "interim", label: "Optional: what you want to do until they decide (e.g. keep my window unit in my bedroom)" },
  { key: "hoaName", label: "HOA name" },
  { key: "name", label: "Your name" },
  { key: "home", label: "Your address or unit" },
];
const LABELS: Record<string, string> = {
  ac: "Air conditioner",
  solar: "Solar panels",
  dryer: "Dryer vent",
  internet: "Internet or cable line",
  screens: "Security screens or doors",
  fence: "Fence",
  exterior: "Exterior change (paint, windows, doors, landscaping)",
  animal: "Assistance animal (exception to the pet rules)",
  other: "Something else",
};

export function ChangeRequestPreview() {
  const [state, setState] = useState("");
  const [change, setChange] = useState("ac");
  const [disability, setDisability] = useState(false);
  const [to, setTo] = useState("");
  const [values, setValues] = useState<Record<string, string>>({});
  // 聊天 / 搜索框已经问清或听到的内容，自动填进来（见 use-prefill.ts）。
  usePrefill("change-request", (v, all) => {
    setValues((x) => ({ ...x, ...v }));
    if (v.state) setState(v.state);
    if (typeof all.change === "string" && all.change) setChange(all.change as never);
    if (typeof all.disability === "boolean") setDisability(all.disability);
    if (v.to) setTo(v.to);
  });
  const [draft, setDraft] = useState("");
  const [reference] = useState(() => Math.random().toString(36).slice(2, 10));
  useEffect(() => {
    if (state) setDraft(changeRequestLetter({ ...values, state, change, disability }));
  }, [state, change, disability, values]);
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
              <h3>Ask in writing</h3>
              <p>Describe the change, ask for a written decision by a date, and ask how the board reviews requests like this.</p>
            </li>
            <li>
              <h3>{state === "California" ? "A written decision, with reasons" : "If it says no"}</h3>
              <p>{state === "California" ? "California requires the board to decide in good faith, in writing, with reasons, and to reconsider at an open meeting if you ask." : "Ask for the reasons in writing and how to ask the board to reconsider."}</p>
            </li>
          </ol>
          <div className={styles.recordsNote}>
            <label>
              <span>What do you want to change?</span>
              <select value={change} onChange={(event) => setChange(event.target.value)}>
                {Object.keys(CHANGES).map((k) => (
                  <option key={k} value={k}>
                    {LABELS[k]}
                  </option>
                ))}
              </select>
            </label>
            <label style={{ display: "flex", gap: 10, alignItems: "center", minHeight: 44 }}>
              <input type="checkbox" checked={disability} onChange={(event) => setDisability(event.target.checked)} style={{ width: 20, height: 20 }} />
              <span>I need this because of a disability or medical condition. Add a reasonable accommodation request.</span>
            </label>
            <input type="email" multiple placeholder="Board and manager emails" value={to} onChange={(event) => setTo(event.target.value)} />
          </div>
          <FillIn fields={FIELDS} values={values} onChange={(k, v) => setValues((x) => ({ ...x, [k]: v }))} />
          <div className={styles.idrDraftWrap}>
            <textarea className={styles.idrDraft} aria-label="Editable request to approve a change" rows={15} value={draft} onChange={(event) => setDraft(event.target.value)} />
            <DraftLinks watch className={styles.idrOpenMail} to={to} subject="Request to approve a change to my home" body={draft} onOpen={() => send("draft_click", reference, state)} />
          </div>
        </>
      )}
    </div>
  );
}
