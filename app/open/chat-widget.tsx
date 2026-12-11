"use client";

import { Mic, MessageCircle, Send, Square, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

// 网页右下角的聊天框（jimmy 2026-12-10）：打字或按麦克风说话。能出信、能替你打开页面上的功能、能收反馈。
// 说话用浏览器自带的语音识别（Chrome / Edge / Safari 有，Firefox 没有就不显示麦克风）；
// 用语音提问时，回答也读出来（只读一两句，不念整封信）。对话只存在这个标签页里（sessionStorage），不上传保存。

type Action = { type: "open" | "mailto" | "link"; href: string; label: string };
type Msg = { role: "user" | "assistant"; text: string; actions?: Action[] };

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

export function ChatWidget() {
  const [open, setOpen] = useState(false);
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
      }
    } catch {}
    const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
    setCanTalk(Boolean(w.SpeechRecognition || w.webkitSpeechRecognition));
  }, []);

  useEffect(() => {
    try {
      sessionStorage.setItem(KEY, JSON.stringify({ msgs: msgs.slice(-30), contextId }));
    } catch {}
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [msgs, contextId]);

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
        }).then((res) => res.json());
        setContextId(r.contextId);
        setMsgs([...next, { role: "assistant", text: hideForHumans(r.text ?? ""), actions: r.actions ?? [] }]);
        if (byVoice && r.spoken && "speechSynthesis" in window) {
          speechSynthesis.cancel();
          speechSynthesis.speak(new SpeechSynthesisUtterance(r.spoken));
        }
      } catch {
        setMsgs([...next, { role: "assistant", text: "Something went wrong on our side. Please try again." }]);
      } finally {
        setBusy(false);
      }
    },
    [busy, msgs, contextId],
  );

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

  const act = (a: Action) => {
    if (a.type === "open" && a.href.startsWith("/#") && location.pathname === "/") {
      location.hash = a.href.slice(1);
      if (matchMedia("(max-width: 640px)").matches) setOpen(false);
      return;
    }
    if (a.type === "mailto") {
      location.href = a.href;
      return;
    }
    location.href = a.href;
  };

  return (
    <>
      {!open && (
        <button
          type="button"
          aria-label="Chat with FretGone"
          onClick={() => {
            setOpen(true);
            setTimeout(() => inputRef.current?.focus(), 0);
          }}
          className="fixed right-4 bottom-4 z-[60] flex items-center gap-2 rounded-full bg-neutral-900 px-4 py-3 font-medium text-sm text-white shadow-lg"
        >
          <MessageCircle size={18} aria-hidden="true" /> Ask
        </button>
      )}
      {open && (
        <section
          aria-label="Chat with FretGone"
          className="fixed inset-x-0 bottom-0 z-[60] flex max-h-[85dvh] flex-col rounded-t-2xl border bg-white text-neutral-900 shadow-2xl sm:inset-x-auto sm:right-4 sm:bottom-4 sm:h-[560px] sm:w-[380px] sm:rounded-2xl"
        >
          <header className="flex items-center justify-between border-b px-4 py-3">
            <strong className="text-sm">FretGone</strong>
            <button type="button" aria-label="Close chat" onClick={() => setOpen(false)} className="rounded p-1">
              <X size={18} aria-hidden="true" />
            </button>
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
                  {!!m.actions?.length && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {m.actions.map((a) => (
                        <button key={a.href} type="button" onClick={() => act(a)} className="rounded-full border border-neutral-900 px-3 py-1.5 text-xs">
                          {a.label}
                        </button>
                      ))}
                    </div>
                  )}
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
