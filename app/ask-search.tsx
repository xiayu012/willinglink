"use client";

import { ArrowRight, Search } from "lucide-react";
import { useState } from "react";
import styles from "./home.module.css";

// 首页搜索框（2026-12-16 jimmy）：把右下角的 Ask 机器人搬到这里，做成让人想点的搜索框。
// 提交后发一个 fg-ask 事件，聊天框（chat-widget.tsx）自己展开并回答，能直接带人到对应的功能。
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

export function AskSearch() {
  const [text, setText] = useState("");
  const ask = (value: string, step: "submit" | "chip") => {
    const q = value.trim();
    if (!q) return;
    beacon(step);
    window.dispatchEvent(new CustomEvent("fg-ask", { detail: { text: q } }));
    setText("");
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
        <button type="submit" disabled={!text.trim()}>
          Ask our AI <ArrowRight size={20} aria-hidden="true" />
        </button>
      </form>
      <p className={styles.askSearchHint}>Tell our AI what happened. It asks what it needs, then opens the right letter for you, already filled in. Or try one:</p>
      <div className={styles.askChips}>
        {EXAMPLES.map((example) => (
          <button key={example} type="button" onClick={() => ask(example, "chip")}>
            {example}
          </button>
        ))}
      </div>
    </div>
  );
}
