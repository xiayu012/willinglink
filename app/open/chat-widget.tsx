"use client";

import { MessageCircle, X } from "lucide-react";
import { type CSSProperties, useState } from "react";
import { BrainChat } from "../brain-chat";

// 信件页右下角的聊天框：和首页是同一个 AI、同一段对话（2026-12-19 jimmy：只留一个 AI），在首页说过的这里接着说。
const COLORS = { "--cream": "#f5f4ef", "--teal": "#455f52", "--ink": "#2e3d35" } as CSSProperties;

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  if (!open)
    return (
      <button type="button" aria-label="Chat with our AI assistant" onClick={() => setOpen(true)} className="fixed right-4 bottom-4 z-[110] flex min-h-11 items-center gap-2 rounded-full bg-neutral-900 px-4 py-3 font-medium text-sm text-white shadow-lg">
        <MessageCircle size={18} aria-hidden="true" /> Ask
      </button>
    );
  return (
    <section aria-label="Chat with our AI assistant" style={COLORS} className="fixed inset-x-0 bottom-0 z-[110] flex max-h-[85dvh] flex-col rounded-t-2xl border bg-[#e8efe8] text-neutral-900 shadow-2xl sm:inset-x-auto sm:right-4 sm:bottom-4 sm:max-h-[640px] sm:w-[420px] sm:rounded-2xl">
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
