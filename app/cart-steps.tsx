"use client";

import { ArrowRight, X } from "lucide-react";
import { useEffect, useState } from "react";
import styles from "./home.module.css";

// 购物车点“开始”之后的步骤条（2026-12-18）：贴在屏幕最上面，写着第几步、现在是哪个功能，点一下去下一个。
// 单独成一个组件：首页用，功能在别的页面（/amendment、/settlement、/inspection）时那些页面也挂它，用户不会走到一半没有“下一步”。
// 状态放在 sessionStorage（翻页、刷新还在）；搜索框（ask-search.tsx）改了状态就发 fg-cart-run 事件通知这里。
export type CartRun = { queue: { id: string; title: string; href: string }[]; at: number };
const RUN_KEY = "fg-cart";
const EVENT = "fg-cart-run";

const read = (): CartRun | null => {
  try {
    const r = JSON.parse(sessionStorage.getItem(RUN_KEY) ?? "null") as CartRun | null;
    return r && Array.isArray(r.queue) && r.queue.length > 0 && r.at >= 0 && r.at < r.queue.length ? r : null;
  } catch {
    return null;
  }
};
/** 搜索框和步骤条共用：存下并通知。 */
export function setCartRun(next: CartRun | null) {
  try {
    if (next) sessionStorage.setItem(RUN_KEY, JSON.stringify(next));
    else sessionStorage.removeItem(RUN_KEY);
  } catch {}
  window.dispatchEvent(new Event(EVENT));
}
/** 打开一个功能：首页上的切锚点（页面自己打开弹层）；别的页面，或者人不在首页，就翻过去。 */
export function openTool(href: string) {
  if (!href.startsWith("/#") || location.pathname !== "/") return location.assign(href);
  if (location.hash === href.slice(1)) location.hash = "";
  location.hash = href.slice(1);
}

const beacon = (step: string, detail?: string) => {
  const data = JSON.stringify({ flow: "ask_search", step, ref: "home", detail });
  if (!navigator.sendBeacon?.("/api/fretgone/event", new Blob([data], { type: "application/json" }))) {
    fetch("/api/fretgone/event", { method: "POST", headers: { "content-type": "application/json" }, body: data, keepalive: true }).catch(() => {});
  }
};

export function CartSteps() {
  const [run, setRun] = useState<CartRun | null>(null);
  useEffect(() => {
    const sync = () => setRun(read());
    sync();
    window.addEventListener(EVENT, sync);
    return () => window.removeEventListener(EVENT, sync);
  }, []);
  // 步骤条在的时候：页面内容往下让一条的高度，功能弹层也往下让（home.module.css）。
  useEffect(() => {
    if (!run) return;
    document.body.dataset.cartRun = "1";
    const before = document.body.style.paddingTop;
    document.body.style.paddingTop = "58px";
    return () => {
      delete document.body.dataset.cartRun;
      document.body.style.paddingTop = before;
    };
  }, [run]);
  if (!run) return null;

  const close = () => setCartRun(null);
  const next = () => {
    const at = run.at + 1;
    if (at >= run.queue.length) {
      close();
      // 走完了：首页上把弹层关掉；在别的页面就留在原地。
      if (location.pathname === "/" && location.hash) location.hash = "resolution";
      return;
    }
    beacon("cart_next", run.queue[at].id);
    setCartRun({ ...run, at });
    openTool(run.queue[at].href);
  };
  return (
    <nav className={styles.askRun} aria-label="Your cart, step by step">
      <span className={styles.askRunDots} aria-hidden="true">
        {run.queue.map((q, i) => (
          <i key={q.id} data-on={i <= run.at || undefined} />
        ))}
      </span>
      <span className={styles.askRunNow}>
        <small>Step {run.at + 1} of {run.queue.length}</small>
        <strong>{run.queue[run.at].title}</strong>
      </span>
      <button type="button" className={styles.askRunNext} onClick={next}>
        {run.at + 1 < run.queue.length ? "Next" : "Done"} <ArrowRight size={16} aria-hidden="true" />
      </button>
      <button type="button" className={styles.askRunClose} aria-label="Close the step bar" onClick={close}>
        <X size={16} aria-hidden="true" />
      </button>
    </nav>
  );
}
