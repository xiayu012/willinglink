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

// 2026-12-10 jimmy：业主才是有动力发起的人，信要像 IDR 一样直接写给董事会（抄送我们记票），不是写给我们。
const TEMPLATE = [
  "Dear board,",
  "",
  "We have no manager, so emergencies land on whoever picks up the phone. I propose we approve vendors and a spending limit once, so an owner's report goes straight to the vendor.",
  "",
  "To adopt it, please reply APPROVE (use Reply All).",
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
  "",
  "Thank you,",
  "[Your name], [your unit]",
].join("\n");

export function EmergencyPlanPreview() {
  const [draft, setDraft] = useState(TEMPLATE);
  const [reference] = useState(() => Math.random().toString(36).slice(2, 10));
  const community = /Community name:[ \t]*(.+)/.exec(draft)?.[1]?.trim().slice(0, 80) || "our association";
  const subject = useMemo(() => `Emergency repair plan — ${community} [FG-EP-${reference}]`, [community, reference]);
  // 收件人 = 草稿里董事那几行的邮箱，跟着业主填写自动更新。
  const directorEmails = useMemo(() => {
    const block = draft.split(/Directors in call order[^\n]*\n/i)[1]?.split(/\n\s*\n|What counts/i)[0] ?? "";
    return [...new Set(block.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g) ?? [])].join(",");
  }, [draft]);
  return (
    <div className={styles.idrFields}>
      <ol className={styles.processList}>
        <li>
          <h3>Send this plan to your board</h3>
          <p>Directors approve repair companies and a spending limit once.</p>
        </li>
        <li>
          <h3>An owner reports an emergency</h3>
          <p>Our AI texts and calls the approved company right away.</p>
        </li>
        <li>
          <h3>A director steps in only if needed</h3>
          <p>For example, if the plumber can&apos;t come.</p>
        </li>
      </ol>
      <div className={styles.idrDraftWrap}>
        <textarea
          className={styles.idrDraft}
          aria-label="Editable email to your board"
          rows={12}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
        />
        <DraftLinks className={styles.idrOpenMail} to={directorEmails} cc="contact@fretgone.com" subject={subject} body={draft} onOpen={() => send("draft_click", reference)} />
      </div>
      <p className={styles.freeUseNote}>For fire, a gas smell or an injury, call 911 first.</p>
    </div>
  );
}
