"use client";

import { useEffect, useState } from "react";
import { usePrefill } from "./use-prefill";
import { DraftLinks } from "./webmail-links";
import { FillIn, type Field } from "./fill-in";
import { MEETING_STATES } from "@/workers/gmail/special-meeting-states.mjs";
import { towNoticeLetter } from "@/workers/gmail/tow-notice.mjs";
import styles from "./home.module.css";

// 首页浮层：HOA 把我的车拖走了（2026-12-16，覆盖地图缺口：拖车和停车权利）。没有后台流程：业主从自己的邮箱发给董事会和物业。
// 加州多一段读过原文的 Vehicle Code §22658；其他州只要书面理由、依据的标牌和通知、拖车公司和授权。
const send = (step: string, ref: string, detail?: string) => {
  const data = JSON.stringify({ flow: "tow_notice", step, ref, detail });
  if (!navigator.sendBeacon?.("/api/fretgone/event", new Blob([data], { type: "application/json" }))) {
    fetch("/api/fretgone/event", { method: "POST", headers: { "content-type": "application/json" }, body: data, keepalive: true }).catch(() => {});
  }
};

const FIELDS: Field[] = [
  { key: "when", label: "When it was towed (e.g. December 10)" },
  { key: "where", label: "Where it was parked (e.g. the visitor lot)" },
  { key: "company", label: "The towing company, if you know it" },
  { key: "amount", label: "What you paid to get it back (e.g. $480)" },
  { key: "hoaName", label: "HOA name" },
  { key: "name", label: "Your name" },
  { key: "home", label: "Your address or unit" },
];

export function TowNoticePreview() {
  const [state, setState] = useState("");
  const [noSign, setNoSign] = useState(false);
  const [noNotice, setNoNotice] = useState(false);
  const [to, setTo] = useState("");
  const [values, setValues] = useState<Record<string, string>>({});
  // 聊天 / 搜索框已经问清或听到的内容，自动填进来（见 use-prefill.ts）。
  usePrefill("tow-notice", (v, all) => {
    setValues((x) => ({ ...x, ...v }));
    if (v.state) setState(v.state);
    if (typeof all.noSign === "boolean") setNoSign(all.noSign);
    if (typeof all.noNotice === "boolean") setNoNotice(all.noNotice);
    if (v.to) setTo(v.to);
  });
  const [draft, setDraft] = useState("");
  const [reference] = useState(() => Math.random().toString(36).slice(2, 10));
  useEffect(() => {
    if (state) setDraft(towNoticeLetter({ ...values, state, noSign, noNotice }));
  }, [state, noSign, noNotice, values]);
  const ca = state === "California";
  return (
    <div className={styles.idrFields}>
      <div className={styles.recordsNote}>
        <label>
          <span className="sr-only">Select your property state</span>
          <select value={state} onChange={(event) => { setState(event.target.value); send("state_chosen", reference, event.target.value); }}>
            <option value="" disabled>
              Select your state
            </option>
            {MEETING_STATES.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </label>
      </div>
      {state && (
        <>
          <ol className={styles.processList}>
            <li>
              <h3>Ask for the reason in writing</h3>
              <p>The reason for the tow, the sign or notice the association relied on, the towing company and the authorization.</p>
            </li>
            <li>
              <h3>{ca ? "California sets strict conditions" : state === "Florida" ? "Florida sets strict conditions" : state === "Texas" ? "Texas sets conditions for towing" : "Keep your evidence"}</h3>
              <p>{ca ? "An association may tow only with a sign of the required size at every entrance, or after a 96-hour violation notice, or for an inoperable vehicle after 24 hours. If it did not comply, it owes double the towing and storage charges. We cite it." : state === "Texas" ? "Texas requires compliant signs, notice, and written verification to the towing company, where its parking law applies. We cite it." : state === "Florida" ? "A tow must follow Florida's notice, police report, fee and receipt rules. We cite them." : "Photograph the signs and the spot today, and keep your receipts."}</p>
            </li>
          </ol>
          <div className={styles.recordsNote}>
            <label style={{ display: "flex", gap: 10, alignItems: "center", minHeight: 44 }}>
              <input type="checkbox" checked={noSign} onChange={(event) => setNoSign(event.target.checked)} style={{ width: 20, height: 20 }} />
              <span>There was no sign at the entrance warning of towing.</span>
            </label>
            <label style={{ display: "flex", gap: 10, alignItems: "center", minHeight: 44 }}>
              <input type="checkbox" checked={noNotice} onChange={(event) => setNoNotice(event.target.checked)} style={{ width: 20, height: 20 }} />
              <span>I never received a notice of a parking violation before the tow.</span>
            </label>
            <input type="email" multiple placeholder="Board and manager emails" value={to} onChange={(event) => setTo(event.target.value)} />
          </div>
          <FillIn fields={FIELDS} values={values} onChange={(k, v) => setValues((x) => ({ ...x, [k]: v }))} />
          <div className={styles.idrDraftWrap}>
            <textarea className={styles.idrDraft} aria-label="Editable letter about a tow" rows={15} value={draft} onChange={(event) => setDraft(event.target.value)} />
            <DraftLinks watch className={styles.idrOpenMail} to={to} subject="Request: the basis for towing my vehicle" body={draft} onOpen={() => send("draft_click", reference, state)} />
          </div>
        </>
      )}
    </div>
  );
}
