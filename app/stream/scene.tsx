"use client";

// 场记板：点一下，图的下半截暗下来，话直接写在图上，打字或说话都行；说完收成右上角一个小圆圈，转着等图画好。
// 画好的就一直摆在那里，只有他自己看得到，想看随时点开。
// 点开以后，一边看一边有三个按钮：下载、发布到公共池、关掉回到刚才那张（老板 2026-12-17）。
import { ArrowUp, Check, Download, Globe, Mic, Square, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import styles from "./scene.module.css";

const KEY = "wl-stream-scenes";
/** 最多记住这么多张 */
const KEPT = 200;
const POLL_MS = 3000;
/** 一张图最多等这么久，还没消息就当没画成 */
const GIVE_UP_MS = 12 * 60_000;
/** 服务器还不认得它：多半是话还没听完，等这么久再放弃 */
const UNKNOWN_MS = 90_000;
/** 画不了的那句话摆多久 */
const NOTE_MS = 9000;

export type Scene = {
  id: string;
  source: string | null;
  words: string;
  at: number;
  state: "drawing" | "ready" | "declined";
  say?: string;
  /** 画好后的图片地址 */
  src?: string;
  /** 已经发布到公共池 */
  published?: boolean;
  /** 刚画好，还没点开看过 */
  fresh?: boolean;
};

const FAILED = "That one didn't come out. Tap to try again.";
const DECLINED = "That one couldn't be drawn. Tap to say it another way.";
const FULL = "You've made a lot today. There's room for more tomorrow.";

function load(): Scene[] {
  try {
    const raw = JSON.parse(window.localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(raw)
      ? raw.filter((s) => s?.id && s.state !== "declined")
      : [];
  } catch {
    return [];
  }
}

/** 一次请求最多干等这么久，没动静就再发一个，谁先到用谁 */
const STALL_MS = 2500;
const TRIES = 6;

/**
 * 把自己做的那张图真的下载到手机里，返回能用的地址。
 * 刚画好的图，文件托管第一次给它时偶尔会卡上十来秒（2026-12-15 实测），所以不死等一个请求。
 */
export function loadPicture({
  id,
  src,
}: Pick<Scene, "id" | "src">): Promise<string | null> {
  return new Promise((resolve) => {
    let sent = 0;
    let failed = 0;
    let timer = 0;
    const next = () => {
      window.clearTimeout(timer);
      if (sent >= TRIES) {
        return;
      }
      const url =
        sent === 0 && src ? src : `/api/stream/img/${id}?retry=${sent}`;
      sent += 1;
      const image = new Image();
      image.onload = () => {
        window.clearTimeout(timer);
        sent = TRIES;
        resolve(url);
      };
      image.onerror = () => {
        failed += 1;
        if (failed >= TRIES) {
          resolve(null);
        }
      };
      image.src = url;
      timer = window.setTimeout(next, STALL_MS);
    };
    next();
  });
}

/** 正在画和画好的那些：记在浏览器里，刷新页面还在。 */
export function useScenes(visitor: () => string) {
  const [scenes, setScenes] = useState<Scene[]>([]);
  const loadedRef = useRef(false);
  /** 图正在下载的那些 */
  const arrivingRef = useRef(new Set<string>());

  useEffect(() => {
    setScenes(load());
    loadedRef.current = true;
  }, []);
  useEffect(() => {
    if (!loadedRef.current) {
      return;
    }
    try {
      window.localStorage.setItem(KEY, JSON.stringify(scenes.slice(-KEPT)));
    } catch {
      // 隐私模式写不进去：这次打开期间照样有效。
    }
  }, [scenes]);

  const update = useCallback((id: string, change: Partial<Scene>) => {
    setScenes((all) => all.map((s) => (s.id === id ? { ...s, ...change } : s)));
  }, []);
  const remove = useCallback((id: string) => {
    setScenes((all) =>
      all.some((s) => s.id === id) ? all.filter((s) => s.id !== id) : all
    );
  }, []);

  const say = useCallback(
    async (words: string, source: string | null) => {
      const id = crypto.randomUUID();
      setScenes((all) => [
        ...all,
        { id, source, words, at: Date.now(), state: "drawing" },
      ]);
      try {
        const res = await fetch("/api/stream/scene", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ visitor: visitor(), id, source, words }),
        });
        const reply = (await res.json()) as { state?: string; say?: string };
        if (reply.state === "declined") {
          update(id, { state: "declined", say: reply.say || DECLINED });
        } else if (reply.state === "full") {
          update(id, { state: "declined", say: FULL });
        } else if (reply.state !== "drawing") {
          update(id, { state: "declined", say: FAILED });
        }
      } catch {
        update(id, { state: "declined", say: FAILED });
      }
    },
    [visitor, update]
  );

  // 有在画的才去问，画完就停。
  const drawing = scenes
    .filter((s) => s.state === "drawing")
    .map((s) => s.id)
    .join(",");
  useEffect(() => {
    if (!drawing) {
      return;
    }
    const timer = window.setInterval(async () => {
      if (document.visibilityState !== "visible") {
        return;
      }
      const ids = drawing.split(",").slice(-20);
      const res = await fetch(
        `/api/stream/scene?visitor=${visitor()}&ids=${ids.join(",")}`
      ).catch(() => null);
      if (!res?.ok) {
        return;
      }
      const { scenes: found } = (await res.json()) as {
        scenes: { id: string; state: string; src?: string }[];
      };
      const states = new Map(found.map((s) => [s.id, s]));
      setScenes((all) =>
        all.map((s) => {
          if (s.state !== "drawing" || !ids.includes(s.id)) {
            return s;
          }
          const { state, src } = states.get(s.id) ?? {};
          const age = Date.now() - s.at;
          if (state === "ready") {
            // 先把图下载到手机里，圆圈才算画好：点下去马上能看。
            if (!arrivingRef.current.has(s.id)) {
              arrivingRef.current.add(s.id);
              loadPicture({ id: s.id, src }).then((url) =>
                update(s.id, { state: "ready", src: url ?? src, fresh: true })
              );
            }
            return s;
          }
          return state === "failed" ||
            age > GIVE_UP_MS ||
            (!state && age > UNKNOWN_MS)
            ? { ...s, state: "declined" as const, say: FAILED }
            : s;
        })
      );
    }, POLL_MS);
    return () => window.clearInterval(timer);
  }, [drawing, visitor, update]);

  /** 发布 / 收回。返回要告诉他的那句话。 */
  const publish = useCallback(
    async (id: string, on: boolean): Promise<string> => {
      try {
        const res = await fetch("/api/stream/scene", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ visitor: visitor(), publish: id, on }),
        });
        const reply = (await res.json()) as { state?: string; say?: string };
        if (reply.state === "published" || reply.state === "private") {
          update(id, { published: reply.state === "published" });
          return reply.state === "published"
            ? "Published. Other people can now see this picture."
            : "Taken back.";
        }
        if (reply.state === "declined") {
          return "This picture can't be published. You can still keep and download it.";
        }
      } catch {
        // 下面一起说没成
      }
      return "That didn't go through. Please try again.";
    },
    [visitor, update]
  );

  const seen = useCallback(
    (id: string) => update(id, { fresh: false }),
    [update]
  );

  return { scenes, say, remove, publish, seen };
}

