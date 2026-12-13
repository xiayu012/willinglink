"use client";

import { useEffect } from "react";

// 打开页面时把浏览器里才知道的信息发给 /api/fretgone/visit（只在 fretgone.com）。
export function VisitBeacon() {
  useEffect(() => {
    if (!/(^|\.)fretgone\.com$/.test(location.hostname)) return;
    const nav = navigator as Navigator & { connection?: { effectiveType?: string }; deviceMemory?: number };
    const data = JSON.stringify({
      page: location.pathname + location.search,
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
    });
    navigator.sendBeacon?.("/api/fretgone/visit", new Blob([data], { type: "application/json" }));
  }, []);
  return null;
}
