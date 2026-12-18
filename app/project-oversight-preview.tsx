"use client";

import { useEffect, useState } from "react";
import { usePrefill } from "./use-prefill";
import { DraftLinks } from "./webmail-links";
import { FillIn, type Field } from "./fill-in";
import { projectOversightLetter, PROJECT_ASKS } from "@/workers/gmail/project-oversight.mjs";
import styles from "./home.module.css";

// 首页浮层：协会要做大工程：先看合同、报价、承包商资质和付款（2026-12-17，语义聚类约 250 个帖子）。没有后台流程、不引法条：
// 只要求开发商书面说明移交的安排，并索要业主有权看的基本文件；业主从自己的邮箱发。
const send = (step: string, ref: string) => {
  const data = JSON.stringify({ flow: "project_oversight", step, ref });
  if (!navigator.sendBeacon?.("/api/fretgone/event", new Blob([data], { type: "application/json" }))) {
    fetch("/api/fretgone/event", { method: "POST", headers: { "content-type": "application/json" }, body: data, keepalive: true }).catch(() => {});
  }
};

const FIELDS: Field[] = [
  { key: "project", label: "The project (e.g. roof replacement)" },
  { key: "cost", label: "The cost you were told (e.g. $900,000)" },
  { key: "hoaName", label: "HOA name" },
  { key: "name", label: "Your name" },
  { key: "home", label: "Your address or unit" },
];

export function ProjectOversightPreview() {
  const [what, setWhat] = useState<string[]>([]);
  const [to, setTo] = useState("");
  const [values, setValues] = useState<Record<string, string>>({});
  // 聊天 / 搜索框已经问清或听到的内容，自动填进来（见 use-prefill.ts）。
  usePrefill("project-oversight", (v, all) => {
    setValues((x) => ({ ...x, ...v }));
    if (Array.isArray(all.asks)) setWhat(all.asks);
    if (v.to) setTo(v.to);
  });
  const [draft, setDraft] = useState("");
  const [reference] = useState(() => Math.random().toString(36).slice(2, 10));
  useEffect(() => {
    setDraft(projectOversightLetter({ ...values, asks: what }));
  }, [what, values]);
  const toggle = (key: string) => setWhat((p) => (p.includes(key) ? p.filter((k) => k !== key) : [...p, key]));
  return (
    <div className={styles.idrFields}>
      <ol className={styles.processList}>
        <li>
          <h3>Ask to see the basics before you pay</h3>
          <p>The letter asks for the signed contract and scope, the bids and why this contractor was chosen, the license and insurance, the engineer's report, and the payment schedule with lien waivers. Tick only what you want, or leave all unticked for everything.</p>
        </li>
        <li>
          <h3>Ask for a meeting before the work or the bill</h3>
          <p>It asks the board to explain the project, the cost and any special assessment at a board meeting and to let owners ask questions first. It cites no law and accuses no one.</p>
        </li>
        <li>
          <h3>Do it together</h3>
          <p>Several owners asking carries more weight: invite your neighbors with the "Do it together" card.</p>
        </li>
      </ol>
      <div className={styles.recordsNote}>
        {Object.entries(PROJECT_ASKS as Record<string, string>).map(([key, label]) => (
          <label key={key} style={{ display: "flex", gap: 10, alignItems: "center", minHeight: 44 }}>
            <input type="checkbox" checked={what.includes(key)} onChange={() => toggle(key)} style={{ width: 20, height: 20 }} />
            <span>{label}</span>
          </label>
        ))}
        <input type="email" multiple placeholder="Board and manager emails" value={to} onChange={(event) => setTo(event.target.value)} />
      </div>
      <FillIn fields={FIELDS} values={values} onChange={(k, v) => setValues((x) => ({ ...x, [k]: v }))} />
      <div className={styles.idrDraftWrap}>
        <textarea className={styles.idrDraft} aria-label="Editable request about the project" rows={16} value={draft} onChange={(event) => setDraft(event.target.value)} />
        <DraftLinks watch className={styles.idrOpenMail} to={to} subject="Request: the project documents and a meeting before work starts" body={draft} onOpen={() => send("draft_click", reference)} />
      </div>
    </div>
  );
}
