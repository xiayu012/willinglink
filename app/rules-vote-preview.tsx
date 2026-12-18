"use client";

import { useEffect, useState } from "react";
import { usePrefill } from "./use-prefill";
import { DraftLinks } from "./webmail-links";
import { FillIn, type Field } from "./fill-in";
import { rulesVoteLetter, RULES_PROBLEMS } from "@/workers/gmail/rules-vote.mjs";
import styles from "./home.module.css";

// 首页浮层：没经业主投票就改规则或章程（2026-12-17，语义聚类约 400 个帖子）。没有后台流程、不引法条：
// 只要求开发商书面说明移交的安排，并索要业主有权看的基本文件；业主从自己的邮箱发。
const send = (step: string, ref: string) => {
  const data = JSON.stringify({ flow: "rules_vote", step, ref });
  if (!navigator.sendBeacon?.("/api/fretgone/event", new Blob([data], { type: "application/json" }))) {
    fetch("/api/fretgone/event", { method: "POST", headers: { "content-type": "application/json" }, body: data, keepalive: true }).catch(() => {});
  }
};

const FIELDS: Field[] = [
  { key: "rule", label: "The rule or amendment (e.g. the new pet limit)" },
  { key: "adoptedOn", label: "When it was adopted, if you know (e.g. October)" },
  { key: "hoaName", label: "HOA name" },
  { key: "name", label: "Your name" },
  { key: "home", label: "Your address or unit" },
];

export function RulesVotePreview() {
  const [what, setWhat] = useState<string[]>([]);
  const [to, setTo] = useState("");
  const [values, setValues] = useState<Record<string, string>>({});
  // 聊天 / 搜索框已经问清或听到的内容，自动填进来（见 use-prefill.ts）。
  usePrefill("rules-vote", (v, all) => {
    setValues((x) => ({ ...x, ...v }));
    if (Array.isArray(all.problems)) setWhat(all.problems);
    if (v.to) setTo(v.to);
  });
  const [draft, setDraft] = useState("");
  const [reference] = useState(() => Math.random().toString(36).slice(2, 10));
  useEffect(() => {
    setDraft(rulesVoteLetter({ ...values, problems: what }));
  }, [what, values]);
  const toggle = (key: string) => setWhat((p) => (p.includes(key) ? p.filter((k) => k !== key) : [...p, key]));
  return (
    <div className={styles.idrFields}>
      <ol className={styles.processList}>
        <li>
          <h3>Ask how the rule was adopted</h3>
          <p>The letter asks for the full text, the date and the meeting or ballot, the notice owners were sent, the vote result and the number needed, and the recorded copy.</p>
        </li>
        <li>
          <h3>Ask to pause enforcement</h3>
          <p>It asks the association not to enforce the rule against you until it shows how it was adopted, and for the provision of the governing documents that allows it. It cites no law.</p>
        </li>
        <li>
          <h3>Do it together</h3>
          <p>A joint letter from several owners is harder to ignore: use the "Do it together with your neighbors" card.</p>
        </li>
      </ol>
      <div className={styles.recordsNote}>
        {Object.entries(RULES_PROBLEMS as Record<string, string>).map(([key, label]) => (
          <label key={key} style={{ display: "flex", gap: 10, alignItems: "center", minHeight: 44 }}>
            <input type="checkbox" checked={what.includes(key)} onChange={() => toggle(key)} style={{ width: 20, height: 20 }} />
            <span>{label}</span>
          </label>
        ))}
        <input type="email" multiple placeholder="Board and manager emails" value={to} onChange={(event) => setTo(event.target.value)} />
      </div>
      <FillIn fields={FIELDS} values={values} onChange={(k, v) => setValues((x) => ({ ...x, [k]: v }))} />
      <div className={styles.idrDraftWrap}>
        <textarea className={styles.idrDraft} aria-label="Editable request about how the rule was adopted" rows={16} value={draft} onChange={(event) => setDraft(event.target.value)} />
        <DraftLinks watch className={styles.idrOpenMail} to={to} subject="Request: how this rule was adopted, and a hold on enforcing it" body={draft} onOpen={() => send("draft_click", reference)} />
      </div>
    </div>
  );
}
