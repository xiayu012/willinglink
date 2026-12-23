"use client";

import { useEffect } from "react";

// 认出真人靠这里（只在 fretgone.com）：一个固定编号；打开时报设备信息，第一次真的动手时报一次，
// 离开时报停留秒数、点过什么、打开过哪些页面。不收输入框里的字。
export function VisitBeacon() {
  useEffect(() => {
    if (!/(^|\.)fretgone\.com$/.test(location.hostname) || location.pathname.startsWith("/people/") || location.pathname.startsWith("/violation/") || location.pathname.startsWith("/assessment/")) return; // 违规案的网址就是钥匙，不记
    let vid = document.cookie.match(/(?:^|;\s*)fg_vid=([a-z0-9-]{8,40})/)?.[1] ?? "";
    try {
      vid = vid || localStorage.getItem("fg_vid") || "";
      vid = vid || crypto.randomUUID();
      localStorage.setItem("fg_vid", vid);
    } catch {
      vid = vid || crypto.randomUUID();
    }
    document.cookie = `fg_vid=${vid}; Path=/; Max-Age=63072000; SameSite=Lax; Secure`;

    const send = (data: Record<string, unknown>) => {
      navigator.sendBeacon?.("/api/fretgone/visit", new Blob([JSON.stringify({ vid, page: location.pathname + location.search, ...data })], { type: "application/json" }));
    };
    const nav = navigator as Navigator & { connection?: { effectiveType?: string }; deviceMemory?: number };
    send({
      kind: "open",
      referrer: document.referrer,
      screen: `${screen.width}x${screen.height}`,
      viewport: `${innerWidth}x${innerHeight}`,
      pixelRatio: devicePixelRatio,
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      languages: navigator.languages?.join(","),
      platform: navigator.platform,
      touch: navigator.maxTouchPoints,
      connection: nav.connection?.effectiveType,
      cores: navigator.hardwareConcurrency,
      memory: nav.deviceMemory,
      colorScheme: matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light",
      webdriver: navigator.webdriver,
    });

    let acted = false;
    let since = Date.now();
    let clicked: string[] = [];
    const opened = new Set<string>();
    const act = (e: Event) => {
      if (!e.isTrusted) return;
      if (e.type === "click") {
        const el = (e.target as Element | null)?.closest("a,button,summary,select,label");
        const text = el?.textContent?.trim().replace(/\s+/g, " ").slice(0, 60);
        if (text && clicked.length < 10) clicked.push(text);
      }
      opened.add(location.pathname);
      if (!acted) {
        acted = true;
        send({ kind: "act" });
      }
    };
    const leave = () => {
      if (document.visibilityState !== "hidden") {
        since = Date.now();
        return;
      }
      const seconds = Math.round((Date.now() - since) / 1000);
      since = Date.now();
      if (seconds < 1) return;
      send({ kind: "leave", seconds, clicked: clicked.join(" | "), opened: [...opened].filter((p) => p !== "/").join(" ") });
      clicked = [];
    };
    const events = ["pointerdown", "keydown", "scroll", "touchstart", "click"];
    for (const name of events) addEventListener(name, act, { capture: true, passive: true });
    document.addEventListener("visibilitychange", leave);
    return () => {
      for (const name of events) removeEventListener(name, act, { capture: true });
      document.removeEventListener("visibilitychange", leave);
    };
  }, []);
  return null;
}