/** 画不了的：圆圈旁边轻轻冒一句，过一会儿自己散掉；点它就带着原话回到小框。 */
function Note({
  scene,
  onRetry,
  onGone,
}: {
  scene: Scene;
  onRetry: (scene: Scene) => void;
  onGone: (id: string) => void;
}) {
  useEffect(() => {
    const timer = window.setTimeout(() => onGone(scene.id), NOTE_MS);
    return () => window.clearTimeout(timer);
  }, [scene.id, onGone]);
  return (
    <button
      className={styles.note}
      onClick={() => onRetry(scene)}
      type="button"
    >
      {scene.say}
    </button>
  );
}

/** 多过这么多个，左边就渐渐淡出去 */
const DOTS_SHOWN = 6;

export function SceneDots({
  scenes,
  current,
  onOpen,
  onRetry,
  onGone,
}: {
  scenes: Scene[];
  /** 眼前正在看的这张，是自己做的哪一张 */
  current: string | null;
  onOpen: (scene: Scene) => Promise<void>;
  onRetry: (scene: Scene) => void;
  onGone: (id: string) => void;
}) {
  const rowRef = useRef<HTMLDivElement>(null);
  /** 点了、图还在路上的那个：马上转起来，让他知道点到了 */
  const [opening, setOpening] = useState<string | null>(null);
  // 多了就横着划；新来的在最右边，总能看见。
  useEffect(() => {
    if (scenes.length > 0) {
      rowRef.current?.scrollTo({ left: rowRef.current.scrollWidth });
    }
  }, [scenes.length]);
  return (
    <div aria-live="polite" className={styles.corner}>
      <div
        className={`${styles.dots} ${scenes.length > DOTS_SHOWN ? styles.many : ""}`}
        ref={rowRef}
      >
        {scenes.map((scene) => (
          <button
            aria-label={
              scene.state === "ready"
                ? `Open your picture: ${scene.words}`
                : scene.state === "drawing"
                  ? `Drawing: ${scene.words}`
                  : "Say it another way"
            }
            aria-current={scene.id === current ? "true" : undefined}
            className={[
              styles.dot,
              styles[opening === scene.id ? "drawing" : scene.state],
              scene.fresh ? styles.fresh : "",
              scene.id === current ? styles.current : "",
            ].join(" ")}
            disabled={scene.state === "drawing"}
            key={scene.id}
            onClick={() => {
              if (scene.state !== "ready") {
                onRetry(scene);
                return;
              }
              setOpening(scene.id);
              onOpen(scene).finally(() => setOpening(null));
            }}
            type="button"
          />
        ))}
      </div>
      {scenes
        .filter((s) => s.state === "declined")
        .slice(-1)
        .map((scene) => (
          <Note
            key={scene.id}
            onGone={onGone}
            onRetry={onRetry}
            scene={scene}
          />
        ))}
    </div>
  );
}

