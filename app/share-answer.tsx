"use client";

import { useEffect, useRef, useState } from "react";
import { browserId } from "./hand-off";

// 分享这段聊天（lib/fretgone/share.ts）。jimmy 2026-12-31：发了消息就冒出很明显的悬浮窗，按钮直接写字；
// 当天看了线上改定：顶上的横幅没人看得懂，要像苹果手机的悬浮圆点，一个靠右边的小方块，能拖、松手贴边。
// 弹窗照 ChatGPT（他发了截图，嫌原来的太复杂）：一个标题、一句公开说明、一张小卡、一个按钮。
// 点了按钮才创建链接；名字地址照旧由服务器抹掉，没抹成就不给创建。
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

export function ShareChat({ zh, chat, law }: { zh: boolean; /** 要分享的来往（信不在里面）。 */ chat: string; law: string }) {
  const [open, setOpen] = useState(false);
  const [look, setLook] = useState<{ title: string; text: string }>();
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const t = (en: string, cn: string) => (zh ? cn : en);
  // 又说了话，内容变了：预览和链接重新做。
  useEffect(() => { setLook(undefined); setLink(""); setNote(""); }, [chat]);
  // 手机有系统分享面板；电脑上直接复制链接。
  const phone = () => Boolean(navigator.share) && window.matchMedia("(pointer: coarse)").matches;
  const post = async (body: object) => {
    browserId();
    const res = await fetch("/api/open/share", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
    const out = res ? ((await res.json().catch(() => ({}))) as { title?: string; text?: string; checked?: boolean; token?: string; error?: string }) : {};
    return { ...out, ok: Boolean(res?.ok) };
  };
  const failed = (error?: string) => setNote(error ?? t("That did not work. Please try again.", "没做成，请再试一次。"));
  const preview = async () => {
    setOpen(true);
    if (look || link) return;
    setBusy(true);
    setNote("");
    const out = await post({ op: "preview", text: chat });
    if (out.ok && out.checked) setLook({ title: out.title || t("A chat with our AI", "和我们 AI 的一段聊天"), text: out.text ?? "" });
    else failed(out.ok ? undefined : out.error);
    setBusy(false);
  };
  const send = async (url: string) => {
    // 系统分享面板要紧跟着点击才弹得出来；第一次等链接太久被拦下，按钮还在，再点一下就出来。
    if (phone()) return navigator.share({ url }).catch(() => {});
    await navigator.clipboard?.writeText(url).then(() => setNote(t("Link copied", "链接已复制"))).catch(() => {});
  };
  const make = async () => {
    if (link) return send(link);
    setBusy(true);
    setNote("");
    const out = await post({ op: "make", shared: { zh, title: look?.title, text: look?.text, law } });
    if (out.ok && out.token) {
      const url = `${window.location.origin}/s/${out.token}`;
      setLink(url);
      await send(url);
    } else failed(out.error);
    setBusy(false);
  };
  return (
    <>
      <Dot label={t("Share", "分享")} onTap={preview} />
      {open && (
        <div style={{ position: "fixed", inset: 0, zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: 20, background: "#09364e99" }} onClick={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
          <div role="dialog" aria-modal="true" aria-label={t("Share chat", "分享对话")} style={{ position: "relative", width: "100%", maxWidth: 400, maxHeight: "90dvh", overflowY: "auto", boxSizing: "border-box", padding: "22px 20px 20px", borderRadius: 24, background: "#f5f5f7", color: "#09364e", textAlign: "center", fontSize: 15, lineHeight: 1.45 }}>
            <button type="button" aria-label={t("Close", "关闭")} onClick={() => setOpen(false)} style={{ position: "absolute", top: 8, right: 8, width: 44, height: 44, border: 0, background: "none", color: "#09364e", fontSize: 24, lineHeight: 1 }}>×</button>
            <h2 style={{ margin: "0 36px 6px", fontSize: 20, letterSpacing: "normal" }}>{t("Share chat", "分享对话")}</h2>
            <p style={{ margin: "0 0 16px", color: "#4d6a7c", fontSize: 14, textWrap: "balance" }}>{t("Anyone with the link can see the messages so far.", "任何拿到链接的人都能看到之前的消息。")}</p>
            <div style={{ margin: "0 0 16px", padding: 18, borderRadius: 18, background: "#fff", boxShadow: "0 8px 30px #09364e1f", textAlign: "left" }}>
              <div style={{ minHeight: 60, fontSize: 17, fontWeight: 700 }}>{look?.title ?? (busy ? "…" : "")}</div>
              <div style={{ fontSize: 14, fontWeight: 700 }}>FretGone</div>
            </div>
            <button type="button" style={{ ...solid, opacity: busy ? 0.6 : 1 }} disabled={busy} onClick={look || link ? make : preview}>
              {busy ? t("One moment…", "稍等…") : !look && !link ? t("Try again", "再试一次") : phone() ? t("Share link", "分享链接") : note && link ? note : t("Copy link", "复制链接")}
            </button>
            {link && !phone() && <p style={{ margin: "12px 0 0", overflowWrap: "anywhere", fontSize: 13 }}><a href={link} style={{ color: "#09364e", textDecoration: "underline" }}>{link}</a></p>}
            {note && !link && <p role="status" style={{ margin: "12px 0 0" }}>{note}</p>}
          </div>
        </div>
      )}
    </>
  );
}
