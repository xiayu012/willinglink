"use client";

import { useEffect, useState } from "react";
import { DraftLinks } from "./webmail-links";
import { FillIn, type Field } from "./fill-in";
import { MEETING_STATES } from "@/workers/gmail/special-meeting-states.mjs";
import { insuranceRequestLetter, INSURANCE_NEEDS } from "@/workers/gmail/insurance-request.mjs";
import type { Explained } from "@/lib/fretgone/open/insurance-explain";
import styles from "./home.module.css";

// 首页浮层：协会保险（2026-12-17，覆盖地图缺口约 560 帖）。没有后台流程；加州多引读过原文的 Civil Code §5300(b)(9)。
const send = (step: string, ref: string, detail?: string) => {
  const data = JSON.stringify({ flow: "insurance_request", step, ref, detail });
  if (!navigator.sendBeacon?.("/api/fretgone/event", new Blob([data], { type: "application/json" }))) {
    fetch("/api/fretgone/event", { method: "POST", headers: { "content-type": "application/json" }, body: data, keepalive: true }).catch(() => {});
  }
};

const FIELDS: Field[] = [
  { key: "claimNote", label: "If there is a claim, what it was (e.g. the October water loss)" },
  { key: "hoaName", label: "HOA name" },
  { key: "name", label: "Your name" },
  { key: "home", label: "Your address or unit" },
];

const readFile = (file: File) =>
  new Promise<{ mime: string; base64: string }>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve({ mime: file.type, base64: String(reader.result).split(",")[1] || "" });
    reader.onerror = () => reject(new Error("read"));
    reader.readAsDataURL(file);
  });

const Group = ({ title, items }: { title: string; items: string[] }) =>
  items.length ? (
    <>
      <h3>{title}</h3>
      <ul>
        {items.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>
    </>
  ) : null;

// 上传或粘贴保险文件，AI 用大白话讲；文件不存。多数业主是有保险但看不懂，不是拿不到。
function Explainer({ state, home, setHome, onQuestions, reference }: { state: string; home: string; setHome: (v: string) => void; onQuestions: (q: string[]) => void; reference: string }) {
  const [text, setText] = useState("");
  const [fileName, setFileName] = useState("");
  const [file, setFile] = useState<{ mime: string; base64: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Explained | null>(null);
  const run = async () => {
    setBusy(true);
    setError("");
    send("explain_click", reference, state || "-");
    try {
      const res = await fetch("/api/open/insurance", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text, file, state, home }) });
      const data = await res.json();
      if (!res.ok) setError(data.error || "We could not read that right now.");
      else {
        setResult(data);
        onQuestions(data.questionsForBoard || []);
      }
    } catch {
      setError("We could not read that right now. Try again in a few minutes.");
    }
    setBusy(false);
  };
  return (
    <div className={styles.recordsNote}>
      <h3>Do not understand your HOA insurance? Add the document and we will explain it.</h3>
      <p>Paste the text of the master policy declarations page, or the yearly insurance summary your association sends, or add a photo or PDF. It is sent to an AI model to be read and we do not keep it, so cover your name and address first. This is general information, not insurance advice.</p>
      <label>
        <span className="sr-only">Type of home</span>
        <select value={home} onChange={(event) => setHome(event.target.value)}>
          <option value="">What kind of home do you have?</option>
          <option value="condo">Condo</option>
          <option value="townhome">Townhome</option>
          <option value="house">House in an HOA</option>
        </select>
      </label>
      <textarea className={styles.idrDraft} aria-label="Paste the insurance document text" rows={6} placeholder="Paste the policy or summary text here" value={text} onChange={(event) => setText(event.target.value)} />
      <label>
        <span>{fileName || "Or add a photo or PDF (under 3 MB)"}</span>
        <input
          type="file"
          accept="application/pdf,image/jpeg,image/png,image/webp"
          onChange={async (event) => {
            const f = event.target.files?.[0];
            if (!f) return;
            if (f.size > 3_000_000) {
              setError("That file is too large. Use a file under 3 MB.");
              return;
            }
            setError("");
            setFileName(f.name);
            setFile(await readFile(f));
          }}
        />
      </label>
      <button type="button" className={`${styles.serviceButton} ${styles.recordsStart}`} disabled={busy || (!text.trim() && !file)} onClick={run}>
        {busy ? "Reading…" : "Explain it in plain English"}
      </button>
      {error && <p role="alert">{error}</p>}
      {result && (
        <div aria-live="polite">
          {result.kind === "unreadable" ? <p>We could not find insurance information in that. Try a clearer photo or paste the text.</p> : <p>{result.summary}</p>}
          <Group title="What it covers" items={result.covers} />
          <Group title="What it does not cover, or does not show" items={result.notCovered} />
          <Group title="Limits" items={result.limits.map((x) => `${x.label}: ${x.value}`)} />
          <Group title="Deductibles" items={result.deductibles.map((x) => `${x.label}: ${x.value}`)} />
          {result.whoPaysFirst && (
            <>
              <h3>Who pays first</h3>
              <p>{result.whoPaysFirst}</p>
            </>
          )}
          <Group title="What you may need to insure yourself" items={result.youMayNeed} />
          <Group title="Questions to ask your board" items={result.questionsForBoard} />
          {result.questionsForBoard.length > 0 && <p>We added these questions to the letter below.</p>}
        </div>
      )}
    </div>
  );
}

