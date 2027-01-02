"use client";

import { useEffect, useRef, useState } from "react";
import type { Source } from "@/lib/fretgone/brain/sources";
import { browserId } from "./hand-off";

// 分享这段聊天（lib/fretgone/share.ts）。jimmy 2026-12-31：发了消息就冒出很明显的悬浮窗，按钮直接写字；
// 当天看了线上改定：顶上的横幅没人看得懂，要像苹果手机的悬浮圆点，一个靠右边的小方块，能拖、松手贴边。
// 弹窗越少越好（他看了照 ChatGPT 的简洁版又说标题没必要）：只剩一句说明（谁拿到链接谁能看；他嫌“任何有链接的人”像网站把它公开摆着）和一个按钮。
// 点了按钮才创建链接。链接的串在浏览器里先定好，点下去马上就能复制、发出去；抹名字地址在服务器后面做
// （jimmy 2026-12-31：只想复制个链接，不该干等）。抹不成那条链接打不开，这里告诉他重发。
const solid = { display: "block", width: "100%", minHeight: 50, border: 0, borderRadius: 999, background: "#09364e", color: "#fff", fontSize: 16, fontWeight: 700 } as const;

const SIZE = 64, GAP = 8;
/** 他拖到哪儿就记到哪儿（又说了话、按钮重新出来时还在原处）。 */
let kept = { left: false, y: 12 };

function Dot({ label, onTap }: { label: string; onTap: () => void }) {
  const [spot, setSpot] = useState(kept);
  const [drag, setDrag] = useState<{ x: number; y: number }>();
  const from = useRef({ x: 0, y: 0, dx: 0, dy: 0, moved: false });
  const clamp = (y: number) => Math.max(GAP, Math.min(y, window.innerHeight - SIZE - GAP));
  return (
    <button
      type="button"
      aria-label={label}
      onPointerDown={(e) => { const r = e.currentTarget.getBoundingClientRect(); from.current = { x: e.clientX, y: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, moved: false }; e.currentTarget.setPointerCapture(e.pointerId); }}
      onPointerMove={(e) => { if (!e.currentTarget.hasPointerCapture(e.pointerId)) return; const f = from.current; if (!f.moved && Math.hypot(e.clientX - f.x, e.clientY - f.y) < 8) return; f.moved = true; setDrag({ x: e.clientX - f.dx, y: clamp(e.clientY - f.dy) }); }}
      onPointerUp={(e) => { if (!from.current.moved) return; kept = { left: e.clientX < window.innerWidth / 2, y: clamp(e.clientY - from.current.dy) }; setSpot(kept); setDrag(undefined); }}
      onPointerCancel={() => setDrag(undefined)}
      onClick={() => { if (!from.current.moved) onTap(); from.current.moved = false; }}
      style={{ position: "fixed", zIndex: 50, width: SIZE, height: SIZE, boxSizing: "border-box", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 2, padding: 0, borderRadius: 18, border: "2px solid #fff", background: "#09364e", color: "#fff", boxShadow: "0 6px 24px #09364e66", touchAction: "none", userSelect: "none", cursor: drag ? "grabbing" : "pointer", ...(drag ? { left: drag.x, top: drag.y } : { top: spot.y, [spot.left ? "left" : "right"]: GAP }) }}
    >
      <span aria-hidden="true" style={{ fontSize: 22, lineHeight: 1 }}>↗</span>
      <span style={{ fontSize: 13, fontWeight: 700, lineHeight: 1.1 }}>{label}</span>
    </button>
  );
}

export function ShareChat({ zh, chat, sources }: { zh: boolean; /** 要分享的来往（信不在里面）。 */ chat: string; /** 回话引过的出处。 */ sources: Source[] }) {
  const [open, setOpen] = useState(false);
  const [link, setLink] = useState("");
  const [note, setNote] = useState("");
  const t = (en: string, cn: string) => (zh ? cn : en);
  // 又说了话，内容变了：链接重新做。
  useEffect(() => { setLink(""); setNote(""); }, [chat]);
  // 手机有系统分享面板；电脑上直接复制链接。
  const phone = () => Boolean(navigator.share) && window.matchMedia("(pointer: coarse)").matches;
  const send = async (url: string) => {
    if (phone()) return navigator.share({ url }).catch(() => {});
    await navigator.clipboard?.writeText(url).then(() => setNote(t("Link copied", "链接已复制"))).catch(() => {});
  };
  const make = async () => {
    if (link) return send(link);
    setNote("");
    const token = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, "0")).join("");
    const url = `${window.location.origin}/s/${token}`;
    setLink(url);
    send(url); // 要紧跟着点击，分享面板和剪贴板才肯动。
    browserId();
    const res = await fetch("/api/open/share", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ op: "make", token, shared: { zh, text: chat, sources } }) }).catch(() => null);
    if (res?.ok) return;
    const out = res ? ((await res.json().catch(() => ({}))) as { error?: string }) : {};
    setLink("");
    setNote(out.error ?? t("That link did not work. Please share again.", "这个链接没做成，请再分享一次。"));
  };
  return (
    <>
      <Dot label={t("Share", "分享")} onTap={() => setOpen(true)} />
      {open && (
        <div style={{ position: "fixed", inset: 0, zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: 20, background: "#09364e99" }} onClick={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
          <div role="dialog" aria-modal="true" aria-label={t("Share chat", "分享对话")} style={{ position: "relative", width: "100%", maxWidth: 400, maxHeight: "90dvh", overflowY: "auto", boxSizing: "border-box", padding: "40px 20px 20px", borderRadius: 24, background: "#f5f5f7", color: "#09364e", textAlign: "center", fontSize: 15, lineHeight: 1.45 }}>
            <button type="button" aria-label={t("Close", "关闭")} onClick={() => setOpen(false)} style={{ position: "absolute", top: 8, right: 8, width: 44, height: 44, border: 0, background: "none", color: "#09364e", fontSize: 24, lineHeight: 1 }}>×</button>
            <p style={{ margin: "0 36px 18px", fontSize: 16, textWrap: "balance" }}>{t("Anyone you share the link with can see the messages so far.", "您把链接发给谁，谁就能看到之前的消息。")}</p>
            <button type="button" style={solid} onClick={make}>
              {phone() ? t("Share link", "分享链接") : note && link ? note : t("Copy link", "复制链接")}
            </button>
            {link && !phone() && <p style={{ margin: "12px 0 0", overflowWrap: "anywhere", fontSize: 13 }}><a href={link} style={{ color: "#09364e", textDecoration: "underline" }}>{link}</a></p>}
            {note && !link && <p role="status" style={{ margin: "12px 0 0" }}>{note}</p>}
          </div>
        </div>
      )}
    </>
  );
}
