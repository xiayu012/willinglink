"use client";

import { useMemo, useState } from "react";
import { DraftLinks } from "./webmail-links";
import { courtEmailBody, courtRoute, STATES } from "@/lib/fretgone/court-records/states";
import styles from "./home.module.css";

// 首页浮层：选州 → 陈列该州"靠法院让 HOA 交出记录"的流程 → 右下角给 FretGone 发邮件（jimmy 2026-12-09）。
// 加州的邮件带 [FG-CR-…] 编号，收信程序会回一份完整的加州小额法庭材料包。
export function CourtRecordsPreview() {
  const [state, setState] = useState("");
  const [drafts, setDrafts] = useState<Partial<Record<string, string>>>({});
  const [reference] = useState(() => Math.random().toString(36).slice(2, 10));
  const route = state ? courtRoute(state) : null;
  const draft = route ? drafts[state] ?? courtEmailBody(state, route) : "";
  const subject = useMemo(
    () => (state ? `Court-backed HOA records request — ${state} [FG-CR-${reference}]` : ""),
    [state, reference],
  );

  return (
    <div className={styles.idrFields}>
      <div className={styles.recordsNote}>
        <label>
          <span className="sr-only">Select your property state</span>
          <select value={state} onChange={(event) => setState(event.target.value)}>
            <option value="" disabled>
              Select your state
            </option>
            {STATES.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </label>
      </div>
      {route && (
        <>
          <p className={styles.recordsNote}>{route.headline}</p>
          <ol className={styles.processList}>
            {route.steps.map((step) => (
              <li key={step.title}>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
          <div className={styles.idrDraftWrap}>
            <textarea
              className={styles.idrDraft}
              aria-label="Editable email to FretGone"
              rows={9}
              value={draft}
              onChange={(event) => setDrafts((previous) => ({ ...previous, [state]: event.target.value }))}
            />
            <DraftLinks
              className={styles.idrOpenMail}
              to="contact@fretgone.com"
              subject={subject}
              body={draft}
            />
          </div>
          <p className={styles.freeUseNote}>General information, not legal advice.</p>
        </>
      )}
    </div>
  );
}
