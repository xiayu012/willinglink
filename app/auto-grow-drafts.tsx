"use client";

import { useEffect } from "react";

// 2026-12-11 jimmy：手机上浮层里的邮件草稿往下拉到底后，再也拉不回去。
// 原因：草稿框自己能滚动，手指落在框里时滚的是框不是浮层；iPhone 上框滚到头也不把滑动交还给浮层。
// 手机上让草稿框按内容自动变高、自己不再滚动，整个浮层只有一个滚动区。电脑上不变。
export function AutoGrowDrafts() {
  useEffect(() => {
    const phone = matchMedia("(max-width: 760px), (pointer: coarse)");
    const fit = () => {
      if (!phone.matches) return;
      document.querySelectorAll<HTMLTextAreaElement>('section[id$="-preview"] textarea').forEach((t) => {
        if (!t.offsetParent) return;
        t.style.overflow = "hidden";
        t.style.resize = "none";
        t.style.height = "auto";
        t.style.height = `${t.scrollHeight + 2}px`;
      });
    };
    // React 改 value 不发事件，所以打开浮层时每半秒对一次高度（只算看得见的框，很便宜）。
    const timer = window.setInterval(() => { if (location.hash.endsWith("-preview")) fit(); }, 500);
    document.addEventListener("input", fit, true);
    window.addEventListener("hashchange", fit);
    fit();
    return () => { clearInterval(timer); document.removeEventListener("input", fit, true); window.removeEventListener("hashchange", fit); };
  }, []);
  return null;
}
