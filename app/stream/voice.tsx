"use client";

// 说话变成字，照 ChatGPT 的样子：点麦克风，声波跟着声音动；✓ 说完，✕ 不要了。
// 说完才转成字，放进输入框，人还能改。
import { Check, LoaderCircle, X } from "@/app/stream/icons";
import { useCallback, useEffect, useRef, useState } from "react";
import styles from "./scene.module.css";

/** 最长说两分钟，到了自动收 */
const LONGEST_MS = 120_000;
/** 声波有几根 */
const BARS = 36;

type Take = {
  stream: MediaStream;
  recorder: MediaRecorder;
  context: AudioContext | null;
  chunks: Blob[];
  timer: number;
  frame: number;
  kept: boolean;
};

export const canRecord = () =>
  typeof MediaRecorder !== "undefined" &&
  Boolean(navigator.mediaDevices?.getUserMedia);

export function useVoice({
  visitor,
  onText,
  onProblem,
}: {
  visitor: () => string;
  onText: (text: string) => void;
  onProblem: (say: string) => void;
}) {
  const [state, setState] = useState<"idle" | "recording" | "writing">("idle");
  const takeRef = useRef<Take | null>(null);
  const waveRef = useRef<HTMLDivElement | null>(null);
  /** 他关掉了、或者又开了一次：之前那次的结果不要了 */
  const turnRef = useRef(0);

  const release = useCallback(() => {
    const take = takeRef.current;
    takeRef.current = null;
    if (take) {
      window.clearTimeout(take.timer);
      cancelAnimationFrame(take.frame);
      for (const track of take.stream.getTracks()) {
        track.stop();
      }
      take.context?.close().catch(() => null);
    }
  }, []);
  const cancel = useCallback(() => {
    turnRef.current++;
    const take = takeRef.current;
    if (take && take.recorder.state !== "inactive") {
      take.recorder.stop();
    }
    release();
    setState("idle");
  }, [release]);
  useEffect(() => cancel, [cancel]);

  const write = async (take: Take, turn: number) => {
    const type = take.recorder.mimeType || "audio/webm";
    release();
    if (!take.kept) {
      return;
    }
    setState("writing");
    try {
      const res = await fetch(
        `/api/stream/voice?visitor=${encodeURIComponent(visitor())}`,
        {
          method: "POST",
          headers: { "content-type": type },
          body: new Blob(take.chunks, { type }),
          signal: AbortSignal.timeout(28_000),
        }
      );
      const reply = await res.json().catch(() => null);
      if (turn !== turnRef.current) {
        return;
      }
      if (reply?.text) {
        onText(reply.text);
      } else if (reply?.full) {
        onProblem("That's all the talking for today. You can type instead.");
      } else {
        onProblem(
          res.ok
            ? "Didn't hear anything. Try again."
            : "Couldn't write that down. Try again."
        );
      }
    } catch {
      if (turn === turnRef.current) {
        onProblem("Couldn't write that down. Try again.");
      }
    }
    if (turn === turnRef.current) {
      setState("idle");
    }
  };

  const finish = () => {
    const take = takeRef.current;
    if (take && take.recorder.state !== "inactive") {
      take.kept = true;
      setState("writing");
      take.recorder.stop();
    }
  };

  const start = async () => {
    onProblem("");
    const turn = ++turnRef.current;
    setState("recording");
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
      });
    } catch (error) {
      if (turn === turnRef.current) {
        setState("idle");
        onProblem(
          (error as Error).name === "NotAllowedError"
            ? "The microphone is off for this site. You can type instead."
            : "Couldn't find a microphone. You can type instead."
        );
      }
      return;
    }
    if (turn !== turnRef.current) {
      for (const track of stream.getTracks()) {
        track.stop();
      }
      return;
    }
    const type = ["audio/webm;codecs=opus", "audio/mp4"].find((t) =>
      MediaRecorder.isTypeSupported(t)
    );
    const recorder = new MediaRecorder(stream, {
      ...(type ? { mimeType: type } : {}),
      audioBitsPerSecond: 48_000,
    });
    const take: Take = {
      stream,
      recorder,
      context: null,
      chunks: [],
      timer: 0,
      frame: 0,
      kept: false,
    };
    takeRef.current = take;
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        take.chunks.push(event.data);
      }
    };
    recorder.onstop = () => write(take, turn);
    take.timer = window.setTimeout(finish, LONGEST_MS);
    recorder.start();
    try {
      wave(take, waveRef);
    } catch {
      // 画不出声波不耽误录音
    }
  };

  return { state, start, finish, cancel, waveRef };
}

/** 声波：最新的声音从右边进来，往左走。 */
function wave(take: Take, box: { current: HTMLDivElement | null }) {
  const context = new AudioContext();
  take.context = context;
  context.resume().catch(() => null);
  const meter = context.createAnalyser();
  meter.fftSize = 512;
  context.createMediaStreamSource(take.stream).connect(meter);
  const sound = new Uint8Array(meter.fftSize);
  const heights = new Array<number>(BARS).fill(0);
  let last = 0;
  const draw = (now: number) => {
    take.frame = requestAnimationFrame(draw);
    if (now - last < 70) {
      return;
    }
    last = now;
    meter.getByteTimeDomainData(sound);
    let sum = 0;
    for (const v of sound) {
      sum += ((v - 128) / 128) ** 2;
    }
    heights.shift();
    heights.push(Math.min(1, Math.sqrt(sum / sound.length) * 5));
    const bars = box.current?.children ?? [];
    for (let i = 0; i < bars.length; i++) {
      (bars[i] as HTMLElement).style.transform =
        `scaleY(${0.1 + heights[i] * 0.9})`;
    }
  };
  take.frame = requestAnimationFrame(draw);
}

/** 录音时代替输入框下面那一行 */
export function VoiceRow({ voice }: { voice: ReturnType<typeof useVoice> }) {
  const writing = voice.state === "writing";
  return (
    <div className={styles.row}>
      <button
        aria-label="Cancel"
        className={styles.round}
        onClick={voice.cancel}
        type="button"
      >
        <X aria-hidden size={22} strokeWidth={2} />
      </button>
      {writing ? (
        <p className={styles.writing} role="status">
          Writing it down…
        </p>
      ) : (
        <div
          aria-label="Listening"
          className={styles.wave}
          ref={voice.waveRef}
          role="status"
        >
          {Array.from({ length: BARS }, (_, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: 固定的几根，不会换位置
            <i key={i} />
          ))}
        </div>
      )}
      <button
        aria-label="Done"
        className={`${styles.round} ${styles.send}`}
        disabled={writing}
        onClick={voice.finish}
        type="button"
      >
        {writing ? (
          <LoaderCircle aria-hidden className={styles.turning} size={22} />
        ) : (
          <Check aria-hidden size={22} strokeWidth={2.5} />
        )}
      </button>
    </div>
  );
}
