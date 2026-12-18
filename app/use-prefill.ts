"use client";

import { useEffect } from "react";

// 聊天问清的答案交给功能页自动填（2026-12-18 jimmy：聊清楚后，页面像被用户点过功能按钮一样打开并填好）。
// 聊天框（open/chat-widget.tsx）发 fg-prefill 事件，并在 sessionStorage 里存一份（跨页、或页面稍后才挂上时用）。
export type Prefill = Record<string, string | boolean | string[]>;
const strings = (v: Prefill) => Object.fromEntries(Object.entries(v).filter(([, x]) => typeof x === "string" && x)) as Record<string, string>;

/** apply 的第一个参数只有文字答案（直接铺进填写项）；第二个是全部答案，勾选项、多选项、下拉项由各页自己接。 */
export function usePrefill(feature: string, apply: (values: Record<string, string>, all: Prefill) => void) {
  useEffect(() => {
    const key = `fg-prefill:${feature}`;
    const take = (values: Prefill) => {
      // 存的那一份不删：用户刷新页面、或从别的页面回来，填好的内容还在。新开一辆购物车时由搜索框统一清掉（ask-search.tsx）。
      apply(strings(values), values);
    };
    try {
      const saved = sessionStorage.getItem(key);
      if (saved) take(JSON.parse(saved));
    } catch {}
    const on = (e: Event) => {
      const d = (e as CustomEvent<{ feature: string; values: Prefill }>).detail;
      if (d?.feature === feature) take(d.values);
    };
    window.addEventListener("fg-prefill", on);
    return () => window.removeEventListener("fg-prefill", on);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [feature]);
}

/** 不受 React 管的表单（input 只有 name）：按 name 把值填进去；页面上已经有字的栏位不动。 */
export function fillForm(form: HTMLFormElement | null, values: Record<string, string | undefined>) {
  if (!form) return;
  for (const [name, value] of Object.entries(values)) {
    const el = form.elements.namedItem(name);
    if (!value || !(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement) || el.value) continue;
    if (el instanceof HTMLSelectElement) {
      // 下拉项的值可能是缩写（TX），显示的才是全名（Texas）：两样都认。
      const hit = [...el.options].find((o) => o.value === value || o.text.trim() === value);
      if (hit) el.value = hit.value;
      continue;
    }
    el.value = value;
  }
}
