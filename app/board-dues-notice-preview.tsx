"use client";

import { useEffect, useState } from "react";
import { usePrefill } from "./use-prefill";
import { DraftLinks } from "./webmail-links";
import { FillIn, type Field } from "./fill-in";
import { boardDuesNoticeLetter } from "@/workers/gmail/board-dues-notice.mjs";
import styles from "./home.module.css";

// 首页浮层：董事会这一侧：给逾期业主的礼貌提醒（2026-12-17，抽检发现的缺口）。没有后台流程、不引法条：
// 只要求开发商书面说明移交的安排，并索要业主有权看的基本文件；业主从自己的邮箱发。
const send = (step: string, ref: string) => {
  const data = JSON.stringify({ flow: "board_dues_notice", step, ref });
  if (!navigator.sendBeacon?.("/api/fretgone/event", new Blob([data], { type: "application/json" }))) {
    fetch("/api/fretgone/event", { method: "POST", headers: { "content-type": "application/json" }, body: data, keepalive: true }).catch(() => {});
  }
};

const FIELDS: Field[] = [
  { key: "owner", label: "The owner's name, if you want it on the letter" },
  { key: "unit", label: "The owner's unit or address" },
  { key: "amount", label: "Amount unpaid (e.g. 1800)" },
  { key: "period", label: "For what period (e.g. the last twelve months)" },
  { key: "howToPay", label: "How to pay (e.g. by check to the HOA office or through the portal)" },
  { key: "contact", label: "How the owner can reach you (an email or phone)" },
  { key: "hoaName", label: "HOA name" },
  { key: "name", label: "Your name" },
  { key: "role", label: "Your role (e.g. Treasurer)" },
];

export function BoardDuesNoticePreview() {
  const [to, setTo] = useState("");
  const [values, setValues] = useState<Record<string, string>>({});
  // 聊天 / 搜索框已经问清或听到的内容，自动填进来（见 use-prefill.ts）。
  usePrefill("board-dues-notice", (v, all) => {
    setValues((x) => ({ ...x, ...v }));
    if (v.to) setTo(v.to);
  });
  const [draft, setDraft] = useState("");
  const [reference] = useState(() => Math.random().toString(36).slice(2, 10));
  useEffect(() => {
    setDraft(boardDuesNoticeLetter(values));
  }, [values]);
  return (
    <div className={styles.idrFields}>
      <ol className={styles.processList}>
        <li>
          <h3>A courteous reminder first</h3>
          <p>The letter states the amount and period, how to pay, offers a payment plan and asks for proof of payment if the owner thinks the records are wrong, with 14 days to answer.</p>
        </li>
        <li>
          <h3>No threats, no law</h3>
          <p>It does not mention liens or lawyers and cites no law: it only says the board would rather settle this together before any further step under the governing documents. Check your documents and state rules before taking that further step.</p>
        </li>
        <li>
          <h3>Keep a record</h3>
          <p>Send it from your own email, which keeps a dated record of the notice.</p>
        </li>
      </ol>
      <div className={styles.recordsNote}>
        
        <input type="email" multiple placeholder="Owner email" value={to} onChange={(event) => setTo(event.target.value)} />
      </div>
      <FillIn fields={FIELDS} values={values} onChange={(k, v) => setValues((x) => ({ ...x, [k]: v }))} />
      <div className={styles.idrDraftWrap}>
        <textarea className={styles.idrDraft} aria-label="Editable reminder to the owner" rows={16} value={draft} onChange={(event) => setDraft(event.target.value)} />
        <DraftLinks className={styles.idrOpenMail} to={to} subject="Reminder: unpaid assessments" body={draft} onOpen={() => send("draft_click", reference)} />
      </div>
    </div>
  );
}
