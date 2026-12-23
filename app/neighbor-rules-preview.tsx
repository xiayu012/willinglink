"use client";

import { useEffect, useState } from "react";
import { usePrefill } from "./use-prefill";
import { DraftLinks } from "./webmail-links";
import { JointLetter } from "./joint-letter";
import { FillIn, type Field } from "./fill-in";
import { MEETING_STATES } from "@/workers/gmail/special-meeting-states.mjs";
import { PROBLEMS, boardSubject, californiaAdrNote, neighborReport, neighborRulesBoardLetter, neighborRulesJointItems, neighborRulesLetter, problemKind } from "@/workers/gmail/neighbor-rules.mjs";
import { enforceLaw } from "@/workers/gmail/owner-enforces.mjs";
import styles from "./home.module.css";

// 首页浮层：邻居不守规矩（2026-12-16，覆盖地图第一大缺口：噪音、烟味、施工时间、租客、垃圾）。
// 没有后台流程：先写一封平和的信给邻居，不改再写给董事会，请它执行规则；加州和佛州公寓多一句读过原文的条文。
const send = (step: string, ref: string, detail?: string) => {
  const data = JSON.stringify({ flow: "neighbor_rules", step, ref, detail });
  if (!navigator.sendBeacon?.("/api/fretgone/event", new Blob([data], { type: "application/json" }))) {
    fetch("/api/fretgone/event", { method: "POST", headers: { "content-type": "application/json" }, body: data, keepalive: true }).catch(() => {});
  }
};

const FIELDS: Field[] = [
  { key: "neighbor", label: "Your neighbor's name, if you know it" },
  { key: "unit", label: "Their unit (e.g. Unit 4B)" },
  { key: "what", label: "What you notice (e.g. stomping and loud music)" },
  { key: "when", label: "When it happens (e.g. most nights after 10 p.m.)" },
  { key: "rule", label: "The rule that applies, if you know it (e.g. quiet hours are 10 p.m. to 8 a.m., rules section 4)" },
  { key: "hoaName", label: "HOA name" },
  { key: "name", label: "Your name" },
  { key: "home", label: "Your address or unit" },
];

