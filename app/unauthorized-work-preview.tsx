"use client";

import { useEffect, useState } from "react";
import { usePrefill } from "./use-prefill";
import { DraftLinks } from "./webmail-links";
import { FillIn, type Field } from "./fill-in";
import { unauthorizedWorkLetter } from "@/workers/gmail/unauthorized-work.mjs";
import styles from "./home.module.css";

// 首页浮层：董事或董事会没经你同意动了你的房子、院子，或擅自叫承包商进来（2026-12-17，语义近邻约 2,200 个帖子）。
// 没有后台流程、不引法条：只要求停止、出示书面授权、说明谁指示谁施工、损坏谁修。业主从自己的邮箱发。
const send = (step: string, ref: string) => {
  const data = JSON.stringify({ flow: "unauthorized_work", step, ref });
  if (!navigator.sendBeacon?.("/api/fretgone/event", new Blob([data], { type: "application/json" }))) {
    fetch("/api/fretgone/event", { method: "POST", headers: { "content-type": "application/json" }, body: data, keepalive: true }).catch(() => {});
  }
};

const FIELDS: Field[] = [
  { key: "what", label: "What was done (one short line)" },
  { key: "where", label: "Where (e.g. my back yard)" },
  { key: "when", label: "When (e.g. December 3)" },
  { key: "who", label: "Who arranged it, if you know (e.g. the board president)" },
  { key: "contractor", label: "The contractor, if you know" },
  { key: "damage", label: "The damage or result (one short line)" },
  { key: "hoaName", label: "HOA name" },
  { key: "name", label: "Your name" },
  { key: "home", label: "Your address or unit" },
];

export function UnauthorizedWorkPreview() {
  const [to, setTo] = useState("");
  const [values, setValues] = useState<Record<string, string>>({});
  // 聊天 / 搜索框已经问清或听到的内容，自动填进来（见 use-prefill.ts）。
  usePrefill("unauthorized-work", (v, all) => {
    setValues((x) => ({ ...x, ...v }));
    if (v.to) setTo(v.to);
  });
  const [draft, setDraft] = useState("");
  const [reference] = useState(() => Math.random().toString(36).slice(2, 10));
  useEffect(() => {
    setDraft(unauthorizedWorkLetter(values));
  }, [values]);
  return (
    <div className={styles.idrFields}>
      <ol className={styles.processList}>
        <li>
          <h3>Ask them to stop and show their authority</h3>
          <p>The letter asks the board to confirm in writing that no more work will be done on your property without your written agreement, and to show the board decision or the rule that allowed it.</p>
        </li>
        <li>
          <h3>Ask who did it and who pays</h3>
          <p>It asks who gave the instruction, who the contractor is, and who will repair the damage and by when. It asks to put this on the agenda of the next board meeting.</p>
        </li>
        <li>
          <h3>Keep your own record</h3>
          <p>Take photos of the damage and the date today. The letter cites no law and does not accuse anyone.</p>
        </li>
      </ol>
      <div className={styles.recordsNote}>
        <input type="email" multiple placeholder="Board and manager emails" value={to} onChange={(event) => setTo(event.target.value)} />
      </div>
      <FillIn fields={FIELDS} values={values} onChange={(k, v) => setValues((x) => ({ ...x, [k]: v }))} />
      <div className={styles.idrDraftWrap}>
        <textarea className={styles.idrDraft} aria-label="Editable letter about unauthorized work" rows={16} value={draft} onChange={(event) => setDraft(event.target.value)} />
        <DraftLinks watch className={styles.idrOpenMail} to={to} subject="Request: stop work and show the authority for it" body={draft} onOpen={() => send("draft_click", reference)} />
      </div>
    </div>
  );
}
