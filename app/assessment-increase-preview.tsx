"use client";

import { useEffect, useState } from "react";
import { usePrefill } from "./use-prefill";
import { DraftLinks } from "./webmail-links";
import { FillIn, type Field } from "./fill-in";
import { MEETING_STATES } from "@/workers/gmail/special-meeting-states.mjs";
import { assessmentIncreaseLetter, increasePercent } from "@/workers/gmail/assessment-increase.mjs";
import { citedStates } from "@/workers/gmail/owner-powers.mjs";
import styles from "./home.module.css";

// 首页浮层：会费涨得离谱、突然来一笔特别摊派（2026-12-16，覆盖地图“部分覆盖”里最大的一块）。
// 没有后台流程：业主从自己的邮箱发给董事会和物业。加州多一段读过原文的 §5605、§5610；
// 华盛顿、科罗拉多、罗得岛、犹他的业主可以直接否决预算，指向首页另一个功能。
const send = (step: string, ref: string, detail?: string) => {
  const data = JSON.stringify({ flow: "assessment_increase", step, ref, detail });
  if (!navigator.sendBeacon?.("/api/fretgone/event", new Blob([data], { type: "application/json" }))) {
    fetch("/api/fretgone/event", { method: "POST", headers: { "content-type": "application/json" }, body: data, keepalive: true }).catch(() => {});
  }
};

export function AssessmentIncreasePreview() {
  const [state, setState] = useState("");
  const [kind, setKind] = useState<"regular" | "special">("regular");
  const [to, setTo] = useState("");
  const [values, setValues] = useState<Record<string, string>>({});
  // 聊天 / 搜索框已经问清或听到的内容，自动填进来（见 use-prefill.ts）。
  usePrefill("assessment-increase", (v, all) => {
    setValues((x) => ({ ...x, ...v }));
    if (v.state) setState(v.state);
    if (typeof all.kind === "string" && all.kind) setKind(all.kind as never);
    if (v.to) setTo(v.to);
  });
  const [draft, setDraft] = useState("");
  const [reference] = useState(() => Math.random().toString(36).slice(2, 10));
  const rejectStates = citedStates("reject-budget") as string[];
  const fields: Field[] = [
    ...(kind === "regular"
      ? [
          { key: "oldAmount", label: "What you paid before (a number, e.g. 300)" },
          { key: "newAmount", label: "What they now charge (a number, e.g. 390)" },
          { key: "period", label: "Per what (e.g. month)" },
        ]
      : [{ key: "special", label: "The special assessment amount (a number, e.g. 6000)" }]),
    { key: "hoaName", label: "HOA name" },
    { key: "name", label: "Your name" },
    { key: "home", label: "Your address or unit" },
  ];
  useEffect(() => {
    if (state) setDraft(assessmentIncreaseLetter({ ...values, kind, state }));
  }, [state, kind, values]);
  const pct = kind === "regular" ? increasePercent(values.oldAmount, values.newAmount) : null;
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
              <h3>Ask for the numbers behind it</h3>
              <p>The budget, the notice, the minutes of the meeting that adopted it, and the rule that allows it.</p>
            </li>
            <li>
              <h3>{state === "California" ? "California limits big jumps" : rejectStates.includes(state) ? "Your state lets owners vote a budget down" : "Ask for the authority"}</h3>
              <p>
                {state === "California"
                  ? "A regular increase of more than 20 percent, or special assessments above 5 percent of the budget, needs a member vote, with emergency exceptions. We cite it."
                  : rejectStates.includes(state)
                    ? "Owners can reject the budget at a meeting. Use \"Reject your HOA's budget\" on this page."
                    : "We ask for the provision of your governing documents that authorizes it."}
              </p>
            </li>
          </ol>
          <div className={styles.recordsNote}>
            <label>
              <span>What is it?</span>
              <select value={kind} onChange={(event) => setKind(event.target.value as "regular" | "special")}>
                <option value="regular">A big increase in my regular dues</option>
                <option value="special">A special assessment</option>
              </select>
            </label>
            {pct !== null && <p>That is an increase of {pct}%.</p>}
            <input type="email" multiple placeholder="Board and manager emails" value={to} onChange={(event) => setTo(event.target.value)} />
          </div>
          <FillIn fields={fields} values={values} onChange={(k, v) => setValues((x) => ({ ...x, [k]: v }))} />
          <div className={styles.idrDraftWrap}>
            <textarea className={styles.idrDraft} aria-label="Editable request about an assessment increase" rows={15} value={draft} onChange={(event) => setDraft(event.target.value)} />
            <DraftLinks watch className={styles.idrOpenMail} to={to} subject="Request: the basis for the assessment increase" body={draft} onOpen={() => send("draft_click", reference, state)} />
          </div>
        </>
      )}
    </div>
  );
}
