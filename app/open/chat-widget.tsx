"use client";

import { MessageCircle, X } from "lucide-react";
import { type CSSProperties, useState } from "react";
import { BrainChat } from "../brain-chat";

// 信件页右下角的聊天框：和首页是同一个 AI、同一段对话（2026-12-19 jimmy：只留一个 AI），在首页说过的这里接着说。
const COLORS = { "--cream": "#f5f5f7", "--teal": "#09364e", "--ink": "#09364e" } as CSSProperties;

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  // 手机上收着时不悬在页面上（2027-01-01：压住了页面里的开始按钮），排在页面最下面。
  if (!open)
    return (
      <button type="button" aria-label="Chat with our AI assistant" onClick={() => setOpen(true)} className="mx-auto my-4 sm:fixed sm:right-4 sm:bottom-4 sm:m-0 z-[110] flex min-h-11 items-center gap-2 rounded-full bg-neutral-900 px-4 py-3 font-medium text-sm text-white shadow-lg">
        <MessageCircle size={18} aria-hidden="true" /> Ask
      </button>
    );
  return (
    <section aria-label="Chat with our AI assistant" style={COLORS} className="fixed inset-x-0 bottom-0 z-[110] flex max-h-[85dvh] flex-col rounded-t-2xl border bg-[#e5edf2] text-neutral-900 shadow-2xl sm:inset-x-auto sm:right-4 sm:bottom-4 sm:max-h-[640px] sm:w-[420px] sm:rounded-2xl">
      <header className="flex items-center justify-between border-b px-4 py-2">
        <strong className="text-sm">FretGone</strong>
        <button type="button" aria-label="Close chat" onClick={() => setOpen(false)} className="flex size-11 items-center justify-center">
          <X size={18} aria-hidden="true" />
        </button>
      </header>
      <div className="flex-1 overflow-y-auto px-4 py-3 [&>div]:!m-0 [&>div]:!w-full">
        <BrainChat />
      </div>
    </section>
  );
}
