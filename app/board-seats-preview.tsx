"use client";

import { useState } from "react";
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

const NEIGHBORS = [
  "Hi neighbors,",
  "",
  "Our board has empty seats, so very few people decide everything and repairs wait.",
  "",
  "Could you take a seat until the next election? It is one meeting a month and a few emails.",
  "",
  "Reply YES and I will bring your name to the board.",
  "",
  "Thank you,",
].join("\n");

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
  const [neighbors, setNeighbors] = useState(NEIGHBORS);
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
            <h3>1. Ask your neighbors</h3>
            <textarea className={styles.idrDraft} aria-label="Editable note to your neighbors" rows={10} value={neighbors} onChange={(event) => setNeighbors(event.target.value)} />
            <DraftLinks className={styles.idrOpenMail} subject="Can you take a board seat?" body={neighbors} onOpen={() => send("draft_click", reference, state)} />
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
