"use client";

import { useEffect, useState } from "react";
import { usePrefill } from "./use-prefill";
import { DraftLinks } from "./webmail-links";
import { FillIn, type Field } from "./fill-in";
import { accessCutoffLetter, ACCESS_WHAT } from "@/workers/gmail/access-cutoff.mjs";
import styles from "./home.module.css";

// 首页浮层：门禁、车库、信箱或设施被停用（2026-12-17，语义近邻约 200 个帖子）。没有后台流程、不引法条：
// 只要求开发商书面说明移交的安排，并索要业主有权看的基本文件；业主从自己的邮箱发。
const send = (step: string, ref: string) => {
  const data = JSON.stringify({ flow: "access_cutoff", step, ref });
  if (!navigator.sendBeacon?.("/api/fretgone/event", new Blob([data], { type: "application/json" }))) {
    fetch("/api/fretgone/event", { method: "POST", headers: { "content-type": "application/json" }, body: data, keepalive: true }).catch(() => {});
  }
};

const FIELDS: Field[] = [
  { key: "cutOn", label: "Date it was shut off (e.g. December 5)" },
  { key: "reason", label: "Why you think it was shut off (e.g. my account is behind)" },
  { key: "hoaName", label: "HOA name" },
  { key: "name", label: "Your name" },
  { key: "home", label: "Your address or unit" },
];

export function AccessCutoffPreview() {
  const [what, setWhat] = useState<string[]>([]);
  const [to, setTo] = useState("");
  const [values, setValues] = useState<Record<string, string>>({});
  // 聊天 / 搜索框已经问清或听到的内容，自动填进来（见 use-prefill.ts）。
  usePrefill("access-cutoff", (v, all) => {
    setValues((x) => ({ ...x, ...v }));
    if (Array.isArray(all.what)) setWhat(all.what);
    if (v.to) setTo(v.to);
  });
  const [draft, setDraft] = useState("");
  const [reference] = useState(() => Math.random().toString(36).slice(2, 10));
  useEffect(() => {
    setDraft(accessCutoffLetter({ ...values, what }));
  }, [what, values]);
  const toggle = (key: string) => setWhat((p) => (p.includes(key) ? p.filter((k) => k !== key) : [...p, key]));
  return (
    <div className={styles.idrFields}>
      <ol className={styles.processList}>
        <li>
          <h3>Ask to get back in first</h3>
          <p>If your building entry, garage or mailbox was shut off, the letter asks the association to restore the access you need to get into your home within 7 days while the rest is sorted out.</p>
        </li>
        <li>
          <h3>Ask for the basis and the notice</h3>
          <p>It asks for the rule that allows it, the notice and hearing you were offered, and an itemized statement with any disputed amount shown separately. It cites no law.</p>
        </li>
        <li>
          <h3>Keep paying what you do not dispute</h3>
          <p>If part of the balance is right, paying it makes the rest of the discussion easier. The letter does not say you owe or do not owe.</p>
        </li>
      </ol>
      <div className={styles.recordsNote}>
        {Object.entries(ACCESS_WHAT as Record<string, string>).map(([key, label]) => (
          <label key={key} style={{ display: "flex", gap: 10, alignItems: "center", minHeight: 44 }}>
            <input type="checkbox" checked={what.includes(key)} onChange={() => toggle(key)} style={{ width: 20, height: 20 }} />
            <span>{label}</span>
          </label>
        ))}
        <input type="email" multiple placeholder="Board and manager emails" value={to} onChange={(event) => setTo(event.target.value)} />
      </div>
      <FillIn fields={FIELDS} values={values} onChange={(k, v) => setValues((x) => ({ ...x, [k]: v }))} />
      <div className={styles.idrDraftWrap}>
        <textarea className={styles.idrDraft} aria-label="Editable request to restore access" rows={16} value={draft} onChange={(event) => setDraft(event.target.value)} />
        <DraftLinks watch className={styles.idrOpenMail} to={to} subject="Request: restore access and show the basis for turning it off" body={draft} onOpen={() => send("draft_click", reference)} />
      </div>
    </div>
  );
}
