"use client";

import { useEffect, useState } from "react";
import { usePrefill } from "./use-prefill";
import { DraftLinks } from "./webmail-links";
import { FillIn, type Field } from "./fill-in";
import { authorityRequestLetter } from "@/workers/gmail/authority-request.mjs";
import styles from "./home.module.css";

// 首页浮层：这个 HOA 凭什么管我、我必须加入付费吗（2026-12-17，覆盖地图缺口约 270 帖）。
// 没有后台流程，不引法条：只要求书面出示权力来源，并请求出示前不记录留置权。业主从自己的邮箱发出。
const send = (step: string, ref: string, detail?: string) => {
  const data = JSON.stringify({ flow: "authority_request", step, ref, detail });
  if (!navigator.sendBeacon?.("/api/fretgone/event", new Blob([data], { type: "application/json" }))) {
    fetch("/api/fretgone/event", { method: "POST", headers: { "content-type": "application/json" }, body: data, keepalive: true }).catch(() => {});
  }
};

const FIELDS: Field[] = [
  { key: "amount", label: "The amount they ask for (a number, e.g. 1250)" },
  { key: "hoaName", label: "HOA name" },
  { key: "name", label: "Your name" },
  { key: "home", label: "Your address or unit" },
];

export function AuthorityRequestPreview() {
  const [noDeed, setNoDeed] = useState(false);
  const [newlyFormed, setNewlyFormed] = useState(false);
  const [to, setTo] = useState("");
  const [values, setValues] = useState<Record<string, string>>({});
  // 聊天 / 搜索框已经问清或听到的内容，自动填进来（见 use-prefill.ts）。
  usePrefill("authority-request", (v, all) => {
    setValues((x) => ({ ...x, ...v }));
    if (typeof all.noDeed === "boolean") setNoDeed(all.noDeed);
    if (typeof all.newlyFormed === "boolean") setNewlyFormed(all.newlyFormed);
    if (v.to) setTo(v.to);
  });
  const [draft, setDraft] = useState("");
  const [reference] = useState(() => Math.random().toString(36).slice(2, 10));
  useEffect(() => {
    setDraft(authorityRequestLetter({ ...values, noDeed, newlyFormed }));
  }, [noDeed, newlyFormed, values]);
  return (
    <div className={styles.idrFields}>
      <ol className={styles.processList}>
        <li>
          <h3>Ask them to show their authority</h3>
          <p>An association can only charge what a recorded document gives it the right to charge. The letter asks for that document, the one that puts your home inside the association, and the provision that sets your assessment.</p>
        </li>
        <li>
          <h3>Ask them to hold off</h3>
          <p>The letter asks them not to record a lien or send your account to collection until they answer, and treats the amount as disputed.</p>
        </li>
        <li>
          <h3>Check before you decide</h3>
          <p>What they send tells you whether the association is real. This letter does not say you owe nothing or that you can stop paying.</p>
        </li>
      </ol>
      <div className={styles.recordsNote}>
        <label style={{ display: "flex", gap: 10, alignItems: "center", minHeight: 44 }}>
          <input type="checkbox" checked={noDeed} onChange={(event) => setNoDeed(event.target.checked)} style={{ width: 20, height: 20 }} />
          <span>My deed and closing papers never mentioned the association.</span>
        </label>
        <label style={{ display: "flex", gap: 10, alignItems: "center", minHeight: 44 }}>
          <input type="checkbox" checked={newlyFormed} onChange={(event) => setNewlyFormed(event.target.checked)} style={{ width: 20, height: 20 }} />
          <span>The association started after I bought my home.</span>
        </label>
        <input type="email" multiple placeholder="Board and manager emails" value={to} onChange={(event) => { setTo(event.target.value); if (event.target.value.length === 1) send("typed_email", reference); }} />
      </div>
      <FillIn fields={FIELDS} values={values} onChange={(k, v) => setValues((x) => ({ ...x, [k]: v }))} />
      <div className={styles.idrDraftWrap}>
        <textarea className={styles.idrDraft} aria-label="Editable request for the association's authority" rows={16} value={draft} onChange={(event) => setDraft(event.target.value)} />
        <DraftLinks watch className={styles.idrOpenMail} to={to} subject="Request: the association's authority over my home" body={draft} onOpen={() => send("draft_click", reference)} />
      </div>
    </div>
  );
}
