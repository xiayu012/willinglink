"use client";

import { useEffect, useState } from "react";
import { usePrefill } from "./use-prefill";
import { DraftLinks } from "./webmail-links";
import { FillIn, type Field } from "./fill-in";
import { streetParkingLetter } from "@/workers/gmail/street-parking.mjs";
import styles from "./home.module.css";

// 首页浮层：董事或董事会HOA 不让在街上停车（可能是公共街道）（2026-12-17，语义近邻约 4,500 个帖子）。
// 没有后台流程、不引法条：只要求停止、出示书面授权、说明谁指示谁施工、损坏谁修。业主从自己的邮箱发。
const send = (step: string, ref: string) => {
  const data = JSON.stringify({ flow: "street_parking", step, ref });
  if (!navigator.sendBeacon?.("/api/fretgone/event", new Blob([data], { type: "application/json" }))) {
    fetch("/api/fretgone/event", { method: "POST", headers: { "content-type": "application/json" }, body: data, keepalive: true }).catch(() => {});
  }
};

const FIELDS: Field[] = [
  { key: "street", label: "The street (e.g. Maple Lane)" },
  { key: "noticeOn", label: "Date of the notice (e.g. December 1)" },
  { key: "townSays", label: "What the town or county told you, if anything (e.g. the town maintains Maple Lane as a public road)" },
  { key: "hoaName", label: "HOA name" },
  { key: "name", label: "Your name" },
  { key: "home", label: "Your address or unit" },
];

export function StreetParkingPreview() {
  const [to, setTo] = useState("");
  const [values, setValues] = useState<Record<string, string>>({});
  // 聊天 / 搜索框已经问清或听到的内容，自动填进来（见 use-prefill.ts）。
  usePrefill("street-parking", (v, all) => {
    setValues((x) => ({ ...x, ...v }));
    if (v.to) setTo(v.to);
  });
  const [draft, setDraft] = useState("");
  const [reference] = useState(() => Math.random().toString(36).slice(2, 10));
  useEffect(() => {
    setDraft(streetParkingLetter(values));
  }, [values]);
  return (
    <div className={styles.idrFields}>
      <ol className={styles.processList}>
        <li>
          <h3>Ask where the authority comes from</h3>
          <p>The letter asks the association for the recorded provision that lets it control parking on this street, whether it owns the street or holds an easement, and how owners were told.</p>
        </li>
        <li>
          <h3>Ask to pause the fine and the tow</h3>
          <p>It asks the association not to fine you or tow your vehicle until it answers, and for the hearing procedure. It cites no law.</p>
        </li>
        <li>
          <h3>Ask the town or county too</h3>
          <p>Call or email the town or county and ask whether the street is a public road and who maintains it. Put what they say in the "town or county" box and the letter will mention it.</p>
        </li>
      </ol>
      <div className={styles.recordsNote}>
        <input type="email" multiple placeholder="Board and manager emails" value={to} onChange={(event) => setTo(event.target.value)} />
      </div>
      <FillIn fields={FIELDS} values={values} onChange={(k, v) => setValues((x) => ({ ...x, [k]: v }))} />
      <div className={styles.idrDraftWrap}>
        <textarea className={styles.idrDraft} aria-label="Editable letter about street parking" rows={16} value={draft} onChange={(event) => setDraft(event.target.value)} />
        <DraftLinks watch className={styles.idrOpenMail} to={to} subject="Request: the authority for this parking rule, and a hold on this notice" body={draft} onOpen={() => send("draft_click", reference)} />
      </div>
    </div>
  );
}
