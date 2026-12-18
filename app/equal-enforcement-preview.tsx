"use client";

import { useEffect, useState } from "react";
import { usePrefill } from "./use-prefill";
import { DraftLinks } from "./webmail-links";
import { FillIn, type Field } from "./fill-in";
import { equalEnforcementLetter } from "@/workers/gmail/equal-enforcement.mjs";
import styles from "./home.module.css";

// 首页浮层：董事或董事会同一条规则只罚你、别的邻居一样违反却没事（2026-12-17，jimmy 待办里的选择性执法）。
// 没有后台流程、不引法条：只要求停止、出示书面授权、说明谁指示谁施工、损坏谁修。业主从自己的邮箱发。
const send = (step: string, ref: string) => {
  const data = JSON.stringify({ flow: "equal_enforcement", step, ref });
  if (!navigator.sendBeacon?.("/api/fretgone/event", new Blob([data], { type: "application/json" }))) {
    fetch("/api/fretgone/event", { method: "POST", headers: { "content-type": "application/json" }, body: data, keepalive: true }).catch(() => {});
  }
};

const FIELDS: Field[] = [
  { key: "cited", label: "What the notice says (e.g. my trash cans being visible)" },
  { key: "citedOn", label: "Date of the notice (e.g. December 1)" },
  { key: "others", label: "Where others do the same, if you know (e.g. three houses on Elm Street)" },
  { key: "hoaName", label: "HOA name" },
  { key: "name", label: "Your name" },
  { key: "home", label: "Your address or unit" },
];

export function EqualEnforcementPreview() {
  const [to, setTo] = useState("");
  const [values, setValues] = useState<Record<string, string>>({});
  // 聊天 / 搜索框已经问清或听到的内容，自动填进来（见 use-prefill.ts）。
  usePrefill("equal-enforcement", (v, all) => {
    setValues((x) => ({ ...x, ...v }));
    if (v.to) setTo(v.to);
  });
  const [draft, setDraft] = useState("");
  const [reference] = useState(() => Math.random().toString(36).slice(2, 10));
  useEffect(() => {
    setDraft(equalEnforcementLetter(values));
  }, [values]);
  return (
    <div className={styles.idrFields}>
      <ol className={styles.processList}>
        <li>
          <h3>Ask how the rule is enforced</h3>
          <p>The letter asks for the rule and its source, the date it was first enforced, and the complaints and actions about the same issue in the last 12 months (home numbers can be left out).</p>
        </li>
        <li>
          <h3>Ask to pause the fine</h3>
          <p>It asks the board to hold any fine or further action until it replies and to enforce the rule the same way for every owner. It cites no law and accuses no one.</p>
        </li>
        <li>
          <h3>Keep your own record</h3>
          <p>Take dated photos of the same issue at other homes from the street.</p>
        </li>
      </ol>
      <div className={styles.recordsNote}>
        <input type="email" multiple placeholder="Board and manager emails" value={to} onChange={(event) => setTo(event.target.value)} />
      </div>
      <FillIn fields={FIELDS} values={values} onChange={(k, v) => setValues((x) => ({ ...x, [k]: v }))} />
      <div className={styles.idrDraftWrap}>
        <textarea className={styles.idrDraft} aria-label="Editable letter about equal enforcement" rows={16} value={draft} onChange={(event) => setDraft(event.target.value)} />
        <DraftLinks watch className={styles.idrOpenMail} to={to} subject="Request: how this rule is enforced, and a hold on this notice" body={draft} onOpen={() => send("draft_click", reference)} />
      </div>
    </div>
  );
}
