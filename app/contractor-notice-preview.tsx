"use client";

import { useEffect, useMemo, useState } from "react";
import { usePrefill } from "./use-prefill";
import { DraftLinks } from "./webmail-links";
import { FillIn, type Field } from "./fill-in";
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

type Values = Record<string, string>;
// 不填也能发：没填的整句省掉，不留 [方括号]。
function body(s: Situation, v: Values) {
  const ask: Record<Situation, string[]> = {
    noise: [
      v.when ? `Your crew started work ${v.when} near my home.` : "Your crew has been starting work very early near my home.",
      "Please don't start before 7 a.m. from now on, and post the schedule for residents ahead of time.",
    ],
    lot: [
      "Please don't do any work on my lot, including trees, plants or fencing, unless I get written notice from the association first.",
      "If a work order includes my lot, please send me a copy before you start.",
    ],
    access: [
      v.when ? `Your work is blocking ${v.when}.` : "Your work is blocking access to my home.",
      "Please keep access open, or tell me today when it will be cleared.",
    ],
  };
  const own = v.home || v.community ? `I own the home${v.home ? ` at ${v.home}` : ""}${v.community ? ` in ${v.community}` : ""}.` : "";
  const sign = [v.name, v.phone].filter(Boolean);
  return ["Hello,", "", ...(own ? [own, ""] : []), ...ask[s], "", "I'm copying the association so they have a record.", "", "Thank you,", ...sign].join("\n").replace(/\n+$/, "");
}

const WHEN_LABEL: Record<Situation, string> = {
  noise: "When it happened (e.g. at 6 a.m. on December 9)",
  lot: "",
  access: "What it blocks (e.g. my driveway at 12 Oak Lane)",
};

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
  const [values, setValues] = useState<Values>({});
  // 搜索框导购问清的内容自动填进来（见 use-prefill.ts）。
  usePrefill("contractor-notice", (v, all) => {
    setValues((x) => ({ ...x, ...v }));
    if (typeof all.situation === "string" && all.situation in SITUATIONS) setSituation(all.situation as Situation);
    if (v.to) setTo(v.to);
  });
  const subject = useMemo(() => (situation ? SUBJECTS[situation] : ""), [situation]);
  useEffect(() => { if (situation) setDraft(body(situation, values)); }, [situation, values]);
  const fields: Field[] = [
    ...(situation && WHEN_LABEL[situation] ? [{ key: "when", label: WHEN_LABEL[situation] }] : []),
    { key: "home", label: "Your address" },
    { key: "community", label: "Community name" },
    { key: "name", label: "Your name" },
    { key: "phone", label: "Your phone", type: "tel" },
  ];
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
              <h3>Email the crew</h3>
              <p>Their email is usually on the truck or the work notice.</p>
            </li>
            <li>
              <h3>Copy your board</h3>
              <p>So it&apos;s on record if it happens again.</p>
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
          <FillIn fields={fields} values={values} onChange={(k, v) => setValues((x) => ({ ...x, [k]: v }))} />
          <div className={styles.idrDraftWrap}>
            <textarea className={styles.idrDraft} aria-label="Editable email to the contractor" rows={10} value={draft} onChange={(event) => setDraft(event.target.value)} />
            <DraftLinks className={styles.idrOpenMail} to={to} cc={cc} subject={subject} body={draft} onOpen={() => send("draft_click", situation)} />
          </div>
        </>
      )}
    </div>
  );
}
