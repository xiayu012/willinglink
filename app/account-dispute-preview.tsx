"use client";

import { useEffect, useMemo, useState } from "react";
import { usePrefill } from "./use-prefill";
import { DraftLinks } from "./webmail-links";
import { FillIn, type Field } from "./fill-in";
import { ACCOUNT_STATES, PROBLEMS, accountLawLines, collectorLetter, courtWarning, letterText } from "@/workers/gmail/account-dispute.mjs";
import styles from "./home.module.css";

// 首页浮层：纠正 HOA 账户（2026-12-10，从 Reddit 案例提炼：付款入错账、滞纳金、赔偿扣款、分期还款）。
// 勾选问题 → 网页上直接生成那封信（同一个 letterText）→ 业主一键发给董事会和物业、抄送我们（2026-12-10 jimmy：不再绕我们一圈）。
type Problem = keyof typeof PROBLEMS;
const ACCOUNT_FIELDS: Field[] = [
  { key: "details", label: "What is wrong (amounts and dates)", multiline: true },
  { key: "hoa", label: "HOA name" },
  { key: "home", label: "Your address or unit" },
  { key: "name", label: "Your name" },
];

const send = (step: string, ref: string, detail?: string) => {
  const data = JSON.stringify({ flow: "account_dispute", step, ref, detail });
  if (!navigator.sendBeacon?.("/api/fretgone/event", new Blob([data], { type: "application/json" }))) {
    fetch("/api/fretgone/event", { method: "POST", headers: { "content-type": "application/json" }, body: data, keepalive: true }).catch(() => {});
  }
};



export function AccountDisputePreview() {
  const [state, setState] = useState("");
  const [kind, setKind] = useState<"hoa" | "condo">("hoa");
  const [problems, setProblems] = useState<Problem[]>([]);
  const [draft, setDraft] = useState("");
  const [collector, setCollector] = useState("");
  const [board, setBoard] = useState("");
  const [agency, setAgency] = useState("");
  const [values, setValues] = useState<Record<string, string>>({});
  // 聊天 / 搜索框已经问清或听到的内容，自动填进来（见 use-prefill.ts）。
  usePrefill("account-dispute", (v, all) => {
    setValues((x) => ({ ...x, ...v }));
    if (v.state) setState(v.state);
    if (all.kind === "hoa" || all.kind === "condo") setKind(all.kind);
    if (Array.isArray(all.problems)) setProblems(all.problems.filter((p): p is Problem => p in PROBLEMS));
  });
  const [reference] = useState(() => Math.random().toString(36).slice(2, 10));
  useEffect(() => {
    if (!state) return;
    const p = { state, kind, problems, hoaName: values.hoa || "", home: values.home || "", details: (values.details || "").replace(/\s+/g, " ").trim(), name: values.name || "" };
    setDraft(letterText(p));
    setCollector(problems.includes("collection" as Problem) || problems.includes("lawsuit" as Problem) ? collectorLetter(p) : "");
  }, [state, kind, problems, values]);
  const lines = state ? accountLawLines(state, kind) : [];
  const subject = useMemo(
    () => (state ? `Account dispute — ${state} ${kind === "condo" ? "condo" : "HOA"} [FG-AC-${reference}]` : ""),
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
          {problems.includes("lawsuit" as Problem) && (
            <div role="alert" style={{ border: "2px solid currentColor", borderRadius: 8, padding: "12px 16px", textAlign: "left" }}>
              <strong>Do this first</strong>
              <ul style={{ margin: "8px 0 0", paddingLeft: 18 }}>
                {courtWarning(state).map((l: string) => (
                  <li key={l}>{l}</li>
                ))}
              </ul>
            </div>
          )}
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
            Your letter. No answer in 30 days? We send you a follow-up.
          </p>
          <div className={styles.recordsNote}>
            <label>
              <span className="sr-only">Board and manager emails</span>
              <input type="email" multiple placeholder={problems.includes("closing" as Problem) ? "Board, manager and title or closing agent emails" : "Board and manager emails"} value={board} onChange={(event) => setBoard(event.target.value)} />
            </label>
          </div>
          <FillIn fields={ACCOUNT_FIELDS} values={values} onChange={(k, v) => setValues((x) => ({ ...x, [k]: v }))} />
          <div className={styles.idrDraftWrap}>
            <textarea
              className={styles.idrDraft}
              aria-label="Editable letter to your board and manager"
              rows={14}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
            />
            <DraftLinks
              className={styles.idrOpenMail}
              to={board}
              cc="contact@fretgone.com"
              subject={subject}
              body={draft}
              disabled={!problems.length}
              onOpen={() => send("draft_click", reference, problems.join(","))}
            />
          </div>
          {collector && (
            <>
              <p className={styles.recordsNote}>
                Collector involved? Send them this too, within 30 days of their first notice.
              </p>
              <div className={styles.recordsNote}>
                <label>
                  <span className="sr-only">Collection agency email</span>
                  <input type="email" placeholder="Collection agency or law firm email" value={agency} onChange={(event) => setAgency(event.target.value)} />
                </label>
              </div>
              <div className={styles.idrDraftWrap}>
                <textarea className={styles.idrDraft} aria-label="Editable letter to the collection agency" rows={12} value={collector} onChange={(event) => setCollector(event.target.value)} />
                <DraftLinks className={styles.idrOpenMail} to={agency} subject={`Debt verification request [FG-AC-${reference}]`} body={collector} />
              </div>
            </>
          )}
          {problems.includes("chargeback" as Problem) && (
            <p className={styles.recordsNote}>Today: photograph the spot, with the date.</p>
          )}
          <p className={styles.recordsNote}>Keep paying what you don&apos;t dispute.</p>
          <p className={styles.freeUseNote}>{problems.length ? "General information, not legal advice." : "Check at least one problem above."}</p>
        </>
      )}
    </div>
  );
}
