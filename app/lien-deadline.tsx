"use client";

import { useState } from "react";
import type { Answers } from "@/lib/fretgone/features/types";
import { lienStartMail } from "@/workers/gmail/contest-lien.mjs";
import styles from "./home.module.css";
import { DraftLinks } from "./webmail-links";

const text = (a: Answers, k: string) => (typeof a[k] === "string" ? (a[k] as string) : "");

// 留置权异议通知下面的两件事（2026-12-23）：打印出来签字；送达之后告诉我们日期，到期前后都有人提醒。
// 邮件由他自己点发送，里面只有日期和公开登记过的信息，到期时写下一份文书要用。
export function LienDeadline({ answers, notice, printable = true, zh = false }: { answers: Answers; notice: string; /** 页面别处已经有打印按钮时不重复给。 */ printable?: boolean; zh?: boolean }) {
  const [day, setDay] = useState("");
  const [ref] = useState(() => Math.random().toString(36).slice(2, 10).padEnd(8, "0"));
  const indiana = answers.state === "Indiana";
  const print = () => {
    const w = window.open("", "_blank");
    if (!w) return;
    w.document.title = "Notice";
    const pre = w.document.createElement("pre");
    pre.style.cssText = "white-space:pre-wrap;font:12pt/1.6 Georgia,serif;margin:1in";
    pre.textContent = notice;
    w.document.body.appendChild(pre);
    w.print();
  };
  const dayText = day ? new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }) : "";
  const facts = Object.fromEntries(["state", "county", "hoaName", "filedOn", "book", "page", "instrument", "name", "home"].map((k) => [k, text(answers, k)]));
  const start = lienStartMail(ref, { ...facts, condo: answers.condo === true }, dayText);
  return (
    <div className={styles.recordsNote}>
      {printable && (
        <>
          {/* 要登记的是签了字的纸，上面的邮件按钮只是抄送一份，这里说清楚。 */}
          <p>{zh ? "要登记的是签了字的纸质通知，发邮件不算。" : "What counts is the signed paper you record. An email of it does not."}</p>
          <button type="button" className={styles.idrOpenMail} style={{ position: "static", minHeight: 44, border: 0 }} onClick={print}>{zh ? "打印这份通知" : "Print the notice"}</button>
        </>
      )}
      <p><strong>{zh ? "期限我们替你盯着" : "We watch the deadline for you"}</strong></p>
      <p>
        {indiana
          ? zh ? "填上协会收到通知的那天（挂号信回执上有），把邮件发给我们。到期前和到期后我们都会写信给你，下一份文书也备好。" : "Enter the day the association received the notice (it is on the return card) and send us this email. We write to you before the time ends and right after, with the next paper ready."
          : zh ? "填上书记官寄出通知的那天（写在退回给你的通知上），把邮件发给我们。到期前和到期后我们都会写信给你，下一份文书也备好。" : "Enter the day the clerk mailed the notice (it is written on the copy you get back) and send us this email. We write to you before the time ends and right after, with the next paper ready."}
      </p>
      <label>
        <span>{indiana ? (zh ? "协会收到的日期" : "Day the association received it") : zh ? "书记官寄出的日期" : "Day the clerk mailed it"}</span>
        <input type="date" value={day} onChange={(e) => setDay(e.target.value)} />
      </label>
      {day && <DraftLinks zh={zh} className={styles.idrOpenMail} to="contact@fretgone.com" subject={start.subject} body={start.body} />}
    </div>
  );
}
