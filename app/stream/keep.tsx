"use client";

// 不登录，但认得你：底下滑出的那一条，和换了手机以后的选图题。规矩见 lib/stream/person/README.md。
// 一句话，两个按钮。字宁可多几个，也要让不常上网的人一读就懂（老板 2026-12-20）。
import {
  platformAuthenticatorIsAvailable,
  startAuthentication,
  startRegistration,
} from "@simplewebauthn/browser";
import { useEffect, useRef, useState } from "react";
import styles from "./keep.module.css";
import type { Scene } from "./scene";

export type Kept = { likes: string[]; scenes: Scene[] };
export type Found = { visitor: string; kept: Kept };
export type KeepAsk = "likes" | "pictures" | "back";

const TITLES: Record<KeepAsk, string> = {
  likes: "Keep your likes if you change devices.",
  pictures: "Keep your pictures if you change devices.",
  back: "Used this site before?",
};

/** 他的设备上管这个叫什么。不是苹果的就用说得明白的大白话。 */
export function faceName() {
  const ua = navigator.userAgent;
  if (/iPhone|iPad/.test(ua) || (/Mac/.test(ua) && navigator.maxTouchPoints > 1)) {
    return "Face ID";
  }
  return /Mac/.test(ua) ? "Touch ID" : "fingerprint or face unlock";
}

export function deviceLook() {
  const { width, height } = window.screen;
  return {
    model:
      navigator.userAgent.match(
        /iPhone|iPad|Android [\d.]+; [^;)]+|Macintosh|Windows|CrOS|Linux/
      )?.[0] ?? null,
    screen: `${Math.min(width, height)}x${Math.max(width, height)}@${window.devicePixelRatio}`,
    lang: navigator.language,
    tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
  };
}

