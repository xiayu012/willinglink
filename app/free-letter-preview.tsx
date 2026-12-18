"use client";

import { useState } from "react";
import { usePrefill } from "./use-prefill";
import { DraftLinks } from "./webmail-links";
import { MEETING_STATES } from "@/workers/gmail/special-meeting-states.mjs";
import styles from "./home.module.css";

// 首页浮层：写你自己的信（2026-12-17）。固定表单不合你的情况时，用几句话说，AI 起草，你看过改过再从自己的邮箱发。
// 埋点只记点了“写”和“打开邮箱”，不记你写的内容。
const send = (step: string, ref: string, detail?: string) => {
  const data = JSON.stringify({ flow: "free_letter", step, ref, detail });
  if (!navigator.sendBeacon?.("/api/fretgone/event", new Blob([data], { type: "application/json" }))) {
    fetch("/api/fretgone/event", { method: "POST", headers: { "content-type": "application/json" }, body: data, keepalive: true }).catch(() => {});
  }
};

const TO_LABELS: Record<string, string> = {
  board: "The board",
  manager: "The management company",
  neighbor: "A neighbor",
  owners: "All owners (a community notice)",
  vendor: "A contractor or vendor",
  insurer: "An insurance company",
  other: "Someone else",
};

export function FreeLetterPreview() {
  const [to, setTo] = useState("board");
  const [state, setState] = useState("");
  const [cited, setCited] = useState<string[]>([]);
  const [attach, setAttach] = useState<string[]>([]);
  const [others, setOthers] = useState<{ id: string; title: string; href: string }[]>([]);
  const [situation, setSituation] = useState("");
  // 搜索框里用户写的那段话，直接当作“情况”填进来。
  // 说过的收信人、州、姓名、地址、协会名和对方邮箱也一并填好，用户不用再选再打。
  usePrefill("free-letter", (v) => {
    if (v.situation) setSituation(v.situation);
    if (v.recipient && v.recipient in TO_LABELS) setTo(v.recipient);
    if (v.state) setState(v.state);
    if (v.name) setName(v.name);
    if (v.home) setHome(v.home);
    if (v.hoaName) setHoaName(v.hoaName);
    if (v.to) setEmail(v.to);
  });
  const [name, setName] = useState("");
  const [home, setHome] = useState("");
  const [hoaName, setHoaName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // 写之前问缺的关键事实（最多两句，可以不答）；问过一次就不再问。
  const [asks, setAsks] = useState<string[]>([]);
  const [answers, setAnswers] = useState<string[]>([]);
  const [asked, setAsked] = useState(false);
  const [reference] = useState(() => Math.random().toString(36).slice(2, 10));
  const write = async () => {
    setBusy(true);
    setError("");
    if (!asked) {
      setAsked(true);
      try {
        const r = await fetch("/api/open/letter-ask", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ situation }) });
        const { questions } = (await r.json()) as { questions?: string[] };
        if (questions?.length) {
          send("ask_shown", reference, String(questions.length));
          setAsks(questions);
          setAnswers(questions.map(() => ""));
          setBusy(false);
          return;
        }
      } catch {}
    }
    send("write_click", reference, to);
    // 回答了的补问，连问题一起附在情况后面，信从完整的情况写起。
    const extra = asks.map((q, i) => (answers[i]?.trim() ? `${q} ${answers[i].trim()}` : "")).filter(Boolean).join("\n");
    try {
      const res = await fetch("/api/open/letter", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ situation: extra ? `${situation}\n\n${extra}`.slice(0, 3000) : situation, to, state, name, home, hoaName }) });
      const data = await res.json();
      if (!res.ok) setError(data.error || "We could not write that right now.");
      else {
        setSubject(data.subject);
        setDraft(data.body);
        setCited(Array.isArray(data.cited) ? data.cited : []);
        setAttach(Array.isArray(data.attach) ? data.attach : []);
        // 信写好之后：还有哪些功能跟这件事有关（和首页搜索框同一个来源），让用户顺手接着办。
        fetch("/api/open/suggest", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: situation }) })
          .then((r) => r.json() as Promise<{ items?: { id: string; title: string; href: string }[] }>)
          .then(({ items }) => setOthers((items ?? []).filter((i) => i.id !== "free-letter" && i.href.startsWith("/#")).slice(0, 3)))
          .catch(() => {});
      }
    } catch {
      setError("We could not write that right now. Try again in a few minutes.");
    }
    setBusy(false);
  };
  return (
    <div className={styles.idrFields}>
      <ol className={styles.processList}>
        <li>
          <h3>Tell us what happened and what you want</h3>
          <p>A few sentences: who did what, when, and what you want them to do. Our AI assistant drafts the letter from only what you write and never adds facts. For towing, solar panels, dues increases and records requests, we add the law text we checked for your state.</p>
        </li>
        <li>
          <h3>Read it, change it, send it yourself</h3>
          <p>The letter asks for specific things and a written reply in 14 days. You send it from your own email. We do not keep what you write.</p>
        </li>
      </ol>
      <div className={styles.recordsNote}>
        <label>
          <span>Who is the letter to?</span>
          <select value={to} onChange={(event) => setTo(event.target.value)}>
            {Object.entries(TO_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr-only">Your state</span>
          <select value={state} onChange={(event) => setState(event.target.value)}>
            <option value="">Your state (so we can add the law we have checked)</option>
            {MEETING_STATES.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <textarea className={styles.idrDraft} aria-label="Describe your situation" rows={7} maxLength={3000} placeholder="What happened, since when, what you already tried, and what you want them to do." value={situation} onChange={(event) => setSituation(event.target.value)} />
        <input type="text" placeholder="Your name (optional)" value={name} onChange={(event) => setName(event.target.value)} />
        <input type="text" placeholder="Your address or unit (optional)" value={home} onChange={(event) => setHome(event.target.value)} />
        <input type="text" placeholder="HOA name (optional)" value={hoaName} onChange={(event) => setHoaName(event.target.value)} />
        {asks.length > 0 && (
          <fieldset className={styles.fillIn}>
            <legend>Two quick questions so the letter is specific (skip any)</legend>
            {asks.map((q, i) => (
              <label key={q}>
                <span>{q}</span>
                <input type="text" value={answers[i] ?? ""} onChange={(event) => setAnswers((a) => a.map((x, j) => (j === i ? event.target.value : x)))} />
              </label>
            ))}
          </fieldset>
        )}
        <button type="button" className={`${styles.serviceButton} ${styles.recordsStart}`} disabled={busy || situation.trim().length < 30} onClick={write}>
          {busy ? "Working…" : "Write my letter"}
        </button>
        {error && <p role="alert">{error}</p>}
      </div>
      {draft && (
        <div className={styles.idrDraftWrap}>
          <input type="email" multiple placeholder="Recipient email" value={email} onChange={(event) => setEmail(event.target.value)} />
          <textarea className={styles.idrDraft} aria-label="Editable letter" rows={16} value={draft} onChange={(event) => setDraft(event.target.value)} />
          <DraftLinks watch className={styles.idrOpenMail} to={email} subject={subject} body={draft} onOpen={() => send("draft_click", reference, to)} />
          {cited.length > 0 && <p className={styles.freeUseNote}>We added the law we checked for your state: {cited.map((c) => c.replace("_", " ")).join(", ")}.</p>}
          <div className={styles.freeNext}>
            <h3>Before you send</h3>
            {attach.length > 0 && (
              <>
                <p>If you have them, attach:</p>
                <ul>
                  {attach.map((a) => (
                    <li key={a}>{a}</li>
                  ))}
                </ul>
              </>
            )}
            <p>Send it by email so the date is on record, and keep a copy.</p>
            <h3>If nobody answers by the date in the letter</h3>
            <ul>
              <li>Reply to your own email with one polite line: you are following up on the request below and would like a written answer.</li>
              <li>Ask for it to be put on the agenda of the next board meeting, and whether you can attend.</li>
              {others.length > 0 && <li>Or take the next step with one of these tools:</li>}
            </ul>
            {others.length > 0 && (
              <div className={styles.freeNextTools}>
                {others.map((o) => (
                  <a key={o.id} href={o.href}>
                    {o.title}
                  </a>
                ))}
              </div>
            )}
          </div>
          <p className={styles.freeUseNote}>A first draft written by AI from what you told us. Check every fact before you send it. General information, not legal advice.</p>
        </div>
      )}
    </div>
  );
}
