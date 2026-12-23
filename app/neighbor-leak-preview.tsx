"use client";

import { useEffect, useState } from "react";
import { usePrefill } from "./use-prefill";
import { DraftLinks } from "./webmail-links";
import { FillIn, type Field } from "./fill-in";
import { MEETING_STATES } from "@/workers/gmail/special-meeting-states.mjs";
import { neighborBoardLetter, neighborLeakLetter } from "@/workers/gmail/neighbor-leak.mjs";
import styles from "./home.module.css";

// 首页浮层：邻居家漏水到我家（2026-12-16，漏水堆里 214 个帖子是水从邻居家来；业主对业主，没有任何现成功能）。
// 没有后台流程：业主从自己的邮箱发给邻居，可以抄送董事会备案；邻居不理，再给董事会写第二封。
const send = (step: string, ref: string, detail?: string) => {
  const data = JSON.stringify({ flow: "neighbor_leak", step, ref, detail });
  if (!navigator.sendBeacon?.("/api/fretgone/event", new Blob([data], { type: "application/json" }))) {
    fetch("/api/fretgone/event", { method: "POST", headers: { "content-type": "application/json" }, body: data, keepalive: true }).catch(() => {});
  }
};

const FIELDS: Field[] = [
  { key: "neighbor", label: "Your neighbor's name, if you know it" },
  { key: "unit", label: "Their unit (e.g. Unit 4B)" },
  { key: "firstNoticed", label: "When you first noticed the water (e.g. December 10)" },
  { key: "symptoms", label: "What you see (e.g. a wet stain on the bathroom ceiling)" },
  { key: "found", label: "What a plumber has found, if anyone has looked (e.g. a slow leak in your shower plumbing)" },
  { key: "damage", label: "Damage so far (e.g. peeling paint, a soaked rug)" },
  { key: "shared", label: "Damaged parts both homes rely on (e.g. floor joists, the wall between us)" },
  { key: "evidence", label: "What you have kept (e.g. dated photos, a moisture reading, receipts)" },
  { key: "access", label: "When they can reach you (e.g. weekdays after 5 p.m.)" },
  { key: "hoaName", label: "HOA name" },
  { key: "name", label: "Your name" },
  { key: "home", label: "Your address or unit" },
];

