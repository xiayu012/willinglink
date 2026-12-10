"use client";

import { useEffect, useMemo, useState } from "react";
import { DraftLinks } from "./webmail-links";
import { MEETING_STATES, budgetTool, developerTool, hasSeparateCondoMeetingRule, meetingRule, petitionNeedLine } from "@/workers/gmail/special-meeting-states.mjs";
import styles from "./home.module.css";

// 首页浮层：业主联名请愿召开特别会议（2026-12-10，从 Reddit 案例提炼）。
// 选州 → 显示要多少业主联名 → 给 FretGone 的草稿（[FG-SM-…]），收信程序回一段可以转给邻居的签名邀请。
type Kind = "hoa" | "condo";

const send = (step: string, ref: string, detail?: string) => {
  const data = JSON.stringify({ flow: "special_meeting", step, ref, detail });
  if (!navigator.sendBeacon?.("/api/fretgone/event", new Blob([data], { type: "application/json" }))) {
    fetch("/api/fretgone/event", { method: "POST", headers: { "content-type": "application/json" }, body: data, keepalive: true }).catch(() => {});
  }
};

const template = (bylaws: boolean) =>
  [
    "Hello FretGone,",
    "",
    "Community name: ",
    "Number of homes (units or lots): ",
    "What the meeting should decide (one per line):",
    "- ",
    "",
    "Your name: ",
    "Your home (address or unit): ",
    ...(bylaws ? ["Percentage your bylaws require to call a special meeting (if you know): "] : []),
  ].join("\n");

export function SpecialMeetingPreview() {
  const [state, setState] = useState("");
  const [kind, setKind] = useState<Kind>("hoa");
  const [reference] = useState(() => Math.random().toString(36).slice(2, 10));
  const split = state ? hasSeparateCondoMeetingRule(state) : false;
  const rule = state ? meetingRule(state, split ? kind : "hoa") : null;
  const [draft, setDraft] = useState(template(true));
  const needsBylaws = !rule?.pct;
  useEffect(() => setDraft(template(needsBylaws)), [needsBylaws]);
  const subject = useMemo(
    () => (state ? `Special meeting petition — ${state} ${split && kind === "condo" ? "condo" : "HOA"} [FG-SM-${reference}]` : ""),
    [state, split, kind, reference],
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
            {MEETING_STATES.map((name) => (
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
      {rule && (
        <>
          <ol className={styles.processList}>
            <li>
              <h3>Who must sign</h3>
              <p>{petitionNeedLine(rule)}</p>
            </li>
            {budgetTool(state, split ? kind : "hoa") && (
              <li>
                <h3>Fighting a budget or dues increase?</h3>
                <p>{budgetTool(state, split ? kind : "hoa")}</p>
              </li>
            )}
            {developerTool(state) && (
              <li>
                <h3>Developer still runs the board?</h3>
                <p>{developerTool(state)}</p>
              </li>
            )}
            <li>
              <h3>Neighbors sign by email</h3>
              <p>We send you an invitation to forward. Each neighbor signs with one email. We count one per home and tell you when you have enough. Their email addresses stay with us.</p>
            </li>
            <li>
              <h3>You send the petition</h3>
              <p>
                {rule.boardDays
                  ? `The board then has ${rule.boardDays} days to give notice of the meeting. We follow up if it doesn't.`
                  : "We follow up if the board doesn't set a meeting."}
              </p>
            </li>
          </ol>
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
          <p className={styles.freeUseNote}>Use it to recall directors, vote on a budget or contract, or replace management. General information, not legal advice.</p>
        </>
      )}
    </div>
  );
}
