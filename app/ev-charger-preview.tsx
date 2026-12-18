"use client";

import { useEffect, useMemo, useState } from "react";
import { usePrefill } from "./use-prefill";
import { DraftLinks } from "./webmail-links";
import { FillIn, type Field } from "./fill-in";
import { MEETING_STATES } from "@/workers/gmail/special-meeting-states.mjs";
import { evLetter, evRule } from "@/workers/gmail/ev-charger.mjs";
import styles from "./home.module.css";

// 首页浮层：申请装电动车充电桩（2026-12-11，VA 案例 1yg0lfc）。业主直接写给董事会、抄送我们记期限。
const send = (step: string, ref: string, detail?: string) => {
  const data = JSON.stringify({ flow: "ev_charger", step, ref, detail });
  if (!navigator.sendBeacon?.("/api/fretgone/event", new Blob([data], { type: "application/json" }))) {
    fetch("/api/fretgone/event", { method: "POST", headers: { "content-type": "application/json" }, body: data, keepalive: true }).catch(() => {});
  }
};

type Where = "own" | "assigned" | "common";
const EV_FIELDS: Field[] = [
  { key: "home", label: "Your address or unit" },
  { key: "hoa", label: "HOA name" },
  { key: "name", label: "Your name" },
];

export function EvChargerPreview() {
  const [state, setState] = useState("");
  const [kind, setKind] = useState<"hoa" | "condo">("hoa");
  const [where, setWhere] = useState<Where>("assigned");
  const [board, setBoard] = useState("");
  const [draft, setDraft] = useState("");
  const [values, setValues] = useState<Record<string, string>>({});
  // 聊天 / 搜索框已经问清或听到的内容，自动填进来（见 use-prefill.ts）。
  usePrefill("ev-charger", (v, all) => {
    setValues((x) => ({ ...x, ...v }));
    if (v.state) setState(v.state);
    if (all.kind === "hoa" || all.kind === "condo") setKind(all.kind);
    if (all.where === "own" || all.where === "assigned" || all.where === "common") setWhere(all.where);
  });
  const [reference] = useState(() => Math.random().toString(36).slice(2, 10));
  const rule = state ? evRule(state, kind, where) : null;
  useEffect(() => {
    if (state) setDraft(evLetter({ state, kind, where, hoaName: values.hoa || "", home: values.home || "", name: values.name || "" }));
  }, [state, kind, where, values]);
  const subject = useMemo(() => (state ? `EV charger request — ${state} ${kind === "condo" ? "condo" : "HOA"}, ${where} [FG-EV-${reference}]` : ""), [state, kind, where, reference]);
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
        {state && (
          <>
            <label>
              <span className="sr-only">Type of community</span>
              <select value={kind} onChange={(event) => setKind(event.target.value as "hoa" | "condo")}>
                <option value="hoa">HOA (houses or townhomes)</option>
                <option value="condo">Condo</option>
              </select>
            </label>
            <label>
              <span className="sr-only">Where the charger goes</span>
              <select value={where} onChange={(event) => setWhere(event.target.value as Where)}>
                <option value="own">My own garage or driveway</option>
                <option value="assigned">My assigned parking space</option>
                <option value="common">Common parking area</option>
              </select>
            </label>
          </>
        )}
      </div>
      {rule && (
        <>
          <p className={styles.recordsNote}>
            <strong>{rule.law ? `${rule.law}: ` : ""}</strong>
            {rule.can}
          </p>
          <ol className={styles.processList}>
            <li>
              <h3>Send your request</h3>
              <p>It agrees to every condition the law lets your HOA set.</p>
            </li>
            <li>
              <h3>{rule.deemed ? "No written denial in 60 days" : `No answer in ${rule.days} days`}</h3>
              <p>{rule.deemed ? "It may count as approved. We tell you what to check that day." : "We send you a follow-up letter."}</p>
            </li>
          </ol>
          <div className={styles.recordsNote}>
            <label>
              <span className="sr-only">Board or manager email</span>
              <input type="email" placeholder="Board or manager email" value={board} onChange={(event) => setBoard(event.target.value)} />
            </label>
          </div>
          <FillIn fields={EV_FIELDS} values={values} onChange={(k, v) => setValues((x) => ({ ...x, [k]: v }))} />
          <div className={styles.idrDraftWrap}>
            <textarea className={styles.idrDraft} aria-label="Editable charger request to your board" rows={14} value={draft} onChange={(event) => setDraft(event.target.value)} />
            <DraftLinks className={styles.idrOpenMail} to={board} cc="contact@fretgone.com" subject={subject} body={draft} onOpen={() => send("draft_click", reference, `${state} ${kind} ${where}`)} />
          </div>
          <p className={styles.freeUseNote}>General information, not legal advice.</p>
        </>
      )}
    </div>
  );
}