export function NeighborLeakPreview() {
  const [state, setState] = useState("");
  const [neighborEmail, setNeighborEmail] = useState("");
  const [boardEmail, setBoardEmail] = useState("");
  const [values, setValues] = useState<Record<string, string>>({});
  // 聊天 / 搜索框已经问清或听到的内容，自动填进来（见 use-prefill.ts）。
  usePrefill("neighbor-leak", (v, all) => {
    setValues((x) => ({ ...x, ...v }));
    if (v.state) setState(v.state);
    if (typeof all.ownInsurer === "boolean") setOwnInsurer(all.ownInsurer);
    if (typeof all.urgent === "boolean") setUrgent(all.urgent);
    if (typeof all.noAnswer === "boolean") setNoAnswer(all.noAnswer);
  });
  const [urgent, setUrgent] = useState(false);
  const [ownInsurer, setOwnInsurer] = useState(false);
  const [copyBoard, setCopyBoard] = useState(true);
  const [noAnswer, setNoAnswer] = useState(false);
  const [draft, setDraft] = useState("");
  const [boardDraft, setBoardDraft] = useState("");
  const [reference] = useState(() => Math.random().toString(36).slice(2, 10));
  useEffect(() => {
    if (!state) return;
    setDraft(neighborLeakLetter({ ...values, state, urgent, ownInsurer, copyBoard, noAnswer }));
    setBoardDraft(neighborBoardLetter({ ...values, state, urgent, noAnswer }));
  }, [state, values, urgent, ownInsurer, copyBoard, noAnswer]);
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
              <h3>Write to your neighbor</h3>
              <p>A calm written note with your dates, a request to find the source, and their insurer&apos;s name and claim number.</p>
            </li>
            <li>
              <h3>{noAnswer ? "Write to the board today" : "No answer in 7 days"}</h3>
              <p>Send the second letter below to the board and ask whether it will use the association&apos;s right to enter a unit.</p>
            </li>
          </ol>
          <div className={styles.recordsNote}>
            <label>
              <span className="sr-only">Your neighbor&apos;s email, if you have it</span>
              <input type="email" placeholder="Your neighbor's email, if you have it" value={neighborEmail} onChange={(event) => setNeighborEmail(event.target.value)} />
            </label>
            <label>
              <span className="sr-only">Board and manager emails</span>
              <input type="email" multiple placeholder="Board and manager emails" value={boardEmail} onChange={(event) => setBoardEmail(event.target.value)} />
            </label>
            <p>No email for your neighbor? Print the letter and leave it at their door, mail it with a return receipt, or ask the manager to pass it on.</p>
          </div>
          <label className={styles.recordsNote} style={{ display: "flex", gap: 10, alignItems: "center", minHeight: 44 }}>
            <input type="checkbox" checked={urgent} onChange={(event) => setUrgent(event.target.checked)} style={{ width: 20, height: 20 }} />
            <span>Water is still coming in. Your neighbor gets 2 days instead of 7.</span>
          </label>
          <label className={styles.recordsNote} style={{ display: "flex", gap: 10, alignItems: "center", minHeight: 44 }}>
            <input type="checkbox" checked={ownInsurer} onChange={(event) => setOwnInsurer(event.target.checked)} style={{ width: 20, height: 20 }} />
            <span>I have told my own insurance company.</span>
          </label>
          <label className={styles.recordsNote} style={{ display: "flex", gap: 10, alignItems: "center", minHeight: 44 }}>
            <input type="checkbox" checked={noAnswer} onChange={(event) => setNoAnswer(event.target.checked)} style={{ width: 20, height: 20 }} />
            <span>I already tried to reach them and got no answer.</span>
          </label>
          <label className={styles.recordsNote} style={{ display: "flex", gap: 10, alignItems: "center", minHeight: 44 }}>
            <input type="checkbox" checked={copyBoard} onChange={(event) => setCopyBoard(event.target.checked)} style={{ width: 20, height: 20 }} />
            <span>Send a copy to the board, so there is a record.</span>
          </label>
          <FillIn fields={FIELDS} values={values} onChange={(k, v) => setValues((x) => ({ ...x, [k]: v }))} />
          <div className={styles.idrDraftWrap}>
            <textarea className={styles.idrDraft} aria-label="Editable letter to your neighbor" rows={14} value={draft} onChange={(event) => setDraft(event.target.value)} />
            <DraftLinks className={styles.idrOpenMail} to={neighborEmail} cc={copyBoard ? boardEmail : ""} subject="Water coming into my home from your unit" body={draft} onOpen={() => send("draft_click", reference, state)} />
          </div>
          <div className={styles.recordsNote}>
            <h3>{noAnswer ? "They already did not answer: send this to the board too" : "No answer after 7 days?"}</h3>
            <label>
              <span>When you first wrote to your neighbor (e.g. December 16)</span>
              <input type="text" value={values.firstWritten ?? ""} onChange={(event) => setValues((x) => ({ ...x, firstWritten: event.target.value }))} />
            </label>
          </div>
          <div className={styles.idrDraftWrap}>
            <textarea className={styles.idrDraft} aria-label="Editable letter to your board" rows={12} value={boardDraft} onChange={(event) => setBoardDraft(event.target.value)} />
            <DraftLinks className={styles.idrOpenMail} to={boardEmail} subject="Water coming into my unit: please help us reach the other owner" body={boardDraft} onOpen={() => send("draft_click", reference, `${state} board`)} />
          </div>
        </>
      )}
    </div>
  );
}
