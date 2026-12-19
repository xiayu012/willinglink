"use client";

import { useEffect, useRef, useState } from "react";

// 说话代替打字：浏览器自带的语音识别（Chrome / Edge / Safari 有，没有的浏览器 can 为 false，不显示麦克风）。
// 声音不会自己开口：只有用户按过麦克风说的那一句，回答才读出来，而且只读开头一两句。
type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
};
type Ctor = new () => Recognition;
const find = (): Ctor | undefined => {
  const w = window as unknown as { SpeechRecognition?: Ctor; webkitSpeechRecognition?: Ctor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};

export function useMic(onWords: (words: string) => void, onDone: (words: string) => void) {
  const [can, setCan] = useState(false);
  const [listening, setListening] = useState(false);
  const rec = useRef<Recognition | null>(null);
  useEffect(() => {
    setCan(!!find());
    return () => rec.current?.stop();
  }, []);
  const toggle = () => {
    if (listening) return rec.current?.stop();
    const Make = find();
    if (!Make) return;
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    const r = new Make();
    r.lang = navigator.language || "en-US";
    r.interimResults = true;
    r.continuous = false;
    let heard = "";
    r.onresult = (e) => {
      heard = Array.from(e.results)
        .map((x) => x[0].transcript)
        .join(" ");
      onWords(heard);
    };
    r.onend = () => {
      setListening(false);
      if (heard.trim()) onDone(heard);
    };
    r.onerror = () => setListening(false);
    rec.current = r;
    setListening(true);
    r.start();
  };
  return { can, listening, toggle };
}

/** 读开头两句。 */
export function readAloud(text: string) {
  if (!("speechSynthesis" in window)) return;
  const u = new SpeechSynthesisUtterance((text.match(/[^.!?。！？]+[.!?。！？]+/g) ?? [text]).slice(0, 2).join(" "));
  u.lang = /[\u4e00-\u9fff]/.test(text) ? "zh-CN" : navigator.language || "en-US";
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
}
