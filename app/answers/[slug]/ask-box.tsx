"use client";

import { ArrowRight } from "lucide-react";
import { useState } from "react";
import { TYPED } from "../../brain-early";
import styles from "../../home.module.css";

// 接着问：把话交给首页那一个 AI。走它现成的“页面接手前就打好字”的通道，到了首页自动发出去。
export function AskBox({ question }: { question: string }) {
  const [text, setText] = useState("");
  const send = () => {
    if (!text.trim()) return;
    try {
      sessionStorage.setItem(TYPED, JSON.stringify({ text: `About "${question}": ${text.trim()}`, send: true }));
    } catch {}
    window.location.assign("/");
  };
  return (
    <form
      className={`${styles.askSearchBox} ${styles.answerAsk}`}
      onSubmit={(e) => {
        e.preventDefault();
        send();
      }}
    >
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Ask about your own case"
        aria-label="Ask our AI assistant"
      />
      <button type="submit" aria-label="Send">
        <ArrowRight size={20} aria-hidden="true" />
      </button>
    </form>
  );
}
