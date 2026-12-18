"use client";

import { Maximize2, Mic, MessageCircle, Send, Square, Volume2, VolumeX, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

// 网页右下角的聊天框（jimmy 2026-12-10）：打字或按麦克风说话。能出信、能替你打开页面上的功能、能收反馈。
// 说话用浏览器自带的语音识别（Chrome / Edge / Safari 有，Firefox 没有就不显示麦克风）；
// 声音：不会自己开口。用户按过麦克风说话，之后的回答才读出来（只读一两句）；标题栏的喇叭可以随时关掉或打开。
// 聊着聊着操作页面：回答带 go 时，页面自己打开对应功能或信件页，聊天框同时缩成右下角一条（只留最新一句），
// 眼睛看页面，不用同时盯两块文字。对话只存在这个标签页里（sessionStorage），翻页也接得上，不上传保存。

type Action = { type: "open" | "mailto" | "link"; href: string; label: string };
type Msg = { role: "user" | "assistant"; text: string; short?: string; actions?: Action[] };
type Reply = { text?: string; spoken?: string; actions?: Action[]; go?: Action; fill?: { feature: string; values: Record<string, string> }; contextId?: string };

type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
};

const KEY = "fg-chat";
// 回答里给 AI 用的长链接行，人看有按钮就够了
const hideForHumans = (t: string) =>
  t
    .split("\n")
    .filter((l) => !/^(Send it in one tap|Or open it on the web): /.test(l))
    .join("\n");