/** 看自己做的那张时，图下面的三个按钮：下载、发布、关掉。 */
export function SceneBar({
  scene,
  onDownload,
  onPublish,
  onClose,
}: {
  scene: Scene;
  onDownload: () => Promise<void>;
  onPublish: (on: boolean) => Promise<void>;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState<"download" | "publish" | null>(null);
  const run = (what: "download" | "publish", job: () => Promise<void>) => {
    setBusy(what);
    job().finally(() => setBusy(null));
  };
  const publishLabel = scene.published ? "Published" : "Publish";
  return (
    <div aria-label="Your picture" className={styles.bar} role="toolbar">
      <button
        disabled={busy === "download"}
        onClick={() => run("download", onDownload)}
        type="button"
      >
        <Download aria-hidden size={18} /> Download
      </button>
      <button
        aria-pressed={Boolean(scene.published)}
        className={styles.publish}
        disabled={busy === "publish"}
        onClick={() => run("publish", () => onPublish(!scene.published))}
        title={
          scene.published
            ? "Other people can see this. Tap to take it back."
            : "Let other people see this picture"
        }
        type="button"
      >
        {scene.published ? (
          <Check aria-hidden size={18} />
        ) : (
          <Globe aria-hidden size={18} />
        )}{" "}
        {busy === "publish" ? "One moment…" : publishLabel}
      </button>
      <button onClick={onClose} type="button">
        <X aria-hidden size={18} /> Close
      </button>
    </div>
  );
}

/** 小场记板从按钮的位置缩着飞进右上角。 */
function fly(from: DOMRect) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return;
  }
  const el = document.createElement("div");
  el.className = styles.flying;
  el.style.left = `${from.left + from.width / 2 - 11}px`;
  el.style.top = `${from.top + from.height / 2 - 11}px`;
  document.body.append(el);
  const dx = window.innerWidth - 28 - (from.left + from.width / 2);
  const dy = 34 - (from.top + from.height / 2);
  el.animate(
    [
      { transform: "translate(0, 0) scale(2)", opacity: 1 },
      {
        transform: `translate(${dx * 0.35}px, ${dy * 0.7}px) scale(1.1)`,
        opacity: 1,
        offset: 0.55,
      },
      { transform: `translate(${dx}px, ${dy}px) scale(1)`, opacity: 0.6 },
    ],
    { duration: 520, easing: "cubic-bezier(0.5, 0, 0.2, 1)" }
  ).onfinish = () => el.remove();
}

type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult:
    | ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void)
    | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

