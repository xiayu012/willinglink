"use client";

import { useEffect, useState } from "react";
import { usePrefill } from "./use-prefill";
import { DraftLinks } from "./webmail-links";
import { FillIn, type Field } from "./fill-in";
import { MEETING_STATES } from "@/workers/gmail/special-meeting-states.mjs";
import { managementCompanyLetter, MGMT_PROBLEMS } from "@/workers/gmail/management-company.mjs";
import styles from "./home.module.css";

// 首页浮层：管理公司不作为或想换掉（2026-12-16）。业主不能直接炒管理公司，那是董事会的权力；
// 业主的杠杆是看合同、看钱、把续约或更换排上议程，再往上是首页已有的召开特别会议和罢免董事。
const send = (step: string, ref: string, detail?: string) => {
  const data = JSON.stringify({ flow: "management_company", step, ref, detail });
  if (!navigator.sendBeacon?.("/api/fretgone/event", new Blob([data], { type: "application/json" }))) {
    fetch("/api/fretgone/event", { method: "POST", headers: { "content-type": "application/json" }, body: data, keepalive: true }).catch(() => {});
  }
};

const FIELDS: Field[] = [
  { key: "company", label: "Management company name" },
  { key: "renewal", label: "When its contract ends or renews, if you know (e.g. June 30)" },
  { key: "hoaName", label: "HOA name" },
  { key: "name", label: "Your name" },
  { key: "home", label: "Your address or unit" },
];

export function ManagementCompanyPreview() {
  const [state, setState] = useState("");
  const [problems, setProblems] = useState<string[]>([]);
  const [condo, setCondo] = useState(false);
  const [to, setTo] = useState("");
  const [values, setValues] = useState<Record<string, string>>({});
  // 聊天 / 搜索框已经问清或听到的内容，自动填进来（见 use-prefill.ts）。
  usePrefill("management-company", (v, all) => {
    setValues((x) => ({ ...x, ...v }));
    if (v.state) setState(v.state);
    if (Array.isArray(all.problems)) setProblems(all.problems);
    if (typeof all.condo === "boolean") setCondo(all.condo);
    if (v.to) setTo(v.to);
  });
  const [draft, setDraft] = useState("");
  const [reference] = useState(() => Math.random().toString(36).slice(2, 10));
  useEffect(() => {
    if (state) setDraft(managementCompanyLetter({ ...values, problems, state, condo }));
  }, [state, problems, values, condo]);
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
      {(state === "Florida" || state === "Illinois" || state === "Massachusetts" || state === "Texas") && (
        <label className={styles.recordsNote} style={{ display: "flex", gap: 10, alignItems: "center", minHeight: 44 }}>
          <input type="checkbox" checked={condo} onChange={(event) => setCondo(event.target.checked)} style={{ width: 20, height: 20 }} />
          <span>{state === "Texas" ? "My home is in a condominium (not a property owners' association)." : "My home is in a condominium (not a townhome HOA)."}</span>
        </label>
      )}
      {state && (
        <>
          <ol className={styles.processList}>
            <li>
              <h3>The board directs the manager</h3>
              <p>You cannot fire a manager yourself, but the board can, and the board answers to the owners. So we write to the board, not the manager.</p>
            </li>
            <li>
              <h3>See the contract and the money</h3>
              <p>{state === "Texas" && !condo ? "Texas requires this request to go by certified mail to the address on the association's management certificate. Print the letter and send it that way. We cite the statute." : state === "California" ? "California owners can inspect executed contracts, bank statements, the check register and credit card statements, and the manager must have disclosed its owners and related businesses to the board. We cite it." : "We ask for the contract, the fees paid and the date it renews, and for the manager's performance to go on the next board agenda."}</p>
            </li>
            <li>
              <h3>Still nothing?</h3>
              <p>Call a special meeting or remove directors with the tools already on this page.</p>
            </li>
          </ol>
          <div className={styles.recordsNote}>
            {Object.entries(MGMT_PROBLEMS as Record<string, string>).map(([key, label]) => (
              <label key={key} style={{ display: "flex", gap: 10, alignItems: "center", minHeight: 44 }}>
                <input type="checkbox" checked={problems.includes(key)} onChange={() => toggle(key)} style={{ width: 20, height: 20 }} />
                <span>{label}</span>
              </label>
            ))}
            <input type="email" multiple placeholder="Board emails" value={to} onChange={(event) => setTo(event.target.value)} />
          </div>
          <FillIn fields={FIELDS} values={values} onChange={(k, v) => setValues((x) => ({ ...x, [k]: v }))} />
          <div className={styles.idrDraftWrap}>
            <textarea className={styles.idrDraft} aria-label="Editable letter about the management company" rows={16} value={draft} onChange={(event) => setDraft(event.target.value)} />
            <DraftLinks watch className={styles.idrOpenMail} to={to} subject="Request: the management agreement and fees" body={draft} onOpen={() => send("draft_click", reference, state)} />
          </div>
        </>
      )}
    </div>
  );
}
