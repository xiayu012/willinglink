"use client";

import { ArrowRight, Check, Plus, Search, X } from "lucide-react";
import { useEffect, useState } from "react";
import styles from "./home.module.css";

// 首页搜索框（2026-12-18 jimmy）：和右下角的聊天互相独立。它不聊天，只把用得上的一批功能简短摆出来，
// 像购物车：每个功能能加入、移出，一键开始，我们按顺序一个个带用户走。不是单选。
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
// 默认先放进购物车的个数：前几个是最该先做的，其余用户自己看要不要。
const PRESELECT = 3;
const KEY = "fg-cart";

const beacon = (step: string, detail?: string) => {
  const data = JSON.stringify({ flow: "ask_search", step, ref: "home", detail });
  if (!navigator.sendBeacon?.("/api/fretgone/event", new Blob([data], { type: "application/json" }))) {
    fetch("/api/fretgone/event", { method: "POST", headers: { "content-type": "application/json" }, body: data, keepalive: true }).catch(() => {});
  }
};

// 功能说明只留第一句，别让用户读一大段。
const firstSentence = (s: string) => s.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? s;

// 用户在搜索框里说的那段话：打开功能的同时交给功能页，能认出的事实自动填进去（不用他再填一遍）。
const carryWords = (item: Item, said: string) => {
  const slug = item.href.match(/^\/#(.+)-preview$/)?.[1];
  if (!slug || !said.trim()) return;
  fetch("/api/open/prefill", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ feature: item.id, text: said }) })
    .then((r) => r.json() as Promise<{ values?: Record<string, string> }>)
    .then(({ values }) => {
      if (!values || !Object.keys(values).length) return;
      try {
        sessionStorage.setItem(`fg-prefill:${slug}`, JSON.stringify(values));
      } catch {}
      window.dispatchEvent(new CustomEvent("fg-prefill", { detail: { feature: slug, values } }));
    })
    .catch(() => {});
};

const goTo = (item: Item, said = "") => {
  carryWords(item, said);
  // 首页上的功能：切锚点，页面自己滚过去；别的页面（/inspection 之类）直接翻过去。
  if (!item.href.startsWith("/#")) return location.assign(item.href);
  if (location.hash === item.href.slice(1)) location.hash = "";
  location.hash = item.href.slice(1);
};

export function AskSearch() {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [failed, setFailed] = useState(false);
  const [cart, setCart] = useState<string[]>([]);
  // 已经开始走：按顺序排好的功能和当前第几个（存在 sessionStorage，翻页、刷新还在）。
  const [run, setRun] = useState<{ queue: Item[]; at: number; said: string } | null>(null);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(KEY);
      if (saved) setRun(JSON.parse(saved));
    } catch {}
  }, []);
  const keep = (next: { queue: Item[]; at: number; said: string } | null) => {
    setRun(next);
    try {
      if (next) sessionStorage.setItem(KEY, JSON.stringify(next));
      else sessionStorage.removeItem(KEY);
    } catch {}
  };

  const ask = async (value: string, step: "submit" | "chip") => {
    const q = value.trim();
    if (!q || busy) return;
    beacon(step);
    setText(q);
    setBusy(true);
    setFailed(false);
    try {
      const r = (await (await fetch("/api/open/suggest", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: q }) })).json()) as Result;
      setResult(r);
      setCart(r.items.slice(0, PRESELECT).map((i) => i.id));
    } catch {
      setFailed(true);
      setResult(null);
    } finally {
      setBusy(false);
    }
  };

  const toggle = (id: string) => setCart((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));
  const start = () => {
    const queue = (result?.items ?? []).filter((i) => cart.includes(i.id));
    if (!queue.length) return;
    beacon("cart_start", queue.map((i) => i.id).join(","));
    keep({ queue, at: 0, said: text });
    goTo(queue[0], text);
  };
  const next = () => {
    if (!run) return;
    const at = run.at + 1;
    if (at >= run.queue.length) return keep(null);
    beacon("cart_next", run.queue[at].id);
    keep({ ...run, at });
    goTo(run.queue[at], run.said);
  };

  const items = result?.items ?? [];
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
          aria-label="Describe your HOA problem, and we will point you to the right tools"
        />
        <button type="submit" disabled={!text.trim() || busy}>
          {busy ? "Looking…" : "Find the right tools"} <ArrowRight size={20} aria-hidden="true" />
        </button>
      </form>
      {result?.hotline && <p className={styles.askUrgent}>If this is happening right now, call or text {result.hotline} to get a repair sent.</p>}
      {failed && <p className={styles.askSearchHint}>Something went wrong on our side. Please try again.</p>}
      {items.length > 0 ? (
        <section className={styles.askCart} aria-label="Tools that fit">
          <p className={styles.askCartHead}>
            <strong>{items.length === 1 ? "1 tool fits" : `${items.length} tools fit`}</strong> Add the ones you want. We take you through them in this order.
          </p>
          <ol className={styles.askPicks}>
            {items.map((item, i) => {
              const inCart = cart.includes(item.id);
              return (
                <li key={item.id} data-in={inCart || undefined}>
                  <span className={styles.askPickNum} aria-hidden="true">{i + 1}</span>
                  <div>
                    <strong>{item.title}</strong>
                    <span>{firstSentence(item.what)}</span>
                  </div>
                  <button type="button" aria-pressed={inCart} onClick={() => toggle(item.id)}>
                    {inCart ? <Check size={16} aria-hidden="true" /> : <Plus size={16} aria-hidden="true" />}
                    {inCart ? "In cart" : "Add"}
                  </button>
                </li>
              );
            })}
          </ol>
          <div className={styles.askCartBar}>
            <span>{cart.length === 0 ? "Your cart is empty" : cart.length === 1 ? "1 tool in your cart" : `${cart.length} tools in your cart`}</span>
            <button type="button" onClick={start} disabled={cart.length === 0}>
              Start {cart.length > 0 ? `(${cart.length})` : ""} <ArrowRight size={18} aria-hidden="true" />
            </button>
          </div>
        </section>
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
      {run && (
        <div className={styles.askRun} role="status">
          <span>
            Step {run.at + 1} of {run.queue.length}: <strong>{run.queue[run.at].title}</strong>
          </span>
          {run.at + 1 < run.queue.length ? (
            <button type="button" onClick={next}>
              Next: {run.queue[run.at + 1].title} <ArrowRight size={16} aria-hidden="true" />
            </button>
          ) : (
            <button type="button" onClick={() => keep(null)}>
              All done
            </button>
          )}
          <button type="button" className={styles.askRunClose} aria-label="Close the cart" onClick={() => keep(null)}>
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
