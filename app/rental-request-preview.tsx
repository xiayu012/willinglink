"use client";

import { useEffect, useState } from "react";
import { usePrefill } from "./use-prefill";
import { DraftLinks } from "./webmail-links";
import { FillIn, type Field } from "./fill-in";
import { MEETING_STATES } from "@/workers/gmail/special-meeting-states.mjs";
import { rentalRequestLetter } from "@/workers/gmail/rental-request.mjs";
import styles from "./home.module.css";

// 首页浮层：想出租房子，HOA 有租赁上限或不让租（2026-12-16，覆盖地图缺口五）。没有后台流程：业主从自己的邮箱发给董事会和物业。
// 加州多一段读过原文的 §4740、§4741；其他州只要书面规则、目前租赁数、候补名单、困难例外。
const send = (step: string, ref: string, detail?: string) => {
  const data = JSON.stringify({ flow: "rental_request", step, ref, detail });
  if (!navigator.sendBeacon?.("/api/fretgone/event", new Blob([data], { type: "application/json" }))) {
    fetch("/api/fretgone/event", { method: "POST", headers: { "content-type": "application/json" }, body: data, keepalive: true }).catch(() => {});
  }
};

export function RentalRequestPreview() {
  const [state, setState] = useState("");
  const [to, setTo] = useState("");
  const [values, setValues] = useState<Record<string, string>>({});
  // 聊天 / 搜索框已经问清或听到的内容，自动填进来（见 use-prefill.ts）。
  usePrefill("rental-request", (v, all) => {
    setValues((x) => ({ ...x, ...v }));
    if (v.state) setState(v.state);
    if (v.to) setTo(v.to);
  });
  const [draft, setDraft] = useState("");
  const [reference] = useState(() => Math.random().toString(36).slice(2, 10));
  const ca = state === "California";
  const fields: Field[] = [
    { key: "reason", label: "Why you want to rent (optional, e.g. I am moving for work)" },
    ...(ca
      ? [
          { key: "acquired", label: "The date you acquired title (from your deed or closing papers)" },
          { key: "tenantName", label: "Your tenant's name, if you have one" },
          { key: "tenantContact", label: "Your tenant's phone or email" },
        ]
      : []),
    { key: "hoaName", label: "HOA name" },
    { key: "name", label: "Your name" },
    { key: "home", label: "Your address or unit" },
  ];
  useEffect(() => {
    if (state) setDraft(rentalRequestLetter({ ...values, state }));
  }, [state, values]);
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
              <h3>Ask for the rule in writing</h3>
              <p>The rule on renting, when it took effect, how many homes are rented, the limit, and the waiting list.</p>
            </li>
            <li>
              <h3>{ca ? "California protects most owners" : "Ask about exceptions"}</h3>
              <p>{ca ? "A rule that took effect after you bought cannot stop you from renting, and a cap cannot be below 25 percent. We cite both, and you give the date you acquired title." : "Ask whether there is a hardship exception and where you are on the waiting list."}</p>
            </li>
          </ol>
          <div className={styles.recordsNote}>
            <input type="email" multiple placeholder="Board and manager emails" value={to} onChange={(event) => setTo(event.target.value)} />
          </div>
          <FillIn fields={fields} values={values} onChange={(k, v) => setValues((x) => ({ ...x, [k]: v }))} />
          <div className={styles.idrDraftWrap}>
            <textarea className={styles.idrDraft} aria-label="Editable request to rent out your home" rows={15} value={draft} onChange={(event) => setDraft(event.target.value)} />
            <DraftLinks watch className={styles.idrOpenMail} to={to} subject="Request: renting out my home" body={draft} onOpen={() => send("draft_click", reference, state)} />
          </div>
        </>
      )}
    </div>
  );
}
