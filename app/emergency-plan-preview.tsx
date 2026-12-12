"use client";

import { useState } from "react";
import { DraftLinks } from "./webmail-links";
import styles from "./home.module.css";

// 首页浮层：自管董事会的紧急维修值班（2026-12-10，从马里兰 50 户自管公寓的 Reddit 案例提炼）。
// 董事会平时批一次供应商名单和单次上限（过半数董事 APPROVE 生效，任何董事回 OFF 随时关掉）；出事时业主一报修，
// 立刻拿到对应供应商的 24 小时电话，供应商同时收到派工邮件；董事只在超上限或供应商没确认时才介入。
const send = (step: string, ref: string) => {
  const data = JSON.stringify({ flow: "emergency_plan", step, ref });
  if (!navigator.sendBeacon?.("/api/fretgone/event", new Blob([data], { type: "application/json" }))) {
    fetch("/api/fretgone/event", { method: "POST", headers: { "content-type": "application/json" }, body: data, keepalive: true }).catch(() => {});
  }
};

// 2026-12-12 jimmy：填写框"看得眼睛疼"。照 IDR 的样子：就一封正常的信，直接在里面打字改，
// 董事的邮箱像 IDR 一样在自己的邮件程序里填。收信程序从大白话里读出修理公司和金额（readPlanLetter）。
const LETTER = [
  "Hi everyone,",
  "",
  "Can we agree on who we call when something breaks at night?",
  "",
  // 2026-12-12 jimmy：PDF 太重，直接在信里简短说清楚这是怎么回事。
  "We can use FretGone for this. An owner reports the problem, and its AI assistant texts and calls our repair company right away. We get a copy of everything, and any director can reply OFF to stop it.",
  "",
  "Our plumber (name, phone, email): ",
  "Our electrician (name, phone, email): ",
  "Spending limit per emergency: $1000",
  "",
  "If that works for you, reply APPROVE (Reply All).",
  "",
  "Thanks,",
].join("\n");

export function EmergencyPlanPreview() {
  const [draft, setDraft] = useState(LETTER);
  const [reference] = useState(() => Math.random().toString(36).slice(2, 10));
  const subject = `Emergency repair plan — our association [FG-EP-${reference}]`;
  return (
    <div className={styles.idrFields}>
      <p className={styles.freeUseNote}>Send it to your directors. When an owner reports an emergency, our AI texts and calls your repair company right away.</p>
      <div className={styles.idrDraftWrap}>
        <textarea
          className={styles.idrDraft}
          aria-label="Editable email to your board"
          rows={12}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
        />
        <DraftLinks className={styles.idrOpenMail} to="" cc="contact@fretgone.com" subject={subject} body={draft} onOpen={() => send("draft_click", reference)} />
      </div>
      <p className={styles.freeUseNote}>For fire, a gas smell or an injury, call 911 first.</p>
    </div>
  );
}
