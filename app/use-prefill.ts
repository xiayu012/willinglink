"use client";

import { useEffect } from "react";

// 聊天问清的答案交给功能页自动填（2026-12-18 jimmy：聊清楚后，页面像被用户点过功能按钮一样打开并填好）。
// 聊天框（open/chat-widget.tsx）发 fg-prefill 事件，并在 sessionStorage 里存一份（跨页、或页面稍后才挂上时用）。
export function usePrefill(feature: string, apply: (values: Record<string, string>) => void) {
  useEffect(() => {
    const key = `fg-prefill:${feature}`;
    const take = (values: Record<string, string>) => {
      apply(values);
      try {
        sessionStorage.removeItem(key);
      } catch {}
    };
    try {
      const saved = sessionStorage.getItem(key);
      if (saved) take(JSON.parse(saved));
    } catch {}
    const on = (e: Event) => {
      const d = (e as CustomEvent<{ feature: string; values: Record<string, string> }>).detail;
      if (d?.feature === feature) take(d.values);
    };
    window.addEventListener("fg-prefill", on);
    return () => window.removeEventListener("fg-prefill", on);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [feature]);
}
