"use client";

import { useMemo, useState } from "react";
import { DraftLinks } from "./webmail-links";
import { DEFAULT_DEFINITION } from "@/workers/gmail/emergency-repair.mjs";
import styles from "./home.module.css";

// 首页浮层：自管董事会的紧急维修值班（2026-12-10，从马里兰 50 户自管公寓的 Reddit 案例提炼）。
// 董事会平时批一次供应商名单和单次上限（过半数 APPROVE 生效）；出事时业主一报修，
// 立刻拿到对应供应商的 24 小时电话，供应商同时收到派工邮件；董事只在超上限或供应商没确认时才介入。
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
  "Approved vendors (trade: name, 24-hour phone, email):",
  "- Plumbing / water leak: ",
  "- Electrical: ",
  "- Locksmith: ",
  "Spending limit per emergency ($): 1000",
  "Directors in call order (name, email, phone), one per line:",
  "- ",
  "- ",
  "- ",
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
          <h3>The board approves once</h3>
          <p>List your vendors and a spending limit. It takes effect when a majority of directors reply APPROVE.</p>
        </li>
        <li>
          <h3>Owners reach the vendor directly</h3>
          <p>An owner reports by email and gets the right vendor&apos;s 24-hour phone at once. The vendor gets the job by email.</p>
        </li>
        <li>
          <h3>Directors step in only if needed</h3>
          <p>Directors get a copy. We ask them only if the vendor has not confirmed in 30 minutes or the cost is over the limit.</p>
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
