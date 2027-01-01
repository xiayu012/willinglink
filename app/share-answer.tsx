"use client";

import { useState } from "react";
import { browserId } from "./hand-off";

// 回话下面的“分享”（lib/fretgone/share.ts）：先把要露出去的原样摆给他看、能删改，他点了才做链接。
const button = { minHeight: 44, padding: "8px 16px", border: "2px solid var(--teal)", borderRadius: 999, background: "#fff", color: "var(--teal)", fontSize: 14, fontWeight: 600 } as const;
const field = { display: "block", width: "100%", boxSizing: "border-box", margin: "4px 0 10px", padding: 10, border: "1px solid #a9c4d2", borderRadius: 10, font: "inherit", fontSize: 16 } as const;

export function ShareAnswer({ zh, question, text, law }: { zh: boolean; question: string; text: string; law: string }) {
  const [look, setLook] = useState<{ title: string; text: string; checked: boolean }>();
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const t = (en: string, cn: string) => (zh ? cn : en);
  const post = async (body: object) => {
    browserId();
    const res = await fetch("/api/open/share", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
    const out = res ? ((await res.json().catch(() => ({}))) as { title?: string; text?: string; checked?: boolean; token?: string; error?: string }) : {};
    return { ...out, ok: Boolean(res?.ok) };
  };
  const failed = (error?: string) => setNote(error ?? t("That did not work. Please try again.", "没做成，请再试一次。"));
  const preview = async () => {
    setBusy(true);
    setNote("");
    const out = await post({ op: "preview", question, text });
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
    <div style={{ margin: "0 4px 16px", fontSize: 14, lineHeight: 1.45 }}>
      {!look && !link && <button type="button" style={button} disabled={busy} onClick={preview}>{busy ? t("Taking out private details…", "正在去掉私事…") : t("Share this answer", "分享这段回答")}</button>}
      {look && !link && (
        <div style={{ border: "1px solid #a9c4d2", borderRadius: 14, padding: 14 }}>
          <p style={{ margin: "0 0 10px" }}>{t("This is all anyone with the link will see, plus the law our AI looked up. Your own message and the letter stay with you.", "拿到链接的人只看得到下面这些和查到的法条。您打的话和信不会给出去。")}{" "}<strong>{look.checked ? t("We took out names and addresses; please read it once.", "名字和地址已去掉，请再看一遍。") : t("We could not check for names. Please take them out yourself.", "没能检查人名，请自己删掉。")}</strong></p>
          <label>{t("Title", "标题")}<input style={field} value={look.title} onChange={(e) => setLook({ ...look, title: e.target.value })} /></label>
          <label>{t("Answer", "回答")}<textarea style={field} rows={10} value={look.text} onChange={(e) => setLook({ ...look, text: e.target.value })} /></label>
          <p style={{ display: "flex", gap: 8, margin: 0 }}><button type="button" style={{ ...button, background: "var(--teal)", color: "#fff" }} disabled={busy} onClick={make}>{t("Make the link", "生成链接")}</button><button type="button" style={button} onClick={() => setLook(undefined)}>{t("Cancel", "算了")}</button></p>
        </div>
      )}
      {link && <p style={{ margin: 0, overflowWrap: "anywhere" }}><a href={link} style={{ color: "var(--teal)" }}>{link}</a>{" "}<button type="button" style={button} onClick={() => send(link)}>{t("Send it", "发出去")}</button></p>}
      {note && <p role="status">{note}</p>}
    </div>
  );
}
