"use client";

import { useEffect, useState } from "react";
import { CourtDateFollow, INFLOW } from "./court-forms";
import styles from "./home.module.css";

// “去法院那一趟”（2026-12-22 jimmy：先做好去窗口那一趟，全国通用；当场查；IP 只用来猜，不用来定）。
// 他给县名或城市名，服务器当场查法院官网，出一张能打印的清单；查不实的列成要打电话问的问题。
type Sheet = { title: string; route: string; head: string; rows: { label: string; text: string }[]; ask: string[]; sources: string[]; checked: string; error?: string };

const PRINT_CSS = "body{font:12pt/1.5 Georgia,serif;margin:0.75in}h1{font-size:16pt}h2{font-size:13pt;margin-top:18pt}dt{font-weight:bold}dd{margin:0 0 8pt}li{margin:6pt 0}pre{white-space:pre-wrap;font:inherit;page-break-before:always}.line{border-bottom:1px solid #999;height:20pt}";

/** 清单和陈述一起打印。全部用 textContent 写入，网页上查来的字不当代码。 */
function print(s: Sheet, statement: string) {
  const w = window.open("", "_blank");
  if (!w) return;
  const d = w.document;
  d.title = s.title;
  const add = (tag: string, text: string, to: Element = d.body) => {
    const el = d.createElement(tag);
    el.textContent = text;
    to.appendChild(el);
    return el;
  };
  add("style", PRINT_CSS, d.head);
  add("h1", s.title);
  add("p", s.head);
  const dl = add("dl", "");
  for (const r of s.rows) {
    add("dt", r.label, dl);
    add("dd", r.text, dl);
  }
  if (s.ask.length) {
    add("h2", "Ask the clerk before you go");
    for (const q of s.ask) {
      add("p", q);
      add("div", "").className = "line";
    }
  }
  if (s.sources.length) {
    add("h2", `From these pages, read on ${s.checked}`);
    const ul = add("ul", "");
    for (const u of s.sources) add("li", u, ul);
  }
  if (statement) add("pre", statement);
  w.print();
}

export function CourtTrip({ state, place: known = "", statement = "", zh = false, kind }: { kind?: "urgent-stop"; state: string; place?: string; statement?: string; zh?: boolean }) {
  const [place, setPlace] = useState(known);
  const [guess, setGuess] = useState("");
  const [sheet, setSheet] = useState<(Sheet & { for: string }) | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (known) setPlace(known);
  }, [known]);
  useEffect(() => {
    fetch("/api/open/court-trip").then((r) => r.json()).then((x: { city?: string }) => setGuess(x.city ?? "")).catch(() => {});
  }, []);
  const find = async (where: string) => {
    if (!where.trim() || busy) return;
    setPlace(where);
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/open/court-trip", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ state, place: where, kind }) });
      const x = (await res.json()) as Sheet;
      if (!res.ok || x.error) throw new Error(x.error || "");
      setSheet({ ...x, for: `${state}|${where}` });
    } catch (e) {
      setError((e instanceof Error && e.message) || "We could not look up that court just now. Please try again.");
    } finally {
      setBusy(false);
    }
  };
  const shown = sheet?.for === `${state}|${place}` ? sheet : null; // 改了州或县，旧清单就收起来
  return (
    <div className={styles.recordsNote}>
      <p><strong>{zh ? "你那边的法院怎么递交" : "How to file at your court"}</strong></p>
      <p>{zh ? "写上事情发生的县，或者你住的县（写城市名也行）。我们的 AI 助手当场去查法院官网，约一分钟。只查地名，不会把你的事发出去。" : "Give the county where it happened or where you live (a city name works too). Our AI assistant reads the court's own pages while you wait, about a minute. Only the place name is looked up, nothing about you."}</p>
      <form onSubmit={(e) => { e.preventDefault(); void find(place); }}>
        <input type="text" maxLength={40} aria-label={zh ? "县名或城市名" : "County or city"} placeholder={zh ? "县名或城市名" : "County or city"} value={place} onChange={(e) => setPlace(e.target.value)} />
        {guess && !place && (
          <button type="button" onClick={() => void find(guess)} style={{ minHeight: 44 }}>{zh ? `是 ${guess} 吗？点这里查` : `Is it ${guess}? Use that`}</button>
        )}
        <button type="submit" className={styles.idrOpenMail} style={INFLOW} disabled={busy || !place.trim()}>{busy ? (zh ? "正在读法院官网" : "Reading the court's pages") : zh ? "查我的法院" : "Find my court"}</button>
      </form>
      {error && <p role="alert">{error}</p>}
      {shown && (
        <div aria-live="polite">
          <h3>{shown.title}</h3>
          <p>{shown.head}</p>
          <dl style={{ margin: 0 }}>
            {shown.rows.map((r) => (
              <div key={r.label} style={{ margin: "0 0 8px" }}>
                <dt style={{ fontWeight: 600 }}>{r.label}</dt>
                <dd style={{ margin: 0, overflowWrap: "anywhere" }}>{r.text}</dd>
              </div>
            ))}
          </dl>
          {shown.ask.length > 0 && (
            <>
              <p><strong>{zh ? "这些没查实，去之前打电话问书记员：" : "We could not confirm these. Ask the clerk before you go:"}</strong></p>
              <ul style={{ paddingLeft: 20 }}>{shown.ask.map((q) => <li key={q}>{q}</li>)}</ul>
            </>
          )}
          {shown.sources.length > 0 && (
            <details>
              <summary style={{ minHeight: 44, display: "flex", alignItems: "center", cursor: "pointer" }}>{zh ? `来自这些法院网页（${shown.checked} 读的）` : `From these court pages, read on ${shown.checked}`}</summary>
              <ul style={{ paddingLeft: 20 }}>{shown.sources.map((u) => <li key={u}><a href={u} target="_blank" rel="noreferrer" style={{ overflowWrap: "anywhere" }}>{u}</a></li>)}</ul>
            </details>
          )}
          <button type="button" onClick={() => print(shown, statement)} style={{ minHeight: 44 }}>{statement ? (zh ? "打印这张清单和我的陈述" : "Print this list and my statement") : zh ? "打印这张清单" : "Print this list"}</button>
        </div>
      )}
      {kind === "urgent-stop" && <CourtDateFollow zh={zh} urgent />}
    </div>
  );
}