export function InsuranceRequestPreview() {
  const [home, setHome] = useState("");
  const [extraAsks, setExtraAsks] = useState<string[]>([]);
  const [state, setState] = useState("");
  const [needs, setNeeds] = useState<string[]>([]);
  const [to, setTo] = useState("");
  const [values, setValues] = useState<Record<string, string>>({});
  const [draft, setDraft] = useState("");
  const [reference] = useState(() => Math.random().toString(36).slice(2, 10));
  useEffect(() => {
    if (state) setDraft(insuranceRequestLetter({ ...values, needs, state, extraAsks }));
  }, [state, needs, values, extraAsks]);
  const toggle = (key: string) => setNeeds((p) => (p.includes(key) ? p.filter((k) => k !== key) : [...p, key]));
  return (
    <div className={styles.idrFields}>
      <Explainer state={state} home={home} setHome={setHome} onQuestions={setExtraAsks} reference={reference} />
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
              <h3>See what the association insures</h3>
              <p>The master policy decides what you must insure yourself. The letter asks for the declarations page, the limits and the deductible, and what is covered inside your unit.</p>
            </li>
            <li>
              <h3>{state === "California" ? "California gives you the right to see the policies" : "Ask for the proof you need"}</h3>
              <p>{state === "California" ? "The association must summarize its insurance each year and let members review and copy the policies. We cite it." : "If a lender or buyer needs it, we ask for a certificate of insurance. If your fees jumped, we ask what changed."}</p>
            </li>
          </ol>
          <div className={styles.recordsNote}>
            {Object.entries(INSURANCE_NEEDS as Record<string, string>).map(([key, label]) => (
              <label key={key} style={{ display: "flex", gap: 10, alignItems: "center", minHeight: 44 }}>
                <input type="checkbox" checked={needs.includes(key)} onChange={() => toggle(key)} style={{ width: 20, height: 20 }} />
                <span>{label}</span>
              </label>
            ))}
            <input type="email" multiple placeholder="Board and manager emails" value={to} onChange={(event) => setTo(event.target.value)} />
          </div>
          <FillIn fields={FIELDS} values={values} onChange={(k, v) => setValues((x) => ({ ...x, [k]: v }))} />
          <div className={styles.idrDraftWrap}>
            <textarea className={styles.idrDraft} aria-label="Editable request about association insurance" rows={16} value={draft} onChange={(event) => setDraft(event.target.value)} />
            <DraftLinks className={styles.idrOpenMail} to={to} subject="Request: the association's insurance policies" body={draft} onOpen={() => send("draft_click", reference, state)} />
          </div>
        </>
      )}
    </div>
  );
}
