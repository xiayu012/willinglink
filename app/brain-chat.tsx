"use client";

import { EARLY, takeEarly } from "./brain-early";
import { ArrowRight, Mic, Paperclip, Square, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { BrainState, Draft } from "@/lib/fretgone/brain/brain";
import type { BuildRef } from "@/lib/fretgone/brain/builds";
import { GuideLetters, OwnLetter } from "./guide-letters";
import styles from "./home.module.css";
import { withLang } from "./owner-survey/zh";
import { stateNamed } from "@/lib/fretgone/brain/states";
import { MEETING_STATES } from "@/workers/gmail/special-meeting-states.mjs";
import { readAloud, useMic } from "./use-mic";

// 唯一的 AI 在网页上的样子：一段看得见来回的对话，它推荐时亮出按钮，写好的信出现在对话下面。
// 页面只管显示，说什么、推荐什么、问什么全由 AI 定（lib/fretgone/brain）。
type Line = { who: "you" | "ai"; text: string; /** 这段话里信的起止位置：下面有信框，气泡里不再整封重复。 */ fold?: [number, number] };
// 团队自己比两条路用：?old=1 走原来的路，?bare=1 强制走新路（现在是默认）。服务器只认团队 cookie，普通访客带了也无效。
const trial = () => {
  if (typeof window === "undefined") return {};
  const q = new URLSearchParams(window.location.search);
  return q.get("old") === "1" ? { old: true } : q.get("bare") === "1" ? { test: true, bare: true } : {};
};

type Saved = { lines: Line[]; state?: BrainState; offer?: string; cart?: { id: string; title: string; what: string; href?: string; zh?: { title: string; what: string } }[]; drafts: Draft[]; /** AI 自己写在回话里的信。 */ own?: { subject: string; body: string; blanks?: number; check?: string[]; unchecked?: boolean; watch?: true | "remind" }; hotline?: string };
const KEY = "fg-brain";
// 等的时候告诉人它在干什么（2026-12-21 实测：难题要查二三十秒，屏幕上只有三个点）。只写它真的正在做的事。
const DOING: Record<string, [string, string]> = {
  think: ["Thinking it through…", "正在想您这件事…"],
  read_feature: ["Checking what we can do for this…", "正在看我们能怎么帮您…"],
  recall_moves: ["Checking what we can do for this…", "正在看我们能怎么帮您…"],
  state_office: ["Checking whether a state office can help…", "正在查州里有没有部门能管…"],
  search_web: ["Looking up the law and the options…", "正在查法律和可行的办法…"],
  open_page: ["Reading the source itself…", "正在读原文…"],
  draft_letter: ["Writing your letter…", "正在写您的信…"],
};
const EMPTY: Saved = { lines: [], drafts: [] };
const EXAMPLES = ["I got a fine I do not think is fair", "The HOA will not fix a leak", "Our dues went up a lot", "Nobody answers my emails"];

// 能传的文件。服务器一次请求最多收四兆多，手机照片先在浏览器里缩小。
type Picked = { name: string; type: string; data: string };
const ACCEPT = "image/*,application/pdf,text/plain";
const MAX_FILES = 4;
const MAX_SEND = 4_000_000; // base64 字符
const toBase64 = (blob: Blob) => new Promise<string>((resolve, reject) => {
  const r = new FileReader();
  r.onload = () => resolve(String(r.result).split(",")[1] ?? "");
  r.onerror = () => reject(r.error);
  r.readAsDataURL(blob);
});
async function shrink(file: File): Promise<Picked> {
  if (!file.type.startsWith("image/")) return { name: file.name, type: file.type || "application/pdf", data: await toBase64(file) };
  const img = await createImageBitmap(file);
  const scale = Math.min(1, 1800 / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.82));
  if (!blob) throw new Error("image");
  return { name: file.name.replace(/\.[^.]+$/, ".jpg"), type: "image/jpeg", data: await toBase64(blob) };
}

