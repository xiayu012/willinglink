"use client";

import { useEffect, useState } from "react";
import { usePrefill } from "./use-prefill";
import { DraftLinks } from "./webmail-links";
import { FillIn, type Field } from "./fill-in";
import { developerTurnoverLetter, TURNOVER_PROBLEMS } from "@/workers/gmail/developer-turnover.mjs";
import styles from "./home.module.css";

// 首页浮层：开发商还控制着 HOA，业主想接手（2026-12-17，语义近邻约 1,700 个帖子）。没有后台流程、不引法条：
// 只要求开发商书面说明移交的安排，并索要业主有权看的基本文件；业主从自己的邮箱发。
const send = (step: string, ref: string) => {
  const data = JSON.stringify({ flow: "developer_turnover", step, ref });
  if (!navigator.sendBeacon?.("/api/fretgone/event", new Blob([data], { type: "application/json" }))) {
    fetch("/api/fretgone/event", { method: "POST", headers: { "content-type": "application/json" }, body: data, keepalive: true }).catch(() => {});
  }
};

const FIELDS: Field[] = [
  { key: "since", label: "Since when you have owned (e.g. March 2023)" },
  { key: "hoaName", label: "HOA name" },
  { key: "name", label: "Your name" },
  { key: "home", label: "Your address or unit" },
];

export function DeveloperTurnoverPreview() {
  const [problems, setProblems] = useState<string[]>([]);
  const [to, setTo] = useState("");
  const [values, setValues] = useState<Record<string, string>>({});
  // 聊天 / 搜索框已经问清或听到的内容，自动填进来（见 use-prefill.ts）。
  usePrefill("developer-turnover", (v, all) => {
    setValues((x) => ({ ...x, ...v }));
    if (Array.isArray(all.problems)) setProblems(all.problems);
    if (v.to) setTo(v.to);
  });
  const [draft, setDraft] = useState("");
  const [reference] = useState(() => Math.random().toString(36).slice(2, 10));
  useEffect(() => {
    setDraft(developerTurnoverLetter({ ...values, problems }));
  }, [problems, values]);
  const toggle = (key: string) => setProblems((p) => (p.includes(key) ? p.filter((k) => k !== key) : [...p, key]));
  return (
    <div className={styles.idrFields}>
      <ol className={styles.processList}>
        <li>
          <h3>Ask for a handover plan</h3>
          <p>The letter asks the developer for the date or conditions of the handover, the date of the first owners meeting, who the directors are and who appointed them.</p>
        </li>
        <li>
          <h3>Ask for the basics owners should see</h3>
          <p>It asks for the budget, the reserve balance, the latest financial statement and the recorded declaration and bylaws. It cites no law.</p>
        </li>
        <li>
          <h3>Do it together</h3>
          <p>Invite your neighbors to sign the same letter with the card "Do it together with your neighbors".</p>
        </li>
      </ol>
      <div className={styles.recordsNote}>
        {Object.entries(TURNOVER_PROBLEMS as Record<string, string>).map(([key, label]) => (
          <label key={key} style={{ display: "flex", gap: 10, alignItems: "center", minHeight: 44 }}>
            <input type="checkbox" checked={problems.includes(key)} onChange={() => toggle(key)} style={{ width: 20, height: 20 }} />
            <span>{label}</span>
          </label>
        ))}
        <input type="email" multiple placeholder="Developer and manager emails" value={to} onChange={(event) => setTo(event.target.value)} />
      </div>
      <FillIn fields={FIELDS} values={values} onChange={(k, v) => setValues((x) => ({ ...x, [k]: v }))} />
      <div className={styles.idrDraftWrap}>
        <textarea className={styles.idrDraft} aria-label="Editable request for the handover to owners" rows={16} value={draft} onChange={(event) => setDraft(event.target.value)} />
        <DraftLinks watch className={styles.idrOpenMail} to={to} subject="Request: a plan to hand the association over to the owners" body={draft} onOpen={() => send("draft_click", reference)} />
      </div>
    </div>
  );
}
