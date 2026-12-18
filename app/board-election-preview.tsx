"use client";

import { useEffect, useState } from "react";
import { usePrefill } from "./use-prefill";
import { DraftLinks } from "./webmail-links";
import { FillIn, type Field } from "./fill-in";
import { MEETING_STATES } from "@/workers/gmail/special-meeting-states.mjs";
import { boardElectionLetter, ELECTION_PROBLEMS } from "@/workers/gmail/board-election.mjs";
import styles from "./home.module.css";

// 首页浮层：董事会选举：通知、提名、选票和选举记录（2026-12-17，语义近邻约 1,000 个帖子）。没有后台流程：业主从自己的邮箱发。
// 加州引读过原文的 Civil Code §5105、§5115、§5125、§5145。
const send = (step: string, ref: string, detail?: string) => {
  const data = JSON.stringify({ flow: "board_election", step, ref, detail });
  if (!navigator.sendBeacon?.("/api/fretgone/event", new Blob([data], { type: "application/json" }))) {
    fetch("/api/fretgone/event", { method: "POST", headers: { "content-type": "application/json" }, body: data, keepalive: true }).catch(() => {});
  }
};

const FIELDS: Field[] = [
  { key: "item", label: "A question you want answered in writing (e.g. the write-in candidate)" },
  { key: "hoaName", label: "HOA name" },
  { key: "name", label: "Your name" },
  { key: "home", label: "Your address or unit" },
];

export function BoardElectionPreview() {
  const [state, setState] = useState("");
  const [problems, setProblems] = useState<string[]>([]);
  const [to, setTo] = useState("");
  const [values, setValues] = useState<Record<string, string>>({});
  // 聊天 / 搜索框已经问清或听到的内容，自动填进来（见 use-prefill.ts）。
  usePrefill("board-election", (v, all) => {
    setValues((x) => ({ ...x, ...v }));
    if (v.state) setState(v.state);
    if (Array.isArray(all.problems)) setProblems(all.problems);
    if (v.to) setTo(v.to);
  });
  const [draft, setDraft] = useState("");
  const [reference] = useState(() => Math.random().toString(36).slice(2, 10));
  useEffect(() => {
    if (state) setDraft(boardElectionLetter({ ...values, problems, state }));
  }, [state, problems, values]);
  const toggle = (key: string) => setProblems((p) => (p.includes(key) ? p.filter((k) => k !== key) : [...p, key]));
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
              <h3>Ask for the rules, the notice and the records</h3>
              <p>The letter asks for the written election rules and the name of the inspector, the nomination deadline and candidate list, when and where ballots are returned and counted, and to inspect the ballots and proxies if you have questions.</p>
            </li>
            <li>
              <h3>{state === "California" ? "California sets election notice and ballot rules" : "Put it in writing"}</h3>
              <p>{state === "California" ? "Notice of the nomination deadline and of the ballot count 30 days ahead, no rule that stops a member from nominating themself, and ballots open to inspection on written request if the election is challenged. We cite it." : "We ask the board to put the rules, dates and candidate list in writing."}</p>
            </li>
            <li>
              <h3>Still nothing?</h3>
              <p>Ask for the records or call a special meeting with the tools already on this page.</p>
            </li>
          </ol>
          <div className={styles.recordsNote}>
            {Object.entries(ELECTION_PROBLEMS as Record<string, string>).map(([key, label]) => (
              <label key={key} style={{ display: "flex", gap: 10, alignItems: "center", minHeight: 44 }}>
                <input type="checkbox" checked={problems.includes(key)} onChange={() => toggle(key)} style={{ width: 20, height: 20 }} />
                <span>{label}</span>
              </label>
            ))}
            <input type="email" multiple placeholder="Board and manager emails" value={to} onChange={(event) => setTo(event.target.value)} />
          </div>
          <FillIn fields={FIELDS} values={values} onChange={(k, v) => setValues((x) => ({ ...x, [k]: v }))} />
          <div className={styles.idrDraftWrap}>
            <textarea className={styles.idrDraft} aria-label="Editable request about the board election" rows={16} value={draft} onChange={(event) => setDraft(event.target.value)} />
            <DraftLinks watch className={styles.idrOpenMail} to={to} subject="Request: the board election rules, notice and records" body={draft} onOpen={() => send("draft_click", reference, state)} />
          </div>
        </>
      )}
    </div>
  );
}
