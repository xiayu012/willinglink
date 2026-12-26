"use client";

import { useEffect, useRef, useState } from "react";
import { useZhPanel } from "./panel-zh";

/** 中文对话里点过来的单独页面（地址带 lang=zh）：界面出中文。记在这个标签页里，页面跳到下一步（不带参数）还是中文。 */
export function ZhPage() {
  const root = useRef<HTMLElement | null>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    let zh = new URLSearchParams(window.location.search).get("lang") === "zh";
    try {
      if (zh) sessionStorage.setItem("fg-zh", "1");
      zh ||= sessionStorage.getItem("fg-zh") === "1";
    } catch {}
    root.current = document.body;
    setOn(zh);
  }, []);
  useZhPanel(root, on);
  return null;
}
