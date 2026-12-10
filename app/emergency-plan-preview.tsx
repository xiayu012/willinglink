"use client";

import { useMemo, useState } from "react";
import { DraftLinks } from "./webmail-links";
import { DEFAULT_DEFINITION } from "@/workers/gmail/emergency-repair.mjs";
import styles from "./home.module.css";

// 首页浮层：自管董事会的紧急维修值班（2026-12-10，从马里兰 50 户自管公寓的 Reddit 案例提炼）。
// 一位董事填好董事名单、金额上限和批准的工人 → 发给 FretGone（[FG-EP-…]）→ 我们请每位董事回 APPROVE，
// 过半数生效后给一段业主通知；之后业主报修，全体董事同时收到，第一个回 TAKE 的接手。
const send = (step: string, ref: string) => {
  const data = JSON.stringify({ flow: "emergency_plan", step, ref });
  if (!navigator.sendBeacon?.("/api/fretgone/event", new Blob([data], { type: "application/json" }))) {
    fetch("/api/fretgone/event", { method: "POST", headers: { "content-type": "application/json" }, body: data, keepalive: true }).catch(() => {});
  }
};

const TEMPLATE = [
  "Hello FretGone,",
  "",
  "Community name: ",
  "Directors, in the order to reach them (name, email, phone), one per line:",
  "- ",
  "- ",
  "- ",
  "Amount one director may approve alone for an emergency ($): 1000",
  "If no director answers within 30 minutes, an owner may call an approved vendor (yes or no): yes",
  "Approved vendors (trade, name, phone), one per line:",
  "- Plumber: ",
  "- Electrician: ",
  "- Water damage: ",
  `What counts as an emergency: ${DEFAULT_DEFINITION}`,
].join("\n");

export function EmergencyPlanPreview() {
  const [draft, setDraft] = useState(TEMPLATE);
  const [reference] = useState(() => Math.random().toString(36).slice(2, 10));
  const community = /Community name:[ \t]*(.+)/.exec(draft)?.[1]?.trim().slice(0, 80) || "our association";
  const subject = useMemo(() => `Emergency repair plan — ${community} [FG-EP-${reference}]`, [community, reference]);
  return (
    <div className={styles.idrFields}>
      <ol className={styles.processList}>
        <li>
          <h3>The board approves</h3>
          <p>We email the plan to every director. It takes effect when a majority replies APPROVE.</p>
        </li>
        <li>
          <h3>Owners report by email</h3>
          <p>Every director gets the report at once. The first to reply TAKE handles it, and the owner gets their name and phone.</p>
        </li>
        <li>
          <h3>Nobody answers in 30 minutes</h3>
          <p>We remind the board and, if you allow it, send the owner your approved vendors and spending limit.</p>
        </li>
      </ol>
      <div className={styles.idrDraftWrap}>
        <textarea
          className={styles.idrDraft}
          aria-label="Editable email to FretGone"
          rows={12}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
        />
        <DraftLinks className={styles.idrOpenMail} to="contact@fretgone.com" subject={subject} body={draft} onOpen={() => send("draft_click", reference)} />
      </div>
      <p className={styles.freeUseNote}>For fire, a gas smell, or injury, owners should call 911 first. Each closed report is emailed to all directors as the board&apos;s record.</p>
    </div>
  );
}
