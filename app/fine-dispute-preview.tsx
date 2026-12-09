"use client";

import { useEffect, useMemo, useState } from "react";
import { DraftLinks } from "./webmail-links";
import { FINE_STATES, fineRule, hasSeparateCondoRule } from "@/workers/gmail/fine-dispute-states.mjs";
import styles from "./home.module.css";

// 首页浮层：选州（50 州 + DC 都有）→ 有法可依：五栏 + 发给 FretGone 的草稿（[FG-FN-…]），收信程序回写好的异议信；
// 法律上没有这回事的州：只显示几行说明，不给草稿（jimmy 2026-12-09）。
type Kind = "hoa" | "condo";

const send = (step: string, ref: string, detail?: string) => {
  const data = JSON.stringify({ flow: "fine_dispute", step, ref, detail });
  if (!navigator.sendBeacon?.("/api/fretgone/event", new Blob([data], { type: "application/json" }))) {
    fetch("/api/fretgone/event", { method: "POST", headers: { "content-type": "application/json" }, body: data, keepalive: true }).catch(() => {});
  }
};

const TEMPLATE = [
  "Hello FretGone,",
  "",
  "Fines I want to dispute (amount, date, and reason, one per line):",
  "- ",
  "- ",
  "",
  "HOA name: ",
  "Date on the fine notice (if there was one): ",
  "Your name: ",
  "Signing as (owner, or executor of the owner's estate): owner",
].join("\n");

export function FineDisputePreview() {
  const [state, setState] = useState("");
  const [kind, setKind] = useState<Kind>("hoa");
  const [draft, setDraft] = useState(TEMPLATE);
  const [reference] = useState(() => Math.random().toString(36).slice(2, 10));
  const split = state ? hasSeparateCondoRule(state) : false;
  const rule = state ? fineRule(state, split ? kind : "hoa") : null;
  const kindLabel = kind === "condo" ? "condo" : "HOA";
  const subject = useMemo(
    () => (state ? `HOA fine dispute — ${state} ${split ? kindLabel : "HOA"} [FG-FN-${reference}]` : ""),
    [state, split, kindLabel, reference],
  );

  useEffect(() => {
    if (state) send("state_chosen", reference, `${state} ${split ? kind : "hoa"}`);
  }, [state, kind, split, reference]);

  return (
    <div className={styles.idrFields}>
      <div className={styles.recordsNote}>
        <label>
          <span className="sr-only">Select your property state</span>
          <select value={state} onChange={(event) => setState(event.target.value)}>
            <option value="" disabled>
              Select your state
            </option>
            {FINE_STATES.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </label>
        {split && (
          <label>
            <span className="sr-only">Type of community</span>
            <select value={kind} onChange={(event) => setKind(event.target.value as Kind)}>
              <option value="hoa">HOA (houses or townhomes)</option>
              <option value="condo">Condo</option>
            </select>
          </label>
        )}
      </div>
      {rule?.none && <p className={styles.recordsNote}>{rule.note}</p>}
      {rule && !rule.none && (
        <>
          <p className={styles.recordsNote}>
            <strong>If you don&apos;t pay: </strong>
            {rule.worst}
          </p>
          <ol className={styles.processList}>
            <li>
              <h3>Notice and hearing</h3>
              <p>{rule.hearing}</p>
            </li>
            <li>
              <h3>Deadline</h3>
              <p>{rule.ask}</p>
            </li>
            <li>
              <h3>Who decides</h3>
              <p>{rule.who}</p>
            </li>
            <li>
              <h3>Cap</h3>
              <p>{rule.cap}</p>
            </li>
          </ol>
          <p className={styles.recordsNote}>
            Send us the fines below. We email back a dispute letter citing {rule.law}, ready to send to your board, and follow up if they stay silent.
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
              onOpen={() => send("draft_click", reference, `${state} ${split ? kind : "hoa"}`)}
            />
          </div>
          <p className={styles.freeUseNote}>General information, not legal advice.</p>
        </>
      )}
    </div>
  );
}
