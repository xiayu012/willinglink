"use client";

import { useEffect, useMemo, useState } from "react";
import { usePrefill } from "./use-prefill";
import { DraftLinks } from "./webmail-links";
import { FillIn, type Field } from "./fill-in";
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

// 不填也能发（jimmy 2026-12-11）：信由填写框生成，没填的整句省掉。格式和收信程序 parseDirectBody 对得上。
function letter(v: Record<string, string>) {
  const own = v.home || v.hoa ? `I own ${v.home || "a home"}${v.hoa ? ` in ${v.hoa}` : ""}.` : "";
  return [
    "Hello,",
    "",
    ...(own ? [own, ""] : []),
    ...(v.request ? [`My request: ${v.request.replace(/\s+/g, " ").trim()}`, ""] : []),
    v.phone ? `I tried your office at ${v.phone} and have not heard back.` : "I have not heard back.",
    "Please reply with an answer or a date. Use Reply All.",
    "",
    "Thank you,",
    ...(v.name ? [v.name] : []),
  ].join("\n").replace(/\n+$/, "");
}

const FIELDS: Field[] = [
  { key: "request", label: "What you need, and by when", multiline: true },
  { key: "phone", label: "Their office phone (our AI calls it if they stay silent)", type: "tel" },
  { key: "home", label: "Your address or unit" },
  { key: "hoa", label: "HOA name" },
  { key: "name", label: "Your name" },
];

export function FollowUpPreview() {
  const [state, setState] = useState("");
  const [manager, setManager] = useState("");
  const [board, setBoard] = useState("");
  const [values, setValues] = useState<Record<string, string>>({});
  // 聊天 / 搜索框已经问清或听到的内容，自动填进来（见 use-prefill.ts）。
  usePrefill("follow-up", (v, all) => {
    setValues((x) => ({ ...x, ...v }));
    if (v.state) setState(v.state);
  });
  const [draft, setDraft] = useState(letter({}));
  useEffect(() => setDraft(letter(values)), [values]);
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
              <h3>Email your manager</h3>
              <p>They reply to you directly.</p>
            </li>
            <li>
              <h3>No reply in 2 business days</h3>
              <p>Our AI calls their office and emails you what they said.</p>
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
          <FillIn fields={FIELDS} values={values} onChange={(k, v) => setValues((x) => ({ ...x, [k]: v }))} />
          <div className={styles.idrDraftWrap}>
            <textarea className={styles.idrDraft} aria-label="Editable email to your manager" rows={11} value={draft} onChange={(event) => setDraft(event.target.value)} />
            <DraftLinks className={styles.idrOpenMail} to={manager} cc={[board.trim(), "contact@fretgone.com"].filter(Boolean).join(",")} subject={subject} body={draft} onOpen={() => send("draft_click", reference)} />
          </div>
        </>
      )}
    </div>
  );
}