function recognizer(): (new () => Recognition) | undefined {
  const w = window as unknown as Record<
    string,
    (new () => Recognition) | undefined
  >;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

/** 整个页面只建一个识别器，反复用：每次新建，手机浏览器就可能再问一次要不要开麦克风。 */
let ears: Recognition | null = null;

export function SceneSheet({
  initialWords,
  onSay,
  onClose,
  onUnsave,
}: {
  initialWords: string;
  onSay: (words: string) => void;
  onClose: () => void;
  onUnsave: () => void;
}) {
  const [words, setWords] = useState(initialWords);
  const [listening, setListening] = useState(false);
  const [canListen, setCanListen] = useState(false);
  const [problem, setProblem] = useState("");
  const boxRef = useRef<HTMLTextAreaElement>(null);
  const sheetRef = useRef<HTMLElement>(null);
  const sendRef = useRef<HTMLButtonElement>(null);
  const heardRef = useRef<Recognition | null>(null);

  useEffect(() => {
    setCanListen(Boolean(recognizer()));
    // 电脑上直接就能打字；手机上不自动弹键盘，免得挡住图。
    if (window.matchMedia("(pointer: fine)").matches) {
      boxRef.current?.focus();
    }
    // 手机键盘弹出来时，把小框顶到键盘上面。
    const view = window.visualViewport;
    const lift = () => {
      const covered = view
        ? Math.max(0, window.innerHeight - view.height - view.offsetTop)
        : 0;
      sheetRef.current?.style.setProperty("--keyboard", `${covered}px`);
    };
    view?.addEventListener("resize", lift);
    view?.addEventListener("scroll", lift);
    return () => {
      view?.removeEventListener("resize", lift);
      view?.removeEventListener("scroll", lift);
      heardRef.current?.abort();
    };
  }, []);

  const listen = () => {
    if (listening) {
      heardRef.current?.stop();
      return;
    }
    const Recognizer = recognizer();
    if (!Recognizer) {
      return;
    }
    ears ??= new Recognizer();
    const r = ears;
    const before = words.trim() ? `${words.trim()} ` : "";
    r.lang = navigator.language || "en-US";
    r.continuous = true;
    r.interimResults = true;
    r.onresult = (event) => {
      setWords(
        before +
          Array.from(event.results)
            .map((result) => result[0].transcript)
            .join("")
      );
    };
    r.onerror = (event) => {
      if (event.error === "not-allowed") {
        setProblem(
          "The microphone is off for this site. You can type instead."
        );
      } else if (event.error !== "aborted" && event.error !== "no-speech") {
        setProblem("Couldn't hear that. You can type instead.");
      }
    };
    r.onend = () => setListening(false);
    heardRef.current = r;
    setProblem("");
    try {
      r.start();
      setListening(true);
    } catch {
      setListening(false);
    }
  };

  const send = () => {
    const said = words.trim();
    if (!said) {
      return;
    }
    heardRef.current?.abort();
    if (sendRef.current) {
      fly(sendRef.current.getBoundingClientRect());
    }
    onSay(said);
  };

  return (
    <section
      aria-label="Say what you'd like to see"
      className={styles.say}
      ref={sheetRef}
    >
      <textarea
        aria-label="What you'd like to see"
        className={styles.box}
        enterKeyHint="send"
        maxLength={600}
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
        placeholder={
          listening
            ? "Listening…"
            : "Change this picture, or describe a new one"
        }
        ref={boxRef}
        rows={2}
        value={words}
      />
      <div className={styles.row}>
        <p className={styles.kept} role="status">
          {problem || (
            <>
              Saved
              <button
                aria-label="Remove from saved"
                onClick={onUnsave}
                type="button"
              >
                Remove
              </button>
            </>
          )}
        </p>
        {canListen ? (
          <button
            aria-label={listening ? "Stop listening" : "Speak"}
            aria-pressed={listening}
            className={`${styles.round} ${listening ? styles.listening : ""}`}
            onClick={listen}
            type="button"
          >
            {listening ? (
              <Square aria-hidden fill="currentColor" size={15} />
            ) : (
              <Mic aria-hidden size={22} strokeWidth={1.75} />
            )}
          </button>
        ) : null}
        <button
          aria-label="Make it"
          className={`${styles.round} ${styles.send}`}
          disabled={!words.trim()}
          onClick={send}
          ref={sendRef}
          type="button"
        >
          <ArrowUp aria-hidden size={22} strokeWidth={2.25} />
        </button>
      </div>
    </section>
  );
}
