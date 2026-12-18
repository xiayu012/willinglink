"use client";

import { useEffect, useState } from "react";
import { usePrefill } from "./use-prefill";
import { DraftLinks } from "./webmail-links";
import { FillIn, type Field } from "./fill-in";
import { MEETING_STATES } from "@/workers/gmail/special-meeting-states.mjs";
import { conflictNoticeLetter } from "@/workers/gmail/conflict-notice.mjs";
import styles from "./home.module.css";

// 首页浮层：董事或管理公司和承包商有利益关系（2026-12-16，覆盖地图缺口六）。没有后台流程：业主从自己的邮箱发给董事会和物业。
// 佛州公寓多一段读过原文的 §718.3027；其他州不写条文。
const send = (step: string, ref: string, detail?: string) => {
  const data = JSON.stringify({ flow: "conflict_notice", step, ref, detail });
  if (!navigator.sendBeacon?.("/api/fretgone/event", new Blob([data], { type: "application/json" }))) {
    fetch("/api/fretgone/event", { method: "POST", headers: { "content-type": "application/json" }, body: data, keepalive: true }).catch(() => {});
  }
};

const FIELDS: Field[] = [
  { key: "work", label: "What the work or contract is (e.g. the roof replacement)" },
  { key: "vendor", label: "The company (e.g. Top Roofing LLC)" },
  { key: "amount", label: "Amount, if you know it (e.g. $120,000)" },
  { key: "connection", label: "The connection you have heard of (e.g. the owner of the company is the president's brother)" },
  { key: "hoaName", label: "HOA name" },
  { key: "name", label: "Your name" },
  { key: "home", label: "Your address or unit" },
];

export function ConflictNoticePreview() {
  const [state, setState] = useState("");
  const [condo, setCondo] = useState(false);
  const [to, setTo] = useState("");
  const [values, setValues] = useState<Record<string, string>>({});
  // 聊天 / 搜索框已经问清或听到的内容，自动填进来（见 use-prefill.ts）。
  usePrefill("conflict-notice", (v, all) => {
    setValues((x) => ({ ...x, ...v }));
    if (v.state) setState(v.state);
    if (typeof all.state === "string" && all.state) setState(all.state as never);
    if (typeof all.condo === "boolean") setCondo(all.condo);
    if (v.to) setTo(v.to);
  });
  const [draft, setDraft] = useState("");
  const [reference] = useState(() => Math.random().toString(36).slice(2, 10));
  useEffect(() => {
    if (state) setDraft(conflictNoticeLetter({ ...values, state, condo }));
  }, [state, condo, values]);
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
              <h3>Ask the board to say it on the record</h3>
              <p>Ask whether any director, relative or the manager has an interest in the vendor, and for the contract and every bid.</p>
            </li>
            <li>
              <h3>{state === "Florida" ? "Florida condominiums have a process" : "Ask for it on the agenda"}</h3>
              <p>{state === "Florida" ? "A Florida condominium board must follow a disclosure and two-thirds vote process, and owners can vote to cancel the contract." : "Ask for the contract to be put on the next meeting agenda, with the documents attached."}</p>
            </li>
          </ol>
          <div className={styles.recordsNote}>
            {state === "Florida" && (
              <label style={{ display: "flex", gap: 10, alignItems: "center", minHeight: 44 }}>
                <input type="checkbox" checked={condo} onChange={(event) => setCondo(event.target.checked)} style={{ width: 20, height: 20 }} />
                <span>My home is in a condominium (not a townhome HOA).</span>
              </label>
            )}
            <input type="email" multiple placeholder="Board and manager emails" value={to} onChange={(event) => setTo(event.target.value)} />
          </div>
          <FillIn fields={FIELDS} values={values} onChange={(k, v) => setValues((x) => ({ ...x, [k]: v }))} />
          <div className={styles.idrDraftWrap}>
            <textarea className={styles.idrDraft} aria-label="Editable conflict of interest letter" rows={15} value={draft} onChange={(event) => setDraft(event.target.value)} />
            <DraftLinks watch className={styles.idrOpenMail} to={to} subject="Request: any connection between the board or manager and this vendor" body={draft} onOpen={() => send("draft_click", reference, state)} />
          </div>
        </>
      )}
    </div>
  );
}
