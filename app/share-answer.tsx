"use client";

import { useEffect, useRef, useState } from "react";
import { browserId } from "./hand-off";

// 分享这段聊天（lib/fretgone/share.ts）。jimmy 2026-12-31：发了消息就冒出很明显的悬浮窗，按钮直接写字；
// 当天看了线上改定：顶上的横幅没人看得懂，要像苹果手机的悬浮圆点，一个靠右边的小方块，能拖、松手贴边。
// 像 ChatGPT 那样写明白：点了才创建链接，链接是公开的，拿到的人都看得到。没点“创建”之前什么都不存、不公开。
const button = { minHeight: 44, padding: "10px 18px", border: "2px solid #09364e", borderRadius: 999, background: "#fff", color: "#09364e", fontSize: 15, fontWeight: 700 } as const;
const solid = { ...button, background: "#09364e", color: "#fff" } as const;
const field = { display: "block", width: "100%", boxSizing: "border-box", margin: "4px 0 10px", padding: 10, border: "1px solid #a9c4d2", borderRadius: 10, font: "inherit", fontSize: 16, color: "#09364e", background: "#fff" } as const;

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
  const [look, setLook] = useState<{ title: string; text: string; checked: boolean }>();
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const t = (en: string, cn: string) => (zh ? cn : en);
  // 又说了话，内容变了：预览和链接重新做。
  useEffect(() => { setLook(undefined); setLink(""); setNote(""); }, [chat]);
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
    if (out.ok) setLook({ title: out.title ?? "", text: out.text ?? "", checked: Boolean(out.checked) });
    else failed(out.error);
    setBusy(false);
  };
  const send = async (url: string) => {
    if (navigator.share) return navigator.share({ url }).catch(() => {});
    await navigator.clipboard?.writeText(url).then(() => setNote(t("Link copied.", "链接已复制。"))).catch(() => {});
  };
  const make = async () => {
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
        <div style={{ position: "fixed", inset: 0, zIndex: 200, display: "flex", alignItems: "flex-end", justifyContent: "center", background: "#09364e99" }} onClick={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
          <div role="dialog" aria-modal="true" aria-label={t("Share a public link", "分享公开链接")} style={{ width: "100%", maxWidth: 560, maxHeight: "90dvh", overflowY: "auto", boxSizing: "border-box", padding: 18, borderRadius: "18px 18px 0 0", background: "#f5f5f7", color: "#09364e", fontSize: 15, lineHeight: 1.45 }}>
            <h2 style={{ margin: "0 0 8px", fontSize: 19, letterSpacing: "normal" }}>{link ? t("Your public link", "您的公开链接") : t("Create a public link to this chat", "为这段聊天创建公开链接")}</h2>
            <p style={{ margin: "0 0 10px", fontWeight: 700 }}>{link ? t("This link is public: anyone who has it can read this chat.", "这个链接是公开的：任何拿到它的人都能看到。") : t("The link will be public: anyone who has it can see everything below. No link exists until you tap “Create public link”.", "链接是公开的：任何拿到它的人都能看到下面的全部内容。您不点“创建公开链接”，就不会有链接。")}</p>
            {link ? (
              <>
                <p style={{ overflowWrap: "anywhere" }}><a href={link} style={{ color: "#09364e", textDecoration: "underline" }}>{link}</a></p>
                <p style={{ margin: "0 0 10px" }}>{t("Messages you send after this are not added to it.", "之后再聊的内容不会加进去。")}</p>
              </>
            ) : look ? (
              <>
                <p style={{ margin: "0 0 10px" }}>{look.checked ? t("We took out names and addresses. Please read it once and delete anything private. Letters are never included.", "名字和地址已去掉，请看一遍，把不想公开的删掉。信不会放进去。") : t("We could not check for names. Please delete names and other private details yourself. Letters are never included.", "没能检查人名，请自己删掉人名和私事。信不会放进去。")}</p>
                <label>{t("Title", "标题")}<input style={field} value={look.title} onChange={(e) => setLook({ ...look, title: e.target.value })} /></label>
                <label>{t("The chat", "聊天内容")}<textarea style={field} rows={9} value={look.text} onChange={(e) => setLook({ ...look, text: e.target.value })} /></label>
                {law && <p style={{ margin: "0 0 10px", fontSize: 13 }}>{t("The law our AI looked up is included too.", "AI 查过的法条也会一起放进去。")}</p>}
              </>
            ) : busy ? <p role="status">{t("Taking out private details…", "正在去掉私事…")}</p> : null}
            <p style={{ display: "flex", flexWrap: "wrap", gap: 8, margin: 0 }}>
              {link ? <button type="button" style={solid} onClick={() => send(link)}>{t("Send the link", "发出去")}</button>
                : look ? <button type="button" style={solid} disabled={busy} onClick={make}>{t("Create public link", "创建公开链接")}</button>
                : !busy ? <button type="button" style={solid} onClick={preview}>{t("Try again", "再试一次")}</button> : null}
              <button type="button" style={button} onClick={() => setOpen(false)}>{link ? t("Done", "好了") : t("Cancel", "算了")}</button>
            </p>
            {note && <p role="status">{note}</p>}
          </div>
        </div>
      )}
    </>
  );
}
