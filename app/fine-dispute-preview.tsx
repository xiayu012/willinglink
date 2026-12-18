"use client";

import { useEffect, useMemo, useState } from "react";
import { usePrefill } from "./use-prefill";
import { DraftLinks } from "./webmail-links";
import { FillIn, type Field } from "./fill-in";
import { FINE_STATES, fineRule, hasSeparateCondoRule } from "@/workers/gmail/fine-dispute-states.mjs";
import { letterText } from "@/workers/gmail/fine-dispute.mjs";
import styles from "./home.module.css";

// 首页浮层：选州（50 州 + DC 都有）→ 有法可依：五栏 + 网页上直接生成的异议信，业主一键发给董事会、抄送我们（[FG-FN-…]）。
// 2026-12-10 jimmy：不再先发给我们、我们回信、业主再转发；抄送到我们就记成已寄出并开始计时。
// 法律上没有这回事的州：只显示几行说明，不给草稿（jimmy 2026-12-09）。
type Kind = "hoa" | "condo";
const FINE_FIELDS: Field[] = [
  { key: "fines", label: "Each fine or notice: amount (if any), date, reason (one per line)", multiline: true },
  { key: "others", label: "Other homes with the same issue that were not cited (optional, e.g. five other houses on Oak Street have the same fence)" },
  { key: "hoa", label: "HOA name" },
  { key: "name", label: "Your name" },
  { key: "home", label: "Your address or unit" },
];

const send = (step: string, ref: string, detail?: string) => {
  const data = JSON.stringify({ flow: "fine_dispute", step, ref, detail });
  if (!navigator.sendBeacon?.("/api/fretgone/event", new Blob([data], { type: "application/json" }))) {
    fetch("/api/fretgone/event", { method: "POST", headers: { "content-type": "application/json" }, body: data, keepalive: true }).catch(() => {});
  }
};



export function FineDisputePreview() {
  const [state, setState] = useState("");
  const [kind, setKind] = useState<Kind>("hoa");
  const [noticeOnly, setNoticeOnly] = useState(false);
  const [draft, setDraft] = useState("");
  const [board, setBoard] = useState("");
  const [values, setValues] = useState<Record<string, string>>({});
  // 聊天 / 搜索框已经问清或听到的内容，自动填进来（见 use-prefill.ts）。
  usePrefill("fine-dispute", (v, all) => {
    setValues((x) => ({ ...x, ...v }));
    if (v.state) setState(v.state);
    if (all.kind === "hoa" || all.kind === "condo") setKind(all.kind);
    if (typeof all.noticeOnly === "boolean") setNoticeOnly(all.noticeOnly);
  });
  const [reference] = useState(() => Math.random().toString(36).slice(2, 10));
  const split = state ? hasSeparateCondoRule(state) : false;
  const rule = state ? fineRule(state, split ? kind : "hoa") : null;
  const kindLabel = kind === "condo" ? "condo" : "HOA";
  const subject = useMemo(
    () => (state ? `Dispute of fines — ${state} ${split ? kindLabel : "HOA"} [FG-FN-${reference}]` : ""),
    [state, split, kindLabel, reference],
  );

  useEffect(() => {
    if (state) send("state_chosen", reference, `${state} ${split ? kind : "hoa"}`);
  }, [state, kind, split, reference]);

  // 选州 / 类型后在网页上直接生成异议信（同一个 letterText，跟以前邮件回过去的信一字不差），业主在框里改。
  useEffect(() => {
    const r = state ? fineRule(state, split ? kind : "hoa") : null;
    const fines = (values.fines || "").split("\n").map((l) => l.replace(/^\s*[-*•]\s*/, "").trim()).filter(Boolean);
    if (r && !r.none) setDraft(letterText({ state, kind: split ? kind : "hoa", fines, hoaName: values.hoa || "", name: values.name || "", home: values.home || "", signingAs: "owner", others: values.others || "", noticeOnly }));
  }, [state, kind, split, values, noticeOnly]);

  return (
    <div className={styles.idrFields}>
      <div className={styles.recordsNote}>
        <label>
          <span className="sr-only">Select your property state</span>
          <select value={state} onChange={(event) => setState(event.target.value)}>
            <option value="" disabled>
              Select your state
            </option>
            {FINE_STATES.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </label>
        {split && (
          <label>
            <span className="sr-only">Type of community</span>
            <select value={kind} onChange={(event) => setKind(event.target.value as Kind)}>
              <option value="hoa">HOA (houses or townhomes)</option>
              <option value="condo">Condo</option>
            </select>
          </label>
        )}
      </div>
      {rule?.none && <p className={styles.recordsNote}>{rule.note}</p>}
      {rule && !rule.none && (
        <>
          <p className={styles.recordsNote}>
            <strong>If you don&apos;t pay: </strong>
            {rule.worst}
          </p>
          <ol className={styles.processList}>
            <li>
              <h3>Notice and hearing</h3>
              <p>{rule.hearing}</p>
            </li>
            <li>
              <h3>Deadline</h3>
              <p>{rule.ask}</p>
            </li>
            <li>
              <h3>Who decides</h3>
              <p>{rule.who}</p>
            </li>
            <li>
              <h3>Cap</h3>
              <p>{rule.cap}</p>
            </li>
          </ol>
          <p className={styles.recordsNote}>
            Your letter, citing {rule.law}. Board silent? We send you a follow-up.
          </p>
          <label className={styles.recordsNote} style={{ display: "flex", gap: 10, alignItems: "center", minHeight: 44 }}>
            <input type="checkbox" checked={noticeOnly} onChange={(event) => setNoticeOnly(event.target.checked)} style={{ width: 20, height: 20 }} />
            <span>I only got a violation notice so far. No fine yet.</span>
          </label>
          <div className={styles.recordsNote}>
            <label>
              <span className="sr-only">Board or manager email</span>
              <input type="email" placeholder="Board or manager email" value={board} onChange={(event) => setBoard(event.target.value)} />
            </label>
          </div>
          <FillIn fields={FINE_FIELDS} values={values} onChange={(k, v) => setValues((x) => ({ ...x, [k]: v }))} />
          <div className={styles.idrDraftWrap}>
            <textarea
              className={styles.idrDraft}
              aria-label="Editable dispute letter to your board"
              rows={14}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
            />
            <DraftLinks
              className={styles.idrOpenMail}
              to={board}
              cc="contact@fretgone.com"
              subject={subject}
              body={draft}
              onOpen={() => send("draft_click", reference, `${state} ${split ? kind : "hoa"}`)}
            />
          </div>
          <p className={styles.freeUseNote}>General information, not legal advice.</p>
        </>
      )}
    </div>
  );
}
