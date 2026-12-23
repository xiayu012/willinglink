"use client";

import { useState } from "react";
import type { Answers } from "@/lib/fretgone/features/types";
import { publicRecordsStartMail } from "@/workers/gmail/public-records.mjs";
import styles from "./home.module.css";
import { DraftLinks } from "./webmail-links";

// 只收网页表格的政府部门（2026-12-23）：没有抄送可看，他填提交日期，把这封邮件发给我们，期限照样跟。
export function PublicRecordsDate({ answers, letter, zh = false }: { answers: Answers; letter: string; zh?: boolean }) {
  const [day, setDay] = useState("");
  const [ref] = useState(() => Math.random().toString(36).slice(2, 10).padEnd(8, "0"));
  const state = typeof answers.state === "string" ? answers.state : "";
  if (!state || (answers.stage && answers.stage !== "first")) return null;
  const dayText = day ? new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }) : "";
  const start = publicRecordsStartMail(ref, state, dayText, letter);
  return (
    <div className={styles.recordsNote}>
      <p><strong>{zh ? "用对方网站的表格提交的？" : "Sent it through their web form?"}</strong></p>
      <p>{zh ? "填上提交的日期，把邮件发给我们，期限照样替你盯。用邮件寄的不用填，抄送里已经有我们。" : "Enter the date and send us this email, and we watch the deadline the same way. If you emailed your request, skip this: the copy to us is enough."}</p>
      <label>
        <span>{zh ? "提交日期" : "Date you submitted it"}</span>
        <input type="date" value={day} onChange={(e) => setDay(e.target.value)} />
      </label>
      {day && <DraftLinks zh={zh} className={styles.idrOpenMail} to="contact@fretgone.com" subject={start.subject} body={start.body} />}
    </div>
  );
}
