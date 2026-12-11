"use client";

import { useEffect, useMemo, useState } from "react";
import { DraftLinks } from "./webmail-links";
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

export function EvChargerPreview() {
  const [state, setState] = useState("");
  const [kind, setKind] = useState<"hoa" | "condo">("hoa");
  const [where, setWhere] = useState<Where>("assigned");
  const [board, setBoard] = useState("");
  const [draft, setDraft] = useState("");
  const [reference] = useState(() => Math.random().toString(36).slice(2, 10));
  const rule = state ? evRule(state, kind, where) : null;
  useEffect(() => {
    if (state) setDraft(evLetter({ state, kind, where }));
  }, [state, kind, where]);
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
              <h3>Ask your board for approval</h3>
              <p>This letter asks to install a charger and agrees to every condition the law lets your HOA require: a licensed electrician, you pay for it, you carry insurance, and you restore the spot if you remove it. That leaves the board little reason to say no.</p>
            </li>
            <li>
              <h3>{rule.deemed ? "If they stay silent for 60 days, it is approved" : "We follow up if they don't answer"}</h3>
              <p>{rule.deemed ? "California law treats a request as approved if the board does not deny it in writing within 60 days. We email you that day." : `If you have no answer in ${rule.days} days, we email you a follow-up letter to send.`}</p>
            </li>
          </ol>
          <div className={styles.recordsNote}>
            <label>
              <span className="sr-only">Board or manager email</span>
              <input type="email" placeholder="Board or manager email" value={board} onChange={(event) => setBoard(event.target.value)} />
            </label>
          </div>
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