export function NeighborRulesPreview() {
  const [state, setState] = useState("");
  const [problem, setProblem] = useState("noise");
  const [condo, setCondo] = useState(false);
  const [keepPrivate, setKeepPrivate] = useState(false);
  const [onBoard, setOnBoard] = useState(false);
  const [neighborEmail, setNeighborEmail] = useState("");
  const [boardEmail, setBoardEmail] = useState("");
  const [values, setValues] = useState<Record<string, string>>({});
  // 聊天 / 搜索框已经问清或听到的内容，自动填进来（见 use-prefill.ts）。
  usePrefill("neighbor-rules", (v, all) => {
    setValues((x) => ({ ...x, ...v }));
    if (v.state) setState(v.state);
    if (typeof all.problem === "string" && all.problem) setProblem(all.problem as never);
    if (typeof all.condo === "boolean") setCondo(all.condo);
    if (typeof all.keepPrivate === "boolean") setKeepPrivate(all.keepPrivate);
    if (typeof all.onBoard === "boolean") setOnBoard(all.onBoard);
  });
  const [draft, setDraft] = useState("");
  const [boardDraft, setBoardDraft] = useState("");
  const [reference] = useState(() => Math.random().toString(36).slice(2, 10));
  useEffect(() => {
    if (!state) return;
    setDraft(neighborRulesLetter({ ...values, problem }));
    setBoardDraft(neighborRulesBoardLetter({ ...values, problem, state, condo, keepPrivate, onBoard }));
  }, [state, values, problem, condo, keepPrivate, onBoard]);
  // 报给有权上门的机关的那份，随页面上填的内容走；停车、烟味等没有对口机关的问题不显示。
  const blocked = problemKind(problem, values.what) === "car_blocked_now";
  // 吓到人的住户：没有给对方的字条，直接写给董事会。
  const scared = problemKind(problem, values.what) === "resident_frightens_people";
  const report = state ? neighborReport({ ...values, problem }) : "";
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
              <h3>{scared ? "Happening now? Call 911" : blocked ? "Leave a note on the vehicle" : "Write to your neighbor"}</h3>
              <p>{scared ? "Do not open the door or argue. Ask for an officer trained for a mental health crisis if that fits, and write down the report number." : blocked ? "Print it or copy it by hand, and add your phone number." : "A calm note that says what you notice, when, and asks for a change by a date."}</p>
            </li>
            <li>
              <h3>{scared ? "Write to the board and the manager today" : blocked ? "At the same time, write to the board and the manager" : "It continues? Write to the board"}</h3>
              <p>{scared ? "They cannot remove anyone, but only they can warn every home, keep the camera recordings, reach the owner or the family, and give the police one record from everyone. The letter asks them to keep your name out of it. Neighbors can sign the same requests." : blocked ? "They can look up the owner by the resident sticker or plate and call today. Call the manager too if you have the number. A locksmith or roadside service may also be able to open another door for you." : "Ask the board to send the owner a written notice and to tell you in writing what it will do."}</p>
            </li>
          </ol>
          <div className={styles.recordsNote}>
            <label>
              <span>What is the problem?</span>
              <select value={problem} onChange={(event) => setProblem(event.target.value)}>
                {Object.entries(PROBLEMS).map(([key, p]) => (
                  <option key={key} value={key}>
                    {(p as { label: string }).label}
                  </option>
                ))}
              </select>
            </label>
            {enforceLaw(state, true)?.cite !== enforceLaw(state)?.cite && (
              <label style={{ display: "flex", gap: 10, alignItems: "center", minHeight: 44 }}>
                <input type="checkbox" checked={condo} onChange={(event) => setCondo(event.target.checked)} style={{ width: 20, height: 20 }} />
                <span>My building is a condominium (not a townhome HOA).</span>
              </label>
            )}
            {!scared && <input type="email" placeholder="Your neighbor's email, if you have it" value={neighborEmail} onChange={(event) => setNeighborEmail(event.target.value)} />}
            <input type="email" multiple placeholder="Board and manager emails" value={boardEmail} onChange={(event) => setBoardEmail(event.target.value)} />
            {!scared && <p>No email for your neighbor? Print the letter and leave it at their door, or ask the manager to pass it on.</p>}
          </div>
          <FillIn fields={FIELDS} values={values} onChange={(k, v) => setValues((x) => ({ ...x, [k]: v }))} />
          {!scared && <div className={styles.idrDraftWrap}>
            <textarea className={styles.idrDraft} aria-label="Editable letter to your neighbor" rows={13} value={draft} onChange={(event) => setDraft(event.target.value)} />
            <DraftLinks className={styles.idrOpenMail} to={neighborEmail} subject={blocked ? "Your vehicle is blocking mine" : problemKind(problem, values.what) === "using_my_driveway" ? "Our driveway" : "A note about the community rules"} body={draft} onOpen={() => send("draft_click", reference, state)} />
          </div>}
          <div className={styles.recordsNote}>
            <h3>{blocked || scared ? "The letter to the board and the manager" : "It continues after 7 days?"}</h3>
            {!blocked && (<>
            {!scared && <label>
              <span>When you first wrote to your neighbor (e.g. December 16)</span>
              <input type="text" value={values.firstWritten ?? ""} onChange={(event) => setValues((x) => ({ ...x, firstWritten: event.target.value }))} />
            </label>}
            <label>
              <span>If you already told the board or manager, when (e.g. January 5)</span>
              <input type="text" value={values.reported ?? ""} onChange={(event) => setValues((x) => ({ ...x, reported: event.target.value }))} />
            </label>
            {!scared && <label style={{ display: "flex", gap: 10, alignItems: "center" }}>
              <input type="checkbox" checked={keepPrivate} onChange={(event) => setKeepPrivate(event.target.checked)} style={{ width: 20, height: 20 }} />
              <span>Ask the board not to give my name to the neighbor.</span>
            </label>}
            <label style={{ display: "flex", gap: 10, alignItems: "center" }}>
              <input type="checkbox" checked={onBoard} onChange={(event) => setOnBoard(event.target.checked)} style={{ width: 20, height: 20 }} />
              <span>This neighbor is on the board. Ask the other directors or the manager to handle it.</span>
            </label>
            </>)}
          </div>
          <div className={styles.idrDraftWrap}>
            <textarea className={styles.idrDraft} aria-label="Editable letter to your board" rows={14} value={boardDraft} onChange={(event) => setBoardDraft(event.target.value)} />
            <DraftLinks watch className={styles.idrOpenMail} to={boardEmail} subject={boardSubject(problem, values.what)} body={boardDraft} onOpen={() => send("draft_click", reference, `${state} board`)} />
          </div>
          <JointLetter items={neighborRulesJointItems({ problem, what: values.what })} answers={{ ...values, state }} onOpen={() => send("draft_click", reference, `${state} joint`)} />
          {report && (
            <>
              <div className={styles.recordsNote}>
                <h3>{scared ? "For the police, after a call" : "Nobody answers? Report it yourself"}</h3>
                <p>{scared ? "So that separate calls are looked at together, and you learn who can ask for an emergency evaluation." : "This goes to an office that can come out without your neighbor or the board agreeing. Keep a log with dates, and attach recordings or photos."}</p>
              </div>
              <div className={styles.idrDraftWrap}>
                <textarea className={styles.idrDraft} aria-label="Report to a local office" rows={11} readOnly value={report} />
                <DraftLinks className={styles.idrOpenMail} to="" subject="Report of a problem at a neighboring home" body={report} onOpen={() => send("draft_click", reference, `${state} report`)} />
              </div>
            </>
          )}
          {state === "California" && (
            <div className={styles.recordsNote}>
              <p>{californiaAdrNote}</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
