"use client";

// 右下角的客服机器人（老板 2026-12-22）：图标是戴着耳机麦克风的机器人头；点开能打字、能说话，什么事都接。
// 界面几乎不放字：说的、答的，就这两样。
import { ArrowUp, Mic, X } from "@/app/stream/icons";
import { useEffect, useRef, useState } from "react";
import styles from "./helper.module.css";
import { canRecord, useVoice, VoiceRow } from "./voice";

/** 耳机麦克风套在机器人头上 */
export function HelperIcon({ size = 28 }: { size?: number }) {
  return (
    <svg
      aria-hidden
      fill="none"
      height={size}
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.75}
      viewBox="0 0 24 24"
      width={size}
    >
      <path d="M4.5 13v-1.5a7.5 7.5 0 0 1 15 0V13" />
      <rect height="5" rx="1.2" width="2.6" x="2.7" y="11.5" />
      <rect height="5" rx="1.2" width="2.6" x="18.7" y="11.5" />
      <path d="M20 16.5c0 2.2-1.8 3.5-4 3.5h-1.5" />
      <circle cx="13.6" cy="20" fill="currentColor" r="1" stroke="none" />
      <rect height="8.5" rx="2.4" width="9" x="7.5" y="8.5" />
      <circle cx="10.4" cy="12.3" fill="currentColor" r="1" stroke="none" />
      <circle cx="13.6" cy="12.3" fill="currentColor" r="1" stroke="none" />
      <path d="M10.5 14.5q1.5 1.1 3 0" />
    </svg>
  );
}

type Said = { role: "user" | "assistant"; content: string };

export function HelperSheet({
  visitor,
  onScreen,
  onClose,
}: {
  visitor: () => string;
  /** 他正看着的那张图 */
  onScreen: string | null;
  onClose: () => void;
}) {
  const [said, setSaid] = useState<Said[]>([]);
  const [words, setWords] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [canListen, setCanListen] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const voice = useVoice({
    visitor,
    onProblem: setProblem,
    onText: (text) =>
      setWords(
        (before) => `${before.trim() ? `${before.trim()} ` : ""}${text}`
      ),
  });
  const talking = voice.state !== "idle";

  useEffect(() => {
    setCanListen(canRecord());
  }, []);
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [said, busy]);

  const send = async () => {
    const text = words.trim();
    if (!text || busy || talking) {
      return;
    }
    const next: Said[] = [...said, { role: "user", content: text }];
    setSaid(next);
    setWords("");
    setProblem("");
    setBusy(true);
    try {
      const res = await fetch("/api/stream/helper", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ visitor: visitor(), said: next, onScreen }),
      });
      const reply = await res.json().catch(() => null);
      if (reply?.text) {
        setSaid([...next, { role: "assistant", content: reply.text }]);
      } else {
        setProblem(
          reply?.full
            ? "That's all for today. Try again tomorrow."
            : "Couldn't answer that. Try again."
        );
      }
    } catch {
      setProblem("Couldn't answer that. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-label="Help" className={styles.sheet} role="dialog">
      <button
        aria-label="Close"
        className={styles.close}
        onClick={onClose}
        type="button"
      >
        <X aria-hidden size={22} />
      </button>
      <div className={styles.list} ref={listRef}>
        {said.map((m, i) => (
          <p
            className={m.role === "user" ? styles.mine : styles.theirs}
            // biome-ignore lint/suspicious/noArrayIndexKey: 只往后加，不换位置
            key={i}
          >
            {m.content}
          </p>
        ))}
        {busy ? (
          <p aria-label="Thinking" className={styles.theirs}>
            …
          </p>
        ) : null}
        {problem ? (
          <p className={styles.problem} role="alert">
            {problem}
          </p>
        ) : null}
      </div>
      <textarea
        aria-label="Ask or tell us anything"
        className={styles.box}
        enterKeyHint="send"
        maxLength={1500}
        onChange={(event) => setWords(event.target.value)}
        onKeyDown={(event) => {
          if (
            event.key === "Enter" &&
            !event.shiftKey &&
            !event.nativeEvent.isComposing
          ) {
            event.preventDefault();
            send();
          } else if (event.key === "Escape") {
            onClose();
          }
        }}
        placeholder={talking ? "Listening…" : "Ask or tell us anything"}
        readOnly={talking}
        rows={2}
        value={words}
      />
      {talking ? (
        <VoiceRow voice={voice} />
      ) : (
        <div className={styles.row}>
          {canListen ? (
            <button
              aria-label="Speak"
              className={styles.round}
              onClick={voice.start}
              type="button"
            >
              <Mic aria-hidden size={22} strokeWidth={1.75} />
            </button>
          ) : null}
          <button
            aria-label="Send"
            className={`${styles.round} ${styles.send}`}
            disabled={!words.trim() || busy}
            onClick={send}
            type="button"
          >
            <ArrowUp aria-hidden size={22} strokeWidth={2.25} />
          </button>
        </div>
      )}
    </section>
  );
}
