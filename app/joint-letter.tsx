"use client";

import { useState } from "react";
import { obligationsLetterDraft, obligationsLetterSubject } from "@/workers/gmail/financial-obligations.mjs";
import { MEETING_STATES } from "@/workers/gmail/special-meeting-states.mjs";
import type { Answers } from "@/lib/fretgone/features/types";
import styles from "./home.module.css";
import { DraftLinks } from "./webmail-links";

// 信写好以后，请邻居联署同一件事（2026-12-22）：不另做流程，直接用现成的联名信 [FG-SM]（workers/gmail/special-meeting.mjs）。
// 要求清单、小区名、姓名、住址从这封信带过去；发出后我们回一个签名链接给他转给邻居，一户一签，签名人的邮箱不外露，由我们投递。
// 联名信的主题里必须有州名，信里还没有州时在这里补选。
const textOf = (a: Answers, k: string) => (typeof a[k] === "string" ? (a[k] as string) : "");

export function JointLetter({ items, answers, zh = false, onOpen }: { items: string[]; answers: Answers; zh?: boolean; onOpen?: () => void }) {
  const [ref] = useState(() => Math.random().toString(36).slice(2, 10).padEnd(8, "0"));
  const [picked, setPicked] = useState("");
  if (!items.length) return null;
  const state = textOf(answers, "state") || picked;
  const body = obligationsLetterDraft({ community: textOf(answers, "hoaName"), items, name: textOf(answers, "name"), home: textOf(answers, "home") });
  return (
    <details className={styles.moreFields}>
      <summary>{zh ? "请邻居一起签" : "Let neighbors sign this too"}</summary>
      <p>
        {zh
          ? "把下面这封发给我们，我们回您一个签名链接，转给邻居就行。一户签一次，邻居的邮箱不公开。签够了，由我们把联名信送给董事会。"
          : "Send us the email below and we reply with a signing link to forward to your neighbors. One signature per home, and their email addresses stay private. When you are ready, we deliver the joint letter to the board."}
      </p>
      {!textOf(answers, "state") && (
        <label>
          <span className="sr-only">{zh ? "房子在哪个州" : "Select your state"}</span>
          <select value={picked} onChange={(e) => setPicked(e.target.value)}>
            <option value="" disabled>{zh ? "房子在哪个州" : "Select your state"}</option>
            {MEETING_STATES.map((x: string) => (
              <option key={x} value={x}>{x}</option>
            ))}
          </select>
        </label>
      )}
      <ul style={{ margin: 0, paddingLeft: 20, listStyle: "disc", display: "grid", gap: 8 }}>
        {items.map((x) => (
          <li key={x}>{x}.</li>
        ))}
      </ul>
      <DraftLinks zh={zh} className={styles.idrOpenMail} to="contact@fretgone.com" subject={state ? obligationsLetterSubject(state, ref) : ""} body={body} disabled={!state} onOpen={onOpen} />
    </details>
  );
}