export function ChatWidget({ hideLauncher = false }: { hideLauncher?: boolean }) {
  // closed：只有 Ask 按钮；mini：右下角一条（最新一句 + 麦克风）；open：完整聊天框
  const [view, setView] = useState<"closed" | "mini" | "open">("closed");
  const open = view === "open";
  const setOpen = (v: boolean) => setView(v ? "open" : "closed");
  const [voice, setVoice] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [contextId, setContextId] = useState<string | undefined>();
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [canTalk, setCanTalk] = useState(false);
  const rec = useRef<Recognition | null>(null);
  const spokenTurn = useRef(false);
  const list = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(KEY) ?? "null");
      if (saved?.msgs) {
        setMsgs(saved.msgs);
        setContextId(saved.contextId);
        setVoice(Boolean(saved.voice));
        if (saved.view === "mini" || saved.view === "open") setView(saved.view);
      }
    } catch {}
    const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
    setCanTalk(Boolean(w.SpeechRecognition || w.webkitSpeechRecognition));
  }, []);

  useEffect(() => {
    try {
      sessionStorage.setItem(KEY, JSON.stringify({ msgs: msgs.slice(-30), contextId, voice, view }));
    } catch {}
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [msgs, contextId, voice, view]);

  // 读出一句；读完（或最多 6 秒）再做下一步，免得翻页把话截断
  const say = (text: string | undefined, then?: () => void) => {
    if (!text || !("speechSynthesis" in window)) return then?.();
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = navigator.language || "en-US";
    let done = false;
    const next = () => {
      if (done) return;
      done = true;
      then?.();
    };
    u.onend = next;
    u.onerror = next;
    speechSynthesis.speak(u);
    if (then) setTimeout(next, 6000);
  };

  // 聊天里的"自动操作页面"：首页的功能直接切锚点打开；别的页面就翻过去。聊天框缩成一条。
  const perform = (a: Action) => {
    if (a.type === "mailto") {
      location.href = a.href;
      return;
    }
    if (a.href.startsWith("/#") && location.pathname === "/") {
      setView("mini");
      if (location.hash === a.href.slice(1)) location.hash = "";
      location.hash = a.href.slice(1);
      return;
    }
    if (location.pathname + location.search + location.hash === a.href) return setView("mini");
    setView("mini");
    try {
      sessionStorage.setItem(KEY, JSON.stringify({ msgs: msgsRef.current.slice(-30), contextId: ctxRef.current, voice: voiceRef.current, view: "mini" }));
    } catch {}
    location.assign(a.href);
  };
  const msgsRef = useRef(msgs);
  const ctxRef = useRef(contextId);
  const voiceRef = useRef(voice);
  msgsRef.current = msgs;
  ctxRef.current = contextId;
  voiceRef.current = voice;

  const send = useCallback(
    async (raw: string, byVoice = false) => {
      const text = raw.trim();
      if (!text || busy) return;
      setInput("");
      const next: Msg[] = [...msgs, { role: "user", text }];
      setMsgs(next);
      setBusy(true);
      try {
        const r = await fetch("/api/open/chat", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ text, contextId, page: location.pathname + location.hash, history: msgs.slice(-8).map(({ role, text }) => ({ role, text })) }),
        }).then((res) => res.json() as Promise<Reply>);
        const all: Msg[] = [...next, { role: "assistant", text: hideForHumans(r.text ?? ""), short: r.spoken, actions: (r.actions ?? []).filter((a) => !r.go || a.href !== r.go.href) }];
        setContextId(r.contextId);
        setMsgs(all);
        msgsRef.current = all;
        ctxRef.current = r.contextId;
        const speak = byVoice || voiceRef.current;
        if (byVoice && !voiceRef.current) {
          setVoice(true);
          voiceRef.current = true;
        }
        const go = r.go;
        // 聊天里问清的答案先交给功能页（页面在就直接填；跨页的话存一份，页面一打开就取），再打开页面。
        if (r.fill) {
          try {
            sessionStorage.setItem(`fg-prefill:${r.fill.feature}`, JSON.stringify(r.fill.values));
          } catch {}
          window.dispatchEvent(new CustomEvent("fg-prefill", { detail: r.fill }));
        }
        if (go) {
          if (speak) say(r.spoken, () => perform(go));
          else perform(go);
        } else if (speak) say(r.spoken);
      } catch {
        setMsgs([...next, { role: "assistant", text: "Something went wrong on our side. Please try again." }]);
      } finally {
        setBusy(false);
      }
    },
    [busy, msgs, contextId],
  );

  // 首页搜索框（ask-search.tsx）发来的问题：展开聊天框并直接回答。
  const sendRef = useRef(send);
  sendRef.current = send;
  useEffect(() => {
    const onAsk = (e: Event) => {
      const q = (e as CustomEvent<{ text?: string }>).detail?.text;
      setView("open");
      if (q) setTimeout(() => sendRef.current(q), 0);
    };
    window.addEventListener("fg-ask", onAsk);
    return () => window.removeEventListener("fg-ask", onAsk);
  }, []);

  const talk = () => {
    if (listening) {
      rec.current?.stop();
      return;
    }
    const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) return;
    const r = new Ctor();
    r.lang = navigator.language || "en-US";
    r.interimResults = true;
    r.continuous = false;
    let heard = "";
    r.onresult = (e) => {
      heard = Array.from(e.results)
        .map((x) => x[0].transcript)
        .join(" ");
      setInput(heard);
    };
    r.onend = () => {
      setListening(false);
      spokenTurn.current = true;
      if (heard.trim()) send(heard, true);
    };
    r.onerror = () => setListening(false);
    rec.current = r;
    setListening(true);
    r.start();
  };

  const last = [...msgs].reverse().find((m) => m.role === "assistant");

  return (
    <>
      {view === "mini" && (
        <div className="fixed right-4 bottom-4 z-[110] flex max-w-[calc(100vw-2rem)] items-center gap-2 rounded-3xl bg-neutral-900 py-1.5 pr-1.5 pl-4 text-sm text-white shadow-lg sm:max-w-[380px]">
          <button type="button" onClick={() => setOpen(true)} aria-label="Open chat" className="flex min-w-0 items-center gap-2 text-left">
            <MessageCircle size={16} aria-hidden="true" className="shrink-0" />
            <span className="line-clamp-2">{busy ? "…" : listening ? "Listening…" : (last?.short || last?.text || "Ask")}</span>
          </button>
          {canTalk && (
            <button type="button" aria-label={listening ? "Stop listening" : "Talk"} onClick={talk} className={`shrink-0 rounded-full p-2 ${listening ? "bg-red-600" : "bg-white/15"}`}>
              {listening ? <Square size={16} aria-hidden="true" /> : <Mic size={16} aria-hidden="true" />}
            </button>
          )}
          <button type="button" aria-label="Expand chat" onClick={() => setOpen(true)} className="shrink-0 rounded-full bg-white/15 p-2">
            <Maximize2 size={16} aria-hidden="true" />
          </button>
        </div>
      )}
      {view === "closed" && !hideLauncher && (
        <button
          type="button"
          aria-label="Chat with FretGone"
          onClick={() => {
            setOpen(true);
            setTimeout(() => inputRef.current?.focus(), 0);
          }}
          className="fixed right-4 bottom-4 z-[110] flex items-center gap-2 rounded-full bg-neutral-900 px-4 py-3 font-medium text-sm text-white shadow-lg"
        >
          <MessageCircle size={18} aria-hidden="true" /> Ask
        </button>
      )}
      {open && (
        <section
          aria-label="Chat with FretGone"
          className="fixed inset-x-0 bottom-0 z-[110] flex max-h-[85dvh] flex-col rounded-t-2xl border bg-white text-neutral-900 shadow-2xl sm:inset-x-auto sm:right-4 sm:bottom-4 sm:h-[560px] sm:w-[380px] sm:rounded-2xl"
        >
          <header className="flex items-center justify-between border-b px-4 py-3">
            <strong className="text-sm">FretGone</strong>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label={voice ? "Stop reading answers aloud" : "Read answers aloud"}
                aria-pressed={voice}
                onClick={() => {
                  if (voice && "speechSynthesis" in window) speechSynthesis.cancel();
                  setVoice(!voice);
                }}
                className="rounded p-1"
              >
                {voice ? <Volume2 size={18} aria-hidden="true" /> : <VolumeX size={18} aria-hidden="true" />}
              </button>
              <button type="button" aria-label="Close chat" onClick={() => setOpen(false)} className="rounded p-1">
                <X size={18} aria-hidden="true" />
              </button>
            </div>
          </header>
          <div ref={list} className="flex-1 space-y-3 overflow-y-auto px-4 py-3 text-sm">
            {!msgs.length && (
              <p className="text-neutral-600">
                Tell me what happened with your HOA, ask me to open any tool, or leave feedback. You can type or tap the mic and talk.
              </p>
            )}
            {msgs.map((m, i) => (
              <div key={`${i}-${m.role}`} className={m.role === "user" ? "flex justify-end" : ""}>
                <div className={m.role === "user" ? "max-w-[85%] rounded-2xl bg-neutral-900 px-3 py-2 text-white" : "max-w-full"}>
                  <p className="max-h-72 overflow-y-auto whitespace-pre-wrap break-words">{m.text}</p>
                </div>
              </div>
            ))}
            {busy && <p className="text-neutral-500">…</p>}
          </div>
          <form
            className="flex items-end gap-2 border-t p-3"
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
          >
            <textarea
              ref={inputRef}
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send(input);
                }
              }}
              placeholder={listening ? "Listening…" : "Type a message"}
              aria-label="Message"
              className="max-h-28 min-h-10 flex-1 resize-none rounded-xl border px-3 py-2 text-base sm:text-sm"
            />
            {canTalk && (
              <button
                type="button"
                aria-label={listening ? "Stop listening" : "Talk"}
                onClick={talk}
                className={`rounded-full p-2.5 ${listening ? "bg-red-600 text-white" : "border"}`}
              >
                {listening ? <Square size={18} aria-hidden="true" /> : <Mic size={18} aria-hidden="true" />}
              </button>
            )}
            <button type="submit" aria-label="Send" disabled={busy || !input.trim()} className="rounded-full bg-neutral-900 p-2.5 text-white disabled:opacity-40">
              <Send size={18} aria-hidden="true" />
            </button>
          </form>
        </section>
      )}
    </>
  );
}
