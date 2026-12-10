"use client";

import { useEffect, useMemo, useState } from "react";
import { DraftLinks } from "./webmail-links";
import { ACCOUNT_STATES, PROBLEMS, accountLawLines } from "@/workers/gmail/account-dispute.mjs";
import styles from "./home.module.css";

// 首页浮层：纠正 HOA 账户（2026-12-10，从 Reddit 案例提炼：付款入错账、滞纳金、赔偿扣款、分期还款）。
// 勾选问题 → 草稿里只留勾了的那几行 → 收信程序回一封写好的信。
type Problem = keyof typeof PROBLEMS;

const send = (step: string, ref: string, detail?: string) => {
  const data = JSON.stringify({ flow: "account_dispute", step, ref, detail });
  if (!navigator.sendBeacon?.("/api/fretgone/event", new Blob([data], { type: "application/json" }))) {
    fetch("/api/fretgone/event", { method: "POST", headers: { "content-type": "application/json" }, body: data, keepalive: true }).catch(() => {});
  }
};

const template = (problems: Problem[]) =>
  [
    "Hello FretGone,",
    "",
    "What is wrong:",
    ...problems.map((p) => `- ${PROBLEMS[p]}`),
    "",
    "Details (amounts and dates): ",
    "HOA name: ",
    "Your name: ",
    "Your home (address or unit): ",
  ].join("\n");

export function AccountDisputePreview() {
  const [state, setState] = useState("");
  const [kind, setKind] = useState<"hoa" | "condo">("hoa");
  const [problems, setProblems] = useState<Problem[]>([]);
  const [draft, setDraft] = useState(template([]));
  const [reference] = useState(() => Math.random().toString(36).slice(2, 10));
  useEffect(() => setDraft(template(problems)), [problems]);
  const lines = state ? accountLawLines(state, kind) : [];
  const subject = useMemo(
    () => (state ? `HOA account dispute — ${state} ${kind === "condo" ? "condo" : "HOA"} [FG-AC-${reference}]` : ""),
    [state, kind, reference],
  );
  useEffect(() => {
    if (state) send("state_chosen", reference, state);
  }, [state, reference]);
  const toggle = (p: Problem) => setProblems((xs) => (xs.includes(p) ? xs.filter((x) => x !== p) : (Object.keys(PROBLEMS) as Problem[]).filter((k) => k === p || xs.includes(k))));

  return (
    <div className={styles.idrFields}>
      <div className={styles.recordsNote}>
        <label>
          <span className="sr-only">Select your property state</span>
          <select value={state} onChange={(event) => setState(event.target.value)}>
            <option value="" disabled>
              Select your state
            </option>
            {ACCOUNT_STATES.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </label>
        {state === "Florida" && (
          <label>
            <span className="sr-only">Type of community</span>
            <select value={kind} onChange={(event) => setKind(event.target.value as "hoa" | "condo")}>
              <option value="hoa">HOA (houses or townhomes)</option>
              <option value="condo">Condo</option>
            </select>
          </label>
        )}
      </div>
      {state && (
        <>
          <fieldset style={{ border: 0, padding: 0, margin: 0, display: "grid", gap: 10, justifyItems: "start", textAlign: "left" }}>
            <legend className="sr-only">What is wrong</legend>
            {(Object.keys(PROBLEMS) as Problem[]).map((p) => (
              <label key={p} style={{ display: "flex", gap: 10, alignItems: "center", width: "100%" }}>
                <input type="checkbox" style={{ width: 20, height: 20, minWidth: 20, flex: "none", margin: 0 }} checked={problems.includes(p)} onChange={() => toggle(p)} />
                {PROBLEMS[p]}
              </label>
            ))}
          </fieldset>
          {lines.length > 0 && (
            <ol className={styles.processList}>
              {lines.map((l: string) => (
                <li key={l}>
                  <p>{l}</p>
                </li>
              ))}
            </ol>
          )}
          <p className={styles.recordsNote}>
            Send us the details. We email back a letter asking for an itemized statement and the fixes you checked, ready to send to your board and manager, and follow up if they stay silent.
          </p>
          <div className={styles.idrDraftWrap}>
            <textarea
              className={styles.idrDraft}
              aria-label="Editable email to FretGone"
              rows={10}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
            />
            <DraftLinks
              className={styles.idrOpenMail}
              to="contact@fretgone.com"
              subject={subject}
              body={draft}
              disabled={!problems.length}
              onOpen={() => send("draft_click", reference, problems.join(","))}
            />
          </div>
          <p className={styles.freeUseNote}>{problems.length ? "General information, not legal advice." : "Check at least one problem above."}</p>
        </>
      )}
    </div>
  );
}