async function post(path: string, body: object) {
  const res = await fetch(`/api/stream/${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  return await res.json();
}

/** 打开网站时问服务器：我是谁。答不上来就照旧。 */
export async function whoAmI(
  visitor: string,
  fresh: boolean
): Promise<{ visitor: string; kept?: Kept; ask?: boolean } | null> {
  const reply = await post("me", { visitor, fresh, look: deviceLook() }).catch(
    () => null
  );
  return reply?.visitor ? reply : null;
}

/** 这台手机能不能用脸或指纹。不能就不出那一条。 */
export const canUseFace = () =>
  platformAuthenticatorIsAvailable().catch(() => false);

export function KeepBar({
  ask,
  visitor,
  onDone,
  onFound,
  onQuiz,
}: {
  ask: KeepAsk;
  visitor: () => string;
  /** 收起来；有话就告诉他 */
  onDone: (say?: string) => void;
  onFound: (found: Found) => void;
  onQuiz: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [face, setFace] = useState("");
  useEffect(() => setFace(faceName()), []);
  // 口令先要好：点下去立刻就能弹出苹果的框。中间隔着网络，Safari 会当成不是他点的。
  const optionsRef = useRef<Promise<unknown> | null>(null);
  const step = ask === "back" ? "open-options" : "save-options";
  useEffect(() => {
    optionsRef.current = post("passkey", { visitor: visitor(), step });
    optionsRef.current.catch(() => null);
  }, [step, visitor]);
  const useFace = async () => {
    setBusy(true);
    try {
      const me = visitor();
      if (ask === "back") {
        const optionsJSON = (await optionsRef.current) as Parameters<
          typeof startAuthentication
        >[0]["optionsJSON"];
        const response = await startAuthentication({ optionsJSON });
        const reply = await post("passkey", {
          visitor: me,
          step: "open",
          response,
        });
        if (reply.ok) {
          onFound(reply);
          return;
        }
        onDone("We couldn't find anything for you.");
        return;
      }
      const optionsJSON = (await optionsRef.current) as Parameters<
        typeof startRegistration
      >[0]["optionsJSON"];
      const response = await startRegistration({ optionsJSON });
      const { ok } = await post("passkey", {
        visitor: me,
        step: "save",
        response,
      });
      onDone(ok ? "Saved" : "That didn't work.");
    } catch {
      // 他自己取消了，或者手机没成：条子留着，还能选另一个。
      setBusy(false);
      // 口令只能用一次，再点要新的。
      optionsRef.current = post("passkey", { visitor: visitor(), step });
      optionsRef.current.catch(() => null);
    }
  };
  return (
    <section aria-label={TITLES[ask]} className={styles.bar}>
      <p>{TITLES[ask]}</p>
      <div>
        <button
          disabled={busy}
          onClick={useFace}
          type="button"
        >
          Use {face || "Face ID"}
        </button>
        <button
          disabled={busy}
          onClick={() =>
            ask === "back"
              ? onQuiz()
              : onDone("OK. We'll only ask if you change devices.")
          }
          type="button"
        >
          {ask === "back"
            ? "Answer a few questions"
            : "Answer questions when I'm back"}
        </button>
      </div>
    </section>
  );
}

type Quiz = {
  id: string;
  rounds: {
    ask: "liked" | "seen";
    pictures: { id: string; src: string }[];
  }[];
};
const PICK = 3;

/** 两轮，每轮 9 张里挑 3 张。挑满就到下一轮，两轮完了一起判。 */
export function KeepQuiz({
  visitor,
  onClose,
  onFound,
}: {
  visitor: () => string;
  onClose: (say?: string) => void;
  onFound: (found: Found) => void;
}) {
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [round, setRound] = useState(0);
  const [picks, setPicks] = useState<string[][]>([[], []]);
  const [note, setNote] = useState("");
  useEffect(() => {
    let live = true;
    post("quiz", { visitor: visitor(), look: deviceLook() })
      .catch(() => null)
      .then((reply) => {
        if (!live) {
          return;
        }
        if (reply?.quiz) {
          setQuiz(reply.quiz);
        } else {
          onClose("We don't have enough to ask you about yet.");
        }
      });
    return () => {
      live = false;
    };
  }, [visitor, onClose]);

  const send = async (all: string[][]) => {
    const reply = await post("quiz", {
      visitor: visitor(),
      look: deviceLook(),
      quiz: quiz?.id,
      picks: all,
    }).catch(() => null);
    if (reply?.ok) {
      onFound(reply);
    } else if (reply?.again) {
      setNote("Not quite. Try again.");
      setPicks([[], []]);
      setRound(0);
    } else {
      onClose("That didn't match. You can try again tomorrow.");
    }
  };
  const pick = (id: string) => {
    if (picks[round].length >= PICK && !picks[round].includes(id)) {
      return;
    }
    const mine = picks[round].includes(id)
      ? picks[round].filter((p) => p !== id)
      : [...picks[round], id];
    const all = picks.map((p, i) => (i === round ? mine : p));
    setNote("");
    setPicks(all);
    if (mine.length === PICK) {
      // 让他看见第三张选上了，再翻过去。
      window.setTimeout(() => {
        if (round === 0) {
          setRound(1);
        } else {
          send(all);
        }
      }, 350);
    }
  };
  const now = quiz?.rounds[round];
  return (
    <section aria-label="Find your pictures" className={styles.quiz}>
      <h2>
        {now?.ask === "seen"
          ? "Pick the 3 you looked at longest"
          : "Pick the 3 you liked or made"}
      </h2>
      <p role="status">{note || `${round + 1} of 2`}</p>
      <ul>
        {now?.pictures.map(({ id, src }) => (
          <li key={id}>
            <button
              aria-label="Picture"
              aria-pressed={picks[round].includes(id)}
              onClick={() => pick(id)}
              type="button"
            >
              {/* biome-ignore lint/performance/noImgElement: 小图直接从文件托管拿 */}
              <img alt="" src={src} />
            </button>
          </li>
        ))}
      </ul>
      <button className={styles.skip} onClick={() => onClose()} type="button">
        Skip
      </button>
    </section>
  );
}
