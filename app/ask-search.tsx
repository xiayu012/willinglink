"use client";

import { ArrowRight, Search } from "lucide-react";
import { useState } from "react";
import styles from "./home.module.css";

// 首页搜索框（2026-12-18 jimmy）：和右下角的聊天互相独立。它不聊天，只把最对路的几个功能简短摆出来，用户看要不要选。
// 选了就打开那个功能（页面自己滚过去）；不选也行，自己往下看别的功能照旧。
type Item = { id: string; title: string; what: string; href: string };
type Result = { items: Item[]; hotline?: string };

const EXAMPLES = [
  "Water is coming through my ceiling",
  "My neighbor is too loud",
  "I am selling and need HOA documents",
  "The board will not answer me",
  "I got a fine I do not agree with",
  "I want to put in an air conditioner",
];

const beacon = (step: string, detail?: string) => {
  const data = JSON.stringify({ flow: "ask_search", step, ref: "home", detail });
  if (!navigator.sendBeacon?.("/api/fretgone/event", new Blob([data], { type: "application/json" }))) {
    fetch("/api/fretgone/event", { method: "POST", headers: { "content-type": "application/json" }, body: data, keepalive: true }).catch(() => {});
  }
};

// 功能说明只留第一句，别让用户读一大段。
const firstSentence = (s: string) => s.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? s;

export function AskSearch() {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [failed, setFailed] = useState(false);

  const ask = async (value: string, step: "submit" | "chip") => {
    const q = value.trim();
    if (!q || busy) return;
    beacon(step);
    setText(q);
    setBusy(true);
    setFailed(false);
    try {
      const r = await fetch("/api/open/suggest", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: q }) });
      setResult((await r.json()) as Result);
    } catch {
      setFailed(true);
      setResult(null);
    } finally {
      setBusy(false);
    }
  };

  const open = (item: Item) => {
    beacon("pick", item.id);
    // 首页上的功能：切锚点，页面自己滚过去；别的页面（/inspection 之类）直接翻过去。
    if (!item.href.startsWith("/#")) return location.assign(item.href);
    if (location.hash === item.href.slice(1)) location.hash = "";
    location.hash = item.href.slice(1);
  };

  return (
    <div className={styles.askSearch}>
      <form
        className={styles.askSearchBox}
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          ask(text, "submit");
        }}
      >
        <Search size={22} aria-hidden="true" />
        <input
          type="search"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="What is going on with your HOA? Type it here"
          aria-label="Describe your HOA problem, and we will point you to the right tool"
        />
        <button type="submit" disabled={!text.trim() || busy}>
          {busy ? "Looking…" : "Find the right tool"} <ArrowRight size={20} aria-hidden="true" />
        </button>
      </form>
      {result?.hotline && (
        <p className={styles.askUrgent}>If this is happening right now, call or text {result.hotline} to get a repair sent.</p>
      )}
      {failed && <p className={styles.askSearchHint}>Something went wrong on our side. Please try again.</p>}
      {result && result.items.length > 0 ? (
        <ul className={styles.askPicks} aria-label="Tools that fit">
          {result.items.map((item) => (
            <li key={item.id}>
              <div>
                <strong>{item.title}</strong>
                <span>{firstSentence(item.what)}</span>
              </div>
              <button type="button" onClick={() => open(item)}>
                Use this <ArrowRight size={16} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <>
          <p className={styles.askSearchHint}>Describe it in a sentence and we show the tools that fit. Or try one:</p>
          <div className={styles.askChips}>
            {EXAMPLES.map((example) => (
              <button key={example} type="button" onClick={() => ask(example, "chip")}>
                {example}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
