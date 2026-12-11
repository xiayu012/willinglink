"use client";

import { useMemo, useState } from "react";
import { DraftLinks } from "./webmail-links";
import styles from "./home.module.css";

// 首页浮层：直接告诉承包商（2026-12-10 重读 Reddit 案例：TN 早上 6 点开工、砍树案后院那棵也可能被砍）。
// 和紧急维修同一个道理：最快办成事的是干活的那一方，所以信直接给承包商，抄送物业 / 董事会留个记录。
// 只给草稿，业主从自己的邮箱发（承包商看到的是一位真实的业主）；没有后台流程，最小必要。
type Situation = "noise" | "lot" | "access";

const SITUATIONS: Record<Situation, string> = {
  noise: "Work starts too early or runs too late",
  lot: "Work on my lot without notice (trees, plants, fence)",
  access: "Work is blocking my driveway, parking or mailbox",
};

const SUBJECTS: Record<Situation, string> = {
  noise: "Start time for your work at our community",
  lot: "Please don't work on my lot without notice",
  access: "Your work is blocking access to my home",
};

function body(s: Situation) {
  const ask: Record<Situation, string[]> = {
    noise: [
      "Your crew started work at [time] on [date] near my home.",
      "Please don't start before 7 a.m. from now on, and post the schedule for residents ahead of time.",
    ],
    lot: [
      "Please don't do any work on my lot, including trees, plants or fencing, unless I get written notice from the association first.",
      "If a work order includes my lot, please send me a copy before you start.",
    ],
    access: [
      "Your work at [where] is blocking my [driveway / parking / mailbox].",
      "Please keep access open, or tell me today when it will be cleared.",
    ],
  };
  return ["Hello,", "", "I own the home at [your address] in [community name].", "", ...ask[s], "", "I'm copying the association so they have a record.", "", "Thank you,", "[Your name]", "[Your phone]"].join("\n");
}

const send = (step: string, detail?: string) => {
  const data = JSON.stringify({ flow: "contractor_notice", step, ref: "home", detail });
  if (!navigator.sendBeacon?.("/api/fretgone/event", new Blob([data], { type: "application/json" }))) {
    fetch("/api/fretgone/event", { method: "POST", headers: { "content-type": "application/json" }, body: data, keepalive: true }).catch(() => {});
  }
};

export function ContractorNoticePreview() {
  const [situation, setSituation] = useState<Situation | "">("");
  const [to, setTo] = useState("");
  const [cc, setCc] = useState("");
  const [draft, setDraft] = useState("");
  const subject = useMemo(() => (situation ? SUBJECTS[situation] : ""), [situation]);
  return (
    <div className={styles.idrFields}>
      <div className={styles.recordsNote}>
        <label>
          <span className="sr-only">What is happening</span>
          <select
            value={situation}
            onChange={(event) => {
              const s = event.target.value as Situation;
              setSituation(s);
              setDraft(body(s));
              send("situation_chosen", s);
            }}
          >
            <option value="" disabled>
              What is happening?
            </option>
            {(Object.keys(SITUATIONS) as Situation[]).map((k) => (
              <option key={k} value={k}>
                {SITUATIONS[k]}
              </option>
            ))}
          </select>
        </label>
      </div>
      {situation && (
        <>
          <ol className={styles.processList}>
            <li>
              <h3>Email the crew directly</h3>
              <p>The contractor can fix this today, often faster than the HOA can. Their email is usually on the truck or on the work notice.</p>
            </li>
            <li>
              <h3>Copy your board</h3>
              <p>Copying the manager or the board puts it on record, in case it happens again.</p>
            </li>
          </ol>
          <div className={styles.recordsNote}>
            <label>
              <span className="sr-only">Contractor email</span>
              <input type="email" placeholder="Contractor email" value={to} onChange={(event) => setTo(event.target.value)} />
            </label>
            <label>
              <span className="sr-only">Manager or board email</span>
              <input type="email" placeholder="Manager or board email (copy)" value={cc} onChange={(event) => setCc(event.target.value)} />
            </label>
          </div>
          <div className={styles.idrDraftWrap}>
            <textarea className={styles.idrDraft} aria-label="Editable email to the contractor" rows={10} value={draft} onChange={(event) => setDraft(event.target.value)} />
            <DraftLinks className={styles.idrOpenMail} to={to} cc={cc} subject={subject} body={draft} onOpen={() => send("draft_click", situation)} />
          </div>
        </>
      )}
    </div>
  );
}
