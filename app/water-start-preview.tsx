"use client";

import { useState } from "react";
import { usePrefill } from "./use-prefill";
import { ArrowRight } from "lucide-react";
import { WATER_CHOICES, waterRoute } from "@/workers/gmail/water-start.mjs";
import styles from "./home.module.css";

// 首页浮层：水进来了，从哪开始（2026-12-16）。一问：水从哪来 → 指到对的那封信。没有后台流程。
const send = (step: string, detail?: string) => {
  const data = JSON.stringify({ flow: "water_start", step, ref: "home", detail });
  if (!navigator.sendBeacon?.("/api/fretgone/event", new Blob([data], { type: "application/json" }))) {
    fetch("/api/fretgone/event", { method: "POST", headers: { "content-type": "application/json" }, body: data, keepalive: true }).catch(() => {});
  }
};

export function WaterStartPreview() {
  const [choice, setChoice] = useState("");
  // 搜索框导购问清的内容自动填进来（见 use-prefill.ts）。
  usePrefill("water-start", (v) => {
    if (v.choice && WATER_CHOICES.some((c) => c.id === v.choice)) setChoice(v.choice);
  });
  const route = waterRoute(choice);
  return (
    <div className={styles.idrFields}>
      <div className={styles.recordsNote}>
        <h3>Where does the water seem to come from?</h3>
        {WATER_CHOICES.map((c) => (
          <label key={c.id} style={{ display: "flex", gap: 10, alignItems: "center", minHeight: 44 }}>
            <input type="radio" name="water-source" checked={choice === c.id} onChange={() => { setChoice(c.id); send("choice_made", c.id); }} style={{ width: 20, height: 20 }} />
            <span>{c.label}</span>
          </label>
        ))}
      </div>
      {route && (
        <div className={styles.recordsNote}>
          <p>{route.why}</p>
          <p>Your governing documents decide who pays for what. If you have them, keep them handy.</p>
          {route.href && (
            <a className={`${styles.serviceButton} ${styles.recordsStart}`} href={route.href} onClick={() => send("go_click", route.id)}>
              {route.cta} <ArrowRight size={17} aria-hidden="true" />
            </a>
          )}
        </div>
      )}
    </div>
  );
}
