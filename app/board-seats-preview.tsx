"use client";

import { useEffect, useState } from "react";
import { usePrefill } from "./use-prefill";
import { FillIn, type Field } from "./fill-in";
import { DraftLinks } from "./webmail-links";
import { MEETING_STATES } from "@/workers/gmail/special-meeting-states.mjs";
import styles from "./home.module.css";

// 首页浮层：补齐董事会空位（2026-12-13，从 CO 案例 1yjcuxt 来：董事会只剩两个人，一有分歧就卡住）。
// 难的是拉到人，所以主体是一封业主自己发给邻居的短信件；空位由谁填只写读过原文的州。
const FILL: Record<string, string> = {
  // C.R.S. §7-128-110(1)（社团法人法；章程另有规定的从章程）
  Colorado: "Unless your bylaws say otherwise, the board or the owners can fill an empty seat. If too few directors are left for a quorum, a majority of those left can still appoint (C.R.S. §7-128-110).",
  // 68 Pa.C.S. §3303(a)、§5303(a)
  Pennsylvania: "The board may appoint someone to finish an empty term (68 Pa.C.S. §3303 for condos, §5303 for planned communities).",
};
const OTHER = "Your bylaws say who fills an empty seat. Look for “Vacancies”.";

// 2026-12-13 jimmy："太不疼不痒了"。不是招聘广告：把利害摆给全体业主（事实 + 不补人的后果），推动力来自事实本身。
// 不填也能发；填了的事实写进信里。
const FIELDS: Field[] = [
  { key: "directors", label: "Directors left (for example 2)" },
  { key: "waiting", label: "Repairs or decisions that are stuck" },
  { key: "reserves", label: "Reserves funded (for example 30%)" },
];

const SUBJECT = "Our board is short of people, and it affects all of us";

// 模板：后果要一眼看得出因果（人少 → 事情拖 → 大家花钱）。jimmy 同日否掉了火灾、盗款、接管那一串：外行看着像危言耸听。
function neighborsLetter(v: Record<string, string>) {
  const clean = (x?: string) => (x || "").replace(/\s+/g, " ").trim().replace(/[.]+$/, "");
  const directors = clean(v.directors), waiting = clean(v.waiting), reserves = clean(v.reserves);
  return [
    "Neighbors,",
    "",
    directors ? `Our board is down to ${directors} directors. With so few, decisions stall.` : "Our board is short of directors. With so few, decisions stall.",
    ...(waiting ? [`Stuck right now: ${waiting}.`] : []),
    ...(reserves ? [`Money set aside for repairs: about ${reserves} of what is needed.`] : []),
    "",
    "That matters to every owner:",
    "- Repairs wait, and waiting usually makes them cost more. We all pay that bill.",
    "- A community that keeps putting off repairs is harder to sell a home in.",
    "- Two or three people doing all the work wear out. If they quit, we may have to pay someone from outside to run things.",
    "",
    "One or two more people would make a real difference. Can you serve until the next election?",
    "Reply YES and I will bring your name to the board.",
    "",
    "Thank you,",
  ].join("\n");
}

const BOARD = [
  "Dear board,",
  "",
  "Neighbors are willing to fill the empty board seats.",
  "Please put their appointment on the next meeting agenda, or tell us what our bylaws require instead.",
  "",
  "Names:",
  "",
  "Thank you,",
].join("\n");

const send = (step: string, ref: string, detail?: string) => {
  const data = JSON.stringify({ flow: "board_seats", step, ref, detail });
  if (!navigator.sendBeacon?.("/api/fretgone/event", new Blob([data], { type: "application/json" }))) {
    fetch("/api/fretgone/event", { method: "POST", headers: { "content-type": "application/json" }, body: data, keepalive: true }).catch(() => {});
  }
};

export function BoardSeatsPreview() {
  const [state, setState] = useState("");
  const [values, setValues] = useState<Record<string, string>>({});
  // 聊天 / 搜索框已经问清或听到的内容，自动填进来（见 use-prefill.ts）。
  usePrefill("board-seats", (v) => {
    setValues((x) => ({ ...x, ...v }));
    if (v.state) setState(v.state);
  });
  const [neighbors, setNeighbors] = useState(() => neighborsLetter({}));
  useEffect(() => setNeighbors(neighborsLetter(values)), [values]);
  const [board, setBoard] = useState(BOARD);
  const [reference] = useState(() => Math.random().toString(36).slice(2, 10));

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
          <p className={styles.recordsNote}>{FILL[state] ?? OTHER}</p>
          <div className={styles.idrDraftWrap}>
            <h3>1. Tell every owner what is at stake</h3>
            <FillIn fields={FIELDS} values={values} onChange={(k, v) => setValues((x) => ({ ...x, [k]: v }))} />
            <textarea className={styles.idrDraft} aria-label="Editable note to your neighbors" rows={16} value={neighbors} onChange={(event) => setNeighbors(event.target.value)} />
            <DraftLinks className={styles.idrOpenMail} subject={SUBJECT} body={neighbors} onOpen={() => send("draft_click", reference, state)} />
          </div>
          <div className={styles.idrDraftWrap}>
            <h3>2. Ask the board to appoint them</h3>
            <textarea className={styles.idrDraft} aria-label="Editable email to the board" rows={8} value={board} onChange={(event) => setBoard(event.target.value)} />
            <DraftLinks className={styles.idrOpenMail} subject="Please fill the empty board seats" body={board} onOpen={() => send("draft_click", reference, state)} />
          </div>
          <p className={styles.freeUseNote}>General information, not legal advice.</p>
        </>
      )}
    </div>
  );
}
