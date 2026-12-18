"use client";

import { ArrowRight, Check, Plus, Search, ShoppingCart, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import styles from "./home.module.css";

// 首页搜索框 = 导购（2026-12-18 jimmy）：像店里的导购，聊着聊着把用得上的功能装进购物车、把答案填进每个功能，
// “开始”是最后一步：每个功能打开时已经填好。大脑在 lib/fretgone/open/guide.ts；和右下角的聊天互相独立。
type Values = Record<string, string | boolean | string[]>;
type Item = { id: string; title: string; what: string; href: string; values: Values; facts: string[]; ready: boolean; off: boolean };
type GuideState = { items: { id: string; off?: boolean }[] } & Record<string, unknown>;
type Guide = { say: string; ask?: string; items: Item[]; state: GuideState; done: boolean; hotline?: string; more?: boolean };
type Run = { queue: { id: string; title: string; href: string }[]; at: number };

const EXAMPLES = [
  "Water is coming through my ceiling",
  "My neighbor is too loud",
  "I am selling and need HOA documents",
  "The board will not answer me",
  "I got a fine I do not agree with",
  "I want to put in an air conditioner",
];
const GUIDE_KEY = "fg-guide";
const RUN_KEY = "fg-cart";

const beacon = (step: string, detail?: string) => {
  const data = JSON.stringify({ flow: "ask_search", step, ref: "home", detail });
  if (!navigator.sendBeacon?.("/api/fretgone/event", new Blob([data], { type: "application/json" }))) {
    fetch("/api/fretgone/event", { method: "POST", headers: { "content-type": "application/json" }, body: data, keepalive: true }).catch(() => {});
  }
};

// 功能说明只留第一句，别让用户读一大段。
const firstSentence = (s: string) => s.match(/^.*?[.!?:](?=\s|$)/)?.[0].replace(/:$/, ".") ?? s;
const slugOf = (href: string) => href.match(/^\/#(.+)-preview$/)?.[1];

const goTo = (href: string) => {
  // 首页上的功能：切锚点，页面自己打开；别的页面（/inspection 之类）直接翻过去。
  if (!href.startsWith("/#")) return location.assign(href);
  if (location.hash === href.slice(1)) location.hash = "";
  location.hash = href.slice(1);
};

const save = (key: string, value: unknown) => {
  try {
    if (value == null) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, JSON.stringify(value));
  } catch {}
};

export function AskSearch() {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [guide, setGuide] = useState<Guide | null>(null);
  const [failed, setFailed] = useState(false);
  const [run, setRun] = useState<Run | null>(null);
  const input = useRef<HTMLInputElement>(null);

  // 刷新、翻页回来：对话和购物车还在。
  useEffect(() => {
    try {
      const g = sessionStorage.getItem(GUIDE_KEY);
      if (g) setGuide(JSON.parse(g));
      const r = sessionStorage.getItem(RUN_KEY);
      if (r) setRun(JSON.parse(r));
    } catch {}
  }, []);
  // 步骤条在的时候，给功能弹层顶上留出位置（见 home.module.css）。
  useEffect(() => {
    if (run) document.body.dataset.cartRun = "1";
    else delete document.body.dataset.cartRun;
    return () => {
      delete document.body.dataset.cartRun;
    };
  }, [run]);
  const keepRun = (next: Run | null) => {
    setRun(next);
    save(RUN_KEY, next);
  };

  const turn = async (body: { text?: string; skip?: boolean; state?: GuideState }) => {
    if (busy) return;
    setBusy(true);
    setFailed(false);
    try {
      const res = await fetch("/api/open/guide", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...body, state: body.state ?? guide?.state }) });
      if (!res.ok) throw new Error(String(res.status));
      let next = (await res.json()) as Guide;
      let kept = { ...next, say: next.say || guide?.say || "", hotline: next.hotline ?? guide?.hotline };
      setGuide(kept);
      save(GUIDE_KEY, kept);
      setText("");
      // 购物车先到；下一句问题服务器说“稍后”，这里马上再要一次。
      if (next.more) {
        const again = await fetch("/api/open/guide", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ state: next.state }) });
        if (again.ok) {
          next = (await again.json()) as Guide;
          kept = { ...next, say: next.say || kept.say, hotline: next.hotline ?? kept.hotline };
          setGuide(kept);
          save(GUIDE_KEY, kept);
        }
      }
      if (kept.ask) input.current?.focus({ preventScroll: true });
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };
  const submit = (value: string, step: "submit" | "chip" | "answer") => {
    const q = value.trim();
    if (!q) return;
    beacon(guide ? "answer" : step);
    // 新开一段对话：上一次留下的步骤条不再作数。
    if (!guide) keepRun(null);
    turn({ text: q });
  };
  const toggle = (id: string) => {
    if (!guide) return;
    beacon("cart_toggle", id);
    turn({ state: { ...guide.state, items: guide.state.items.map((i) => (i.id === id ? { ...i, off: !i.off } : i)) } });
  };
  const reset = () => {
    setGuide(null);
    save(GUIDE_KEY, null);
    keepRun(null);
    setText("");
    input.current?.focus();
  };

  const packed = guide?.items.filter((i) => !i.off) ?? [];
  const start = () => {
    if (!packed.length) return;
    beacon("cart_start", packed.map((i) => i.id).join(","));
    // 每个功能问清的答案一次交给各自的功能页：现在在页面上的直接填，翻页才到的存一份。
    for (const item of packed) {
      const slug = slugOf(item.href);
      if (!slug || !Object.keys(item.values).length) continue;
      save(`fg-prefill:${slug}`, item.values);
      window.dispatchEvent(new CustomEvent("fg-prefill", { detail: { feature: slug, values: item.values } }));
    }
    keepRun({ queue: packed.map(({ id, title, href }) => ({ id, title, href })), at: 0 });
    goTo(packed[0].href);
  };
  const step = (at: number) => {
    if (!run || at < 0) return;
    if (at >= run.queue.length) {
      keepRun(null);
      if (location.hash) location.hash = "resolution";
      return;
    }
    beacon("cart_next", run.queue[at].id);
    keepRun({ ...run, at });
    goTo(run.queue[at].href);
  };

  return (
    <div className={styles.askSearch}>
      {busy && !guide && (
        <div className={styles.askGuide} aria-live="polite">
          <span className={styles.askGuideMark} data-busy="" aria-hidden="true">AI</span>
          <div>
            <p className={styles.askGuideAsk}>Reading what you wrote and packing your cart…</p>
            <p>This takes a few seconds.</p>
          </div>
        </div>
      )}
      {guide && (guide.say || guide.ask) && (
        <div className={styles.askGuide} aria-live="polite">
          <span className={styles.askGuideMark} data-busy={busy ? "" : undefined} aria-hidden="true">AI</span>
          <div>
            {guide.say && <p>{guide.say}</p>}
            {guide.ask && <p className={styles.askGuideAsk}>{guide.ask}</p>}
            {guide.more && busy && <p className={styles.askGuideAsk}>One more moment, I am checking what else I need to ask…</p>}
          </div>
        </div>
      )}
      <form
        className={styles.askSearchBox}
        data-guide={guide ? "" : undefined}
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          submit(text, "submit");
        }}
      >
        {!guide && <Search size={22} aria-hidden="true" />}
        <input
          ref={input}
          type={guide ? "text" : "search"}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={!guide ? "What is going on with your HOA? Type it here" : guide.ask ? "Type your answer" : "Anything to add? Type it here"}
          aria-label={guide?.ask ?? "Describe your HOA problem, and we will point you to the right tools"}
        />
        <button type="submit" disabled={!text.trim() || busy}>
          {busy ? "One moment…" : !guide ? "Find the right tools" : guide.ask ? "Answer" : "Add"} <ArrowRight size={20} aria-hidden="true" />
        </button>
      </form>
      {guide?.ask && (
        <div className={styles.askGuideLinks}>
          <button type="button" disabled={busy} onClick={() => { beacon("skip"); turn({ skip: true }); }}>
            Skip this question
          </button>
          <button type="button" onClick={reset}>
            Start over
          </button>
        </div>
      )}
      {guide?.hotline && <p className={styles.askUrgent}>If this is happening right now, call or text {guide.hotline} to get a repair sent.</p>}
      {failed && <p className={styles.askSearchHint}>Something went wrong on our side. Please try again.</p>}
      {guide && guide.items.length > 0 ? (
        <section className={styles.askCart} aria-label="Your cart">
          <p className={styles.askCartHead}>
            <ShoppingCart size={18} aria-hidden="true" />
            <strong>Your cart</strong>
            <span>{packed.length === 1 ? "1 tool" : `${packed.length} tools`}, in the order to use them</span>
          </p>
          <ol className={styles.askPicks}>
            {guide.items.map((item, i) => (
              <li key={item.id} data-in={!item.off || undefined}>
                <span className={styles.askPickNum} aria-hidden="true">{item.off ? "" : i + 1}</span>
                <div>
                  <strong>{item.title}</strong>
                  {item.off ? (
                    <span>Removed</span>
                  ) : item.facts.length > 0 ? (
                    <span className={styles.askFacts}>
                      {item.facts.map((f) => (
                        <em key={f}>{f}</em>
                      ))}
                    </span>
                  ) : (
                    <span>{firstSentence(item.what)}</span>
                  )}
                  {!item.off && <span className={styles.askStatus} data-ready={item.ready || undefined}>{item.ready ? "Packed and ready" : "Waiting for your answer"}</span>}
                </div>
                <button type="button" aria-label={item.off ? `Put ${item.title} back` : `Remove ${item.title}`} disabled={busy} onClick={() => toggle(item.id)}>
                  {item.off ? <Plus size={18} aria-hidden="true" /> : <X size={18} aria-hidden="true" />}
                </button>
              </li>
            ))}
          </ol>
          <div className={styles.askCartBar}>
            <span>
              {guide.done ? <Check size={18} aria-hidden="true" /> : null}
              {packed.length === 0 ? "Your cart is empty" : guide.done ? "Everything is packed" : "Start now, or keep answering"}
            </span>
            <button type="button" onClick={start} disabled={packed.length === 0}>
              Start {packed.length > 0 ? `(${packed.length})` : ""} <ArrowRight size={18} aria-hidden="true" />
            </button>
          </div>
          {!guide.ask && (
            <div className={styles.askGuideLinks}>
              <button type="button" onClick={reset}>
                Start over
              </button>
            </div>
          )}
        </section>
      ) : (
        !guide && (
          <>
            <p className={styles.askSearchHint}>Describe it in a sentence. Our AI asks what it needs and packs the right tools for you. Or try one:</p>
            <div className={styles.askChips}>
              {EXAMPLES.map((example) => (
                <button key={example} type="button" onClick={() => submit(example, "chip")}>
                  {example}
                </button>
              ))}
            </div>
          </>
        )
      )}
      {run && (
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
          <button type="button" className={styles.askRunNext} onClick={() => step(run.at + 1)}>
            {run.at + 1 < run.queue.length ? "Next" : "Done"} <ArrowRight size={16} aria-hidden="true" />
          </button>
          <button type="button" className={styles.askRunClose} aria-label="Close the step bar" onClick={() => keepRun(null)}>
            <X size={16} aria-hidden="true" />
          </button>
        </nav>
      )}
    </div>
  );
}
