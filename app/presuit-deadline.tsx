"use client";

import { useState } from "react";
import type { Answers } from "@/lib/fretgone/features/types";
import { presuitRule, presuitStartMail } from "@/workers/gmail/presuit-offer.mjs";
import styles from "./home.module.css";
import { DraftLinks } from "./webmail-links";

const text = (a: Answers, k: string) => (typeof a[k] === "string" ? (a[k] as string) : "");
const ZH_CLOCK: Record<string, string> = { Florida: "寄出那天", Indiana: "通知上印的日期" };

// 起诉前要约下面的两件事（2026-12-23）：打印签字；寄出（或收到）之后告诉我们日期，期限我们盯。
// 邮件由他自己点发送，里面只有日期、州和双方名字，不带争议内容。
export function PresuitDeadline({ answers, paper, printable = true, zh = false }: { answers: Answers; paper: string; /** 页面别处已经有打印按钮时不重复给。 */ printable?: boolean; zh?: boolean }) {
  const [day, setDay] = useState("");
  const [ref] = useState(() => Math.random().toString(36).slice(2, 10).padEnd(8, "0"));
  const state = text(answers, "state");
  const condo = answers.condo === true || answers.homeKind === "condo";
  const rule = presuitRule(state, condo);
  if (!rule) return null;
  const reply = answers.role === "reply";
  const print = () => {
    const w = window.open("", "_blank");
    if (!w) return;
    w.document.title = "Letter";
    const pre = w.document.createElement("pre");
    pre.style.cssText = "white-space:pre-wrap;font:12pt/1.5 Georgia,serif;margin:0.75in";
    pre.textContent = paper;
    w.document.body.appendChild(pre);
    w.print();
  };
  const dayText = day ? new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }) : "";
  const facts = Object.fromEntries(["state", "role", "party", "name", "home", "hoaName", "hoaAddress", "dates"].map((k) => [k, text(answers, k)]));
  const start = presuitStartMail(ref, { ...facts, condo }, dayText);
  const clock = rule.clock.replace(/^the /, "").replace(/ it /, reply ? " their paper " : " your paper ");
  const zhClock = ZH_CLOCK[state] ?? "收到那天";
  return (
    <div className={styles.recordsNote}>
      {printable && (
        <>
          <p>{zh ? "算数的是签了字、寄出去的纸质信，发邮件不算。" : "What counts is the signed paper you mail. An email of it does not."}</p>
          <button type="button" className={styles.idrOpenMail} style={{ position: "static", minHeight: 44, border: 0 }} onClick={print}>{zh ? "打印这份文书" : "Print it"}</button>
        </>
      )}
      <p><strong>{zh ? "期限我们替你盯着" : "We watch the deadline for you"}</strong></p>
      <p>
        {reply
          ? zh ? "填上对方那份文书的日期，把邮件发给我们。到期前我们会提醒你寄出回应，之后继续盯调解或面谈的日子。" : "Enter the date below and send us this email. We remind you to answer in time, and then watch the date for the mediation or meeting."
          : zh ? "寄出以后填上日期，把邮件发给我们。对方没答复，我们给你一页写好日期的记录，法院要看；对方同意了，我们接着盯调解或面谈的日子。" : "Once it is out, enter the date below and send us this email. If they do not answer, we send you a dated record for the court. If they agree, we watch the date for the mediation or meeting."}
      </p>
      <label>
        <span>{zh ? `${reply ? "对方那份" : "你这份"}：${zhClock}` : clock.charAt(0).toUpperCase() + clock.slice(1)}</span>
        <input type="date" value={day} onChange={(e) => setDay(e.target.value)} />
      </label>
      {day && <DraftLinks zh={zh} className={styles.idrOpenMail} to="contact@fretgone.com" subject={start.subject} body={start.body} />}
    </div>
  );
}