const beacon = (step: string, detail?: string) => {
  const data = JSON.stringify({ flow: "ask_search", step, ref: "home", detail });
  if (!navigator.sendBeacon?.("/api/fretgone/event", new Blob([data], { type: "application/json" }))) {
    fetch("/api/fretgone/event", { method: "POST", headers: { "content-type": "application/json" }, body: data, keepalive: true }).catch(() => {});
  }
};
// 上一件事留给各功能页的答案：新开一段对话时清掉，免得填进新的事情里。
const clearPrefills = () => {
  try {
    for (const k of Object.keys(sessionStorage)) if (k.startsWith("fg-prefill:")) sessionStorage.removeItem(k);
  } catch {}
};

export function BrainChat() {
  const [chat, setChat] = useState<Saved>(EMPTY);
  const [live, setLive] = useState("");
  const [busy, setBusy] = useState(false);
  // 购物车里点开看全文的那一项（手机界面检查 2026-12-24：英文说明三行后半句被截断）。
  const [wide, setWide] = useState("");
  const [doing, setDoing] = useState("");
  // 页面程序接手之前：发送键不能是灰的，按了要算数（见 brain-early.ts）。
  const [ready, setReady] = useState(false);
  const [sendNow, setSendNow] = useState("");
  const [failed, setFailed] = useState(false);
  const [text, setText] = useState("");
  const [files, setFiles] = useState<Picked[]>([]);
  const [fileNote, setFileNote] = useState("");
  const picker = useRef<HTMLInputElement>(null);
  const addFiles = async (list: FileList | File[] | null) => {
    const chosen = Array.from(list ?? []);
    if (!chosen.length) return;
    setFileNote("");
    let next = files;
    for (const f of chosen) {
      if (next.length >= MAX_FILES) { setFileNote(`Up to ${MAX_FILES} files at a time.`); break; }
      const got = await shrink(f).catch(() => null);
      if (!got) setFileNote(`We could not open ${f.name}. A photo, a PDF or a text file works.`);
      else if (next.reduce((n, x) => n + x.data.length, got.data.length) > MAX_SEND) setFileNote(`${f.name} is too large. Try a photo of the pages that matter.`);
      else next = [...next, got];
    }
    setFiles(next);
  };
  const input = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    try {
      // 本机也存一份：他发完信过几天带着回音回来，接着出下一招（开发中的东西也靠它接上）。
      const s = JSON.parse(sessionStorage.getItem(KEY) ?? localStorage.getItem(KEY) ?? "null") as Saved | null;
      if (s?.lines) setChat(s);
    } catch {}
    const early = takeEarly(input.current);
    if (early.text) setText(early.text);
    if (early.send) setSendNow(early.text);
    setReady(true);
  }, []);
  const keep = (next: Saved) => {
    setChat(next);
    try {
      sessionStorage.setItem(KEY, JSON.stringify(next));
      if (next.lines.length) localStorage.setItem(KEY, JSON.stringify(next));
      else localStorage.removeItem(KEY);
    } catch {}
  };
  const say = async (words: string, spokenAloud = false, ready?: BuildRef) => {
    const q = words.trim();
    // 开发好了的那一轮不是他说的话：不带他正在打的字和文件。
    const sending = ready ? [] : files;
    if ((!q && !sending.length && !ready) || busy) return;
    const before = chat;
    if (!before.lines.length) clearPrefills();
    if (!ready) beacon(before.lines.length ? "answer" : "submit");
    const lines: Line[] = ready ? before.lines : [...before.lines, { who: "you", text: [q, ...sending.map((f) => `Attached: ${f.name}`)].filter(Boolean).join("\n") }];
    setBusy(true);
    setFailed(false);
    if (!ready) {
      setText("");
      setFiles([]);
      setFileNote("");
    }
    setLive("");
    setDoing("");
    setChat({ ...before, lines, offer: undefined });
    try {
      const res = await fetch("/api/open/brain", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: q, state: before.state, files: sending, ready, ...trial() }) });
      if (!res.ok || !res.body) throw new Error(String(res.status));
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let rest = "";
      let spoken = "";
      let finished = false;
      for (;;) {
        const { done, value } = await reader.read();
        rest += done ? decoder.decode() : decoder.decode(value, { stream: true });
        const rows = rest.split("\n");
        rest = rows.pop() ?? "";
        for (const row of rows) {
          if (!row) continue;
          const d = JSON.parse(row);
          if (d.t === "text") {
            spoken += d.piece;
            setLive(spoken);
            setDoing("");
          } else if (d.t === "doing") {
            setDoing(String(d.tool ?? ""));
          } else if (d.t === "done") {
            finished = true;
            if (spokenAloud) readAloud(d.text || spoken);
            keep({ lines: [...lines, { who: "ai", text: d.text || spoken, ...(d.own?.at ? { fold: d.own.at } : {}) }], state: d.state, offer: d.offer, cart: d.whole || d.offers?.length ? (d.offers ?? []) : before.cart, drafts: d.drafts, own: d.own ?? before.own, hotline: d.hotline ?? before.hotline });
          }
        }
        if (done) break;
      }
      if (!finished) throw new Error("unfinished");
    } catch {
      // 没答成：原来的对话不动，他的话放回输入框，再按一次就行。
      setChat(before);
      if (!ready) {
        setText(q);
        setFiles(sending);
        setFailed(true);
      }
    } finally {
      setLive("");
      setBusy(false);
      input.current?.focus({ preventScroll: true });
    }
  };
  // 有东西在开发：页面开着就每半分钟看一次，好了（或没成）让 AI 自己开口。
  const waiting = chat.state?.builds?.filter((b) => !b.told) ?? [];
  useEffect(() => {
    if (!sendNow || busy) return;
    setSendNow("");
    say(sendNow);
  }, [sendNow, busy]);
  const pending = waiting.map((b) => b.id).join();
  const speak = useRef(say);
  speak.current = say;
  const refs = useRef(waiting);
  refs.current = waiting;
  useEffect(() => {
    if (!pending || busy) return;
    let stop = false;
    // 几件一起做时，先好的先说。
    const look = async () => {
      for (const b of refs.current) {
        const res = await fetch(`/api/open/brain-build?id=${b.id}&key=${b.key}&at=${b.at}`).catch(() => null);
        const got = res?.ok ? await res.json() : null;
        if (stop) return;
        if (got?.status && got.status !== "writing") {
          stop = true;
          speak.current("", false, b);
          return;
        }
      }
    };
    look();
    const timer = setInterval(look, 30_000);
    return () => {
      stop = true;
      clearInterval(timer);
    };
  }, [pending, busy]);
  // 事后发现说错了：我们会补一条更正。打开页面、切回来、和聊完后的一段时间里来取（见 api/open/brain-note）。
  const talked = chat.lines.length > 0;
  const now = useRef(chat);
  now.current = chat;
  useEffect(() => {
    if (!talked || busy) return;
    let stop = false;
    let left = 40;
    const look = async () => {
      if (document.hidden) return;
      const res = await fetch("/api/open/brain-note").catch(() => null);
      const got = res?.ok ? ((await res.json().catch(() => null)) as { notes?: { id: number; text: string }[] } | null) : null;
      if (stop || !got?.notes?.length) return;
      const c = now.current;
      keep({
        ...c,
        lines: [...c.lines, ...got.notes.map((n) => ({ who: "ai" as const, text: n.text }))],
        // 也告诉正在聊的 AI：它自己更正过这句话，后面别再照错的说。
        state: c.state && { ...c.state, messages: [...c.state.messages, ...got.notes.map((n) => ({ role: "assistant" as const, content: n.text }))] },
      });
      fetch("/api/open/brain-note", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ told: got.notes.map((n) => n.id) }), keepalive: true }).catch(() => {});
    };
    look();
    const timer = setInterval(() => (left-- > 0 ? look() : clearInterval(timer)), 45_000);
    document.addEventListener("visibilitychange", look);
    return () => {
      stop = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", look);
    };
  }, [talked, busy]);
  const mic = useMic(setText, (words) => say(words, true));
  // 界面语言按用户第一句话定，整场不变（2026-12-24 手机界面检查：中文对话到后几轮按钮突然变英文）。只传了文件没打字的不算一句。
  const first = chat.lines.find((l) => l.who === "you" && l.text.replace(/^Attached: .*$/gm, "").trim());
  const zh = /[\u4e00-\u9fff]/.test(first?.text ?? "");
  // 信出来后自动滚到信的开头：手机上信在输入框下面，不滚就看不到“打开邮件发送”（2026-12-22 手机挑刺：信和发送按钮要手动往下找）。
  const lettersBox = useRef<HTMLDivElement>(null);
  const seenLetters = useRef(chat.drafts.length);
  const seenOwn = useRef(chat.own?.body);
  useEffect(() => {
    if ((chat.drafts.length > seenLetters.current || (chat.own && chat.own.body !== seenOwn.current)) && !busy) lettersBox.current?.scrollIntoView({ block: "start", behavior: "smooth" });
    seenLetters.current = chat.drafts.length;
    if (!busy) seenOwn.current = chat.own?.body;
  }, [chat.drafts.length, chat.own?.body, busy]);
  const named = stateNamed(chat.lines.filter((l) => l.who === "you").map((l) => l.text).join("\n"));
  const home = named.length === 1 ? (MEETING_STATES as readonly string[]).find((n) => n.toLowerCase() === named[0]) : undefined;
  const letters = chat.drafts.map((d) => ({ id: d.id, title: d.title, href: d.href, values: d.values, lawNote: d.lawNote, alsoAsk: d.alsoAsk }));
  // 这一轮信没变（只是在追问）就把信收成一行，新问题才看得见；信新写好或改了就展开。
  const lettersKey = JSON.stringify(letters);
  const [fresh, setFresh] = useState(true);
  const last = useRef({ key: lettersKey, lines: chat.lines.length });
  useEffect(() => {
    if (busy || chat.lines.length === last.current.lines) return;
    setFresh(lettersKey !== last.current.key);
    last.current = { key: lettersKey, lines: chat.lines.length };
  }, [busy, chat.lines.length, lettersKey]);
  return (
    <div className={styles.askSearch}>
      <div role="log" aria-label="Conversation">
        {chat.lines.map((l, i) =>
          l.who === "ai" ? (
            <div key={i} className={styles.askGuide}>
              <span className={styles.askGuideMark} aria-hidden="true">AI</span>
              <p style={{ whiteSpace: "pre-line" }}>{l.fold ? `${l.text.slice(0, l.fold[0]).replace(/(?:\s*^[ \t>]*-{3,}[ \t]*$)+\s*(?![\s\S])/m, "").trimEnd()}\n\n${zh ? "（信在下面的框里。）" : "(The letter is in the box below.)"}\n\n${l.text.slice(l.fold[1]).replace(/^\s*(?:[ \t>]*-{3,}[ \t]*(?:\n|$)\s*)+/, "").trimStart()}`.trim() : l.text}</p>
            </div>
          ) : (
            <p key={i} style={{ whiteSpace: "pre-line", margin: "0 4px 12px auto", width: "fit-content", maxWidth: "calc(100% - 32px)", boxSizing: "border-box", padding: "10px 14px", borderRadius: "18px 18px 4px 18px", background: "#445f50", color: "#fff", fontSize: 15, lineHeight: 1.45 }}>{l.text}</p>
          ),
        )}
        {busy && (
          <div className={styles.askGuide}>
            <span className={styles.askGuideMark} data-busy="" aria-hidden="true">AI</span>
            <p style={{ whiteSpace: "pre-line" }}>
              {live}
              {(doing || !live) && <span role="status" style={{ display: "block", marginTop: live ? 10 : 0, opacity: 0.7 }}>{(DOING[doing] ?? DOING.think)[zh ? 1 : 0]}</span>}
            </p>
          </div>
        )}
      </div>
      {/* 信紧跟在回话下面，购物车排在信后面（2026-12-26 手机挑刺：说“信在下面的框里”，中间却隔着购物车）。 */}
      <div ref={lettersBox} style={letters.length || chat.own ? { marginBottom: 20 } : undefined}><GuideLetters home={home} zh={zh} fresh={fresh} items={letters} onOpen={(id) => beacon("chat_letter", id)} />{chat.own && <OwnLetter key={chat.own.body} zh={zh} fresh={Boolean(chat.lines.findLast((l) => l.who === "ai")?.fold)} {...chat.own} onOpen={() => beacon("chat_letter", "own")} />}</div>
      {/* 购物车（2026-12-21 jimmy：“我没有看到购物车呀”）：要一眼认得出是购物车——有名字、有件数，一样一行。 */}
      {(() => {
        const items = busy ? [] : (chat.cart ?? []).filter((x) => !chat.drafts?.some((d) => d.id === x.id));
        return items.length > 0 && (
          <section aria-label={zh ? "购物车" : "Your cart"} style={{ margin: "0 0 20px", border: "2px solid var(--teal)", borderRadius: 16, background: "#fff", overflow: "hidden" }}>
            <header style={{ padding: "8px 14px", background: "var(--teal)", color: "#fff", fontSize: 14, fontWeight: 600 }}>🛒 {zh ? `购物车 · ${items.length} 样` : `Your cart · ${items.length}`}</header>
            {items.map((x, i) => (
              <div key={x.id} style={{ display: "flex", gap: 12, alignItems: "center", padding: "8px 14px", borderTop: i ? "1px solid #e3e9e3" : 0 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <strong style={{ display: "block", fontSize: 15, lineHeight: 1.35 }}>{(zh && x.zh?.title) || x.title}</strong>
                  {/* 手机上说明最多三行、14 号字、颜色加深（2026-12-23/24 手机界面检查：九行占半屏；两行又小又淡读不全）。 */}
                  <span onClick={() => setWide(wide === x.id ? "" : x.id)} style={wide === x.id || items.length === 1 ? { display: "block", fontSize: 14, lineHeight: 1.45, opacity: 0.85 } : { display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden", fontSize: 14, lineHeight: 1.45, opacity: 0.85 }}>{(zh && x.zh?.what) || x.what}</span>
                  {items.length > 1 && ((zh && x.zh?.what) || x.what).length > (zh && x.zh?.what ? 48 : 90) && <button type="button" aria-expanded={wide === x.id} onClick={() => setWide(wide === x.id ? "" : x.id)} style={{ minHeight: 44, minWidth: 60, padding: 0, textAlign: "left", border: 0, background: "none", color: "var(--teal)", fontSize: 14, textDecoration: "underline" }}>{wide === x.id ? (zh ? "收起" : "Less") : (zh ? "看全部" : "More")}</button>}
                </div>
                {x.href ? <a href={withLang(x.href, zh)} target="_blank" rel="noopener" style={{ flex: "none", minHeight: 44, padding: "8px 16px", display: "inline-flex", alignItems: "center", textDecoration: "none", borderRadius: 999, background: "var(--teal)", color: "#fff", fontSize: 14 }}>{zh ? "开始" : "Start"}</a> : <button type="button" onClick={() => say(zh ? `好，加上：${x.zh?.title ?? x.title}` : `Yes, please: ${x.title}`)} style={{ flex: "none", minHeight: 44, padding: "8px 16px", border: 0, borderRadius: 999, background: "var(--teal)", color: "#fff", fontSize: 14 }}>{zh ? "开始" : "Start"}</button>}
              </div>
            ))}
          </section>
        );
      })()}
      {(files.length > 0 || fileNote) && (
        <div className={styles.askChips}>
          {files.map((f, i) => (
            <button key={`${f.name}-${i}`} type="button" aria-label={`Remove ${f.name}`} onClick={() => setFiles(files.filter((_, n) => n !== i))}>
              {f.name} <X size={14} aria-hidden="true" />
            </button>
          ))}
          {fileNote && <p className={styles.askSearchHint}>{fileNote}</p>}
        </div>
      )}
      <script dangerouslySetInnerHTML={{ __html: EARLY }} />
      <form
        className={styles.askSearchBox}
        data-guide=""
        style={{ borderRadius: 28 }}
        onSubmit={(e) => {
          e.preventDefault();
          say(text);
        }}
      >
        <input ref={picker} type="file" accept={ACCEPT} multiple hidden onChange={(e) => { addFiles(e.target.files).finally(() => { e.target.value = ""; }); }} />
        <button type="button" aria-label="Attach a photo or a file" onClick={() => picker.current?.click()} disabled={busy} style={{ padding: 13, background: "transparent", color: "var(--teal)" }}>
          <Paperclip size={20} aria-hidden="true" />
        </button>
        <textarea
          ref={input}
          onPaste={(e) => { if (e.clipboardData.files.length) { e.preventDefault(); addFiles(e.clipboardData.files); } }}
          rows={1}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              say(text);
            }
          }}
          placeholder={mic.listening ? (zh ? "正在听…" : "Listening…") : chat.lines.length ? (zh ? "写消息" : "Message") : "What is going on with your HOA?"}
          data-brain-input=""
          aria-label="Talk to our AI assistant"
          // width 100%：按内容定大小的输入框在手机上会缩成一条窄竖列，一行六七个字（2026-12-24 手机界面检查）。
          style={{ flex: 1, minWidth: 0, width: "100%", border: 0, background: "transparent", font: "inherit", fontSize: 16, padding: "12px 4px", resize: "none", outline: "none", fieldSizing: "content", maxHeight: 180 } as React.CSSProperties}
        />
        {mic.can && (
          <button type="button" aria-label={mic.listening ? "Stop listening" : "Talk instead of typing"} onClick={mic.toggle} disabled={busy} style={{ padding: 13, background: mic.listening ? "#b3261e" : "transparent", color: mic.listening ? "#fff" : "var(--teal)" }}>
            {mic.listening ? <Square size={20} aria-hidden="true" /> : <Mic size={20} aria-hidden="true" />}
          </button>
        )}
        <button type="submit" aria-label="Send" disabled={(ready && !text.trim() && !files.length) || busy} style={{ flex: "none", whiteSpace: "nowrap", ...(ready ? {} : { opacity: 0.6 }) }}>
          {busy ? "…" : <span className={styles.sendText}>{zh ? "发送" : "Send"}</span>} <ArrowRight size={20} aria-hidden="true" />
        </button>
      </form>
      {!chat.lines.length && !busy && (
        <>
          <p className={styles.askSearchHint}>Tell our AI assistant what happened. It listens, explains, and writes the letter for you. Or try one:</p>
          <div className={styles.askChips}>
            {EXAMPLES.map((x) => (
              <button key={x} type="button" onClick={() => say(x)}>{x}</button>
            ))}
          </div>
        </>
      )}
      {chat.lines.length > 0 && !busy && (
        <div className={styles.askGuideLinks}>
          <button type="button" onClick={() => { keep(EMPTY); setFailed(false); }}>{zh ? "重新开始" : "Start over"}</button>
        </div>
      )}
      {chat.hotline && <p className={styles.askUrgent}>Happening right now? Call or text {chat.hotline}. We send the repair company if your community has set that up with us.</p>}
      {failed && <p className={styles.askSearchHint}>Our AI assistant cannot answer right now. What you wrote is still here, so you can try again, or pick a tool from the list below.</p>}
    </div>
  );
}
