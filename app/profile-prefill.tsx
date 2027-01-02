"use client";

import { useEffect } from "react";

// 一处搞定所有功能：认得出来访者的小区时，把页面上还没选的州 / 类型下拉框选好（可改）。功能代码不用动。
const KEY = "fg_c";

export function ProfilePrefill({ panel }: { panel: string }) {
  // 功能页打开时才画出来，所以每打开一页填一次。
  useEffect(() => {
    if (!panel) return;
    const fromUrl = new URLSearchParams(window.location.search).get("c");
    if (fromUrl) localStorage.setItem(KEY, fromUrl);
    const token = fromUrl || localStorage.getItem(KEY);
    if (!token) return;
    fetch(`/api/fretgone/profile?c=${encodeURIComponent(token)}`)
      .then((r) => r.json())
      .then((p: { state?: string | null; kind?: string | null }) => {
        const wanted = [p.state, p.kind].filter(Boolean).map((v) => String(v).toLowerCase());
        const set = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value")?.set;
        for (const select of document.querySelectorAll("select")) {
          if (select.value && select.value !== "hoa") continue;
          const hit = [...select.options].find((o) => wanted.includes(o.value.toLowerCase()) || wanted.includes(o.text.toLowerCase()));
          if (!hit || hit.value === select.value) continue;
          set?.call(select, hit.value);
          select.dispatchEvent(new Event("change", { bubbles: true }));
        }
      })
      .catch(() => {});
  }, [panel]);
  return null;
}
