"use client";

import { type RefObject, useEffect, useRef, useState } from "react";

// 说话代替打字，和手机键盘上的听写一样：说的话写进输入框光标处（选中了一段就换掉那一段），
// 框里原有的字和附件都不动，按了发送才发（jimmy 2026-12-31：贴了一段字再说话，原来只发出去说的那句）。
// 浏览器自带的语音识别（Chrome / Edge / Safari 有，没有的浏览器 can 为 false，不显示麦克风）。
// 声音不会自己开口：只有发出去的话里有他用麦克风说的，回答才读出来，而且只读开头一两句。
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

/** 两边都是用空格分词的字时补一个空格；中文之间不补。 */
const gap = (left: string, right: string) => (/[^\s\u3000-\u9fff\uff00-\uffef([{"']$/.test(left) && /^[^\s\u3000-\u9fff\uff00-\uffef.,;:!?)\]}]/.test(right) ? " " : "");

/** 把听到的话放进 value 的 [start, end) 处；cursor 停在刚放进去的话后面。 */
export function dictate(value: string, start: number, end: number, heard: string) {
  const before = value.slice(0, start), after = value.slice(end), words = heard.trim();
  if (!words) return { text: value, cursor: end };
  const head = before + gap(before, words) + words;
  return { text: head + gap(words, after) + after, cursor: head.length };
}

export function useMic(box: RefObject<HTMLTextAreaElement | null>, setText: (text: string) => void) {
  const [can, setCan] = useState(false);
  const [listening, setListening] = useState(false);
  const rec = useRef<Recognition | null>(null);
  const spoke = useRef(false);
  /** 停下，晚到的识别结果也不要了：他自己动手打字、贴字或按了发送之后，框里的字归他。 */
  const stop = () => {
    const r = rec.current;
    if (!r) return;
    r.onresult = r.onend = r.onerror = null;
    rec.current = null;
    r.stop();
    setListening(false);
  };
  useEffect(() => {
    setCan(!!find());
    return () => rec.current?.stop();
  }, []);
  const toggle = () => {
    // 按方块只是不听了，最后半句识别出来还要写进框里。
    if (listening) return rec.current?.stop();
    const Make = find();
    const el = box.current;
    if (!Make || !el) return;
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    const r = new Make();
    r.lang = navigator.language || "en-US";
    r.interimResults = true;
    r.continuous = false;
    const { value, selectionStart, selectionEnd } = el;
    r.onresult = (e) => {
      const heard = Array.from(e.results)
        .map((x) => x[0].transcript)
        .join(" ");
      const next = dictate(value, selectionStart, selectionEnd, heard);
      spoke.current ||= Boolean(heard.trim());
      // 先直接写进框里再记状态：光标当场就停在刚说的话后面，不会跳到末尾。
      el.value = next.text;
      el.setSelectionRange(next.cursor, next.cursor);
      setText(next.text);
    };
    r.onend = () => setListening(false);
    r.onerror = () => setListening(false);
    rec.current = r;
    setListening(true);
    r.start();
  };
  /** 发送时调：停下听写，回答这次发的话里有没有说出来的。 */
  const take = () => {
    stop();
    const said = spoke.current;
    spoke.current = false;
    return said;
  };
  return { can, listening, toggle, stop, take };
}

/** 读开头两句。 */
export function readAloud(text: string) {
  if (!("speechSynthesis" in window)) return;
  const u = new SpeechSynthesisUtterance((text.match(/[^.!?。！？]+[.!?。！？]+/g) ?? [text]).slice(0, 2).join(" "));
  u.lang = /[\u4e00-\u9fff]/.test(text) ? "zh-CN" : navigator.language || "en-US";
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
}
