"use client";

import { useEffect, useState } from "react";

// 信框下面的“发给本人”（lib/fretgone/handoff.ts）：替别人问的，做一个链接发给本人。发出去什么，先原样摆给他看、能删改。
const KEY = "fg-handoff";
type Made = { token: string; subject: string };
const button = { minHeight: 44, padding: "8px 16px", border: "2px solid var(--teal)", borderRadius: 999, background: "#fff", color: "var(--teal)", fontSize: 14, fontWeight: 600 } as const;
const field = { display: "block", width: "100%", boxSizing: "border-box", margin: "4px 0 10px", padding: 10, border: "1px solid #a9c4d2", borderRadius: 10, font: "inherit", fontSize: 16 } as const;

/** 做链接、认领都要认浏览器号；它是页面另一段代码种的，没种上就在这里补。 */
export function browserId() {
  if (/(?:^|;\s*)fg_vid=[a-z0-9-]{8,40}/.test(document.cookie)) return;
  document.cookie = `fg_vid=${crypto.randomUUID()}; Path=/; Max-Age=63072000; SameSite=Lax; Secure`;
}

export function HandOff({ zh, letter, matter, law }: { zh: boolean; letter: { subject: string; body: string; to: string }; matter: string; law: string }) {
  const [open, setOpen] = useState(false);
  const [from, setFrom] = useState("");
  const [about, setAbout] = useState(matter);
  const [made, setMade] = useState<Made>();
  const [status, setStatus] = useState("");
  const [note, setNote] = useState("");
  const t = (en: string, cn: string) => (zh ? cn : en);
  const link = made ? `${window.location.origin}/for/${made.token}` : "";
  useEffect(() => setAbout(matter), [matter]);
  useEffect(() => {
    try {
      const old = JSON.parse(localStorage.getItem(KEY) ?? "null") as Made | null;
      setMade(old?.subject === letter.subject ? old : undefined);
      setFrom((x) => x || localStorage.getItem("fg.name") || "");
    } catch {}
  }, [letter.subject]);
  // 本人认领、寄出了没有：打开、切回来时看一眼。
  useEffect(() => {
    if (!made) return;
    const look = () => fetch(`/api/open/handoff?token=${made.token}`).then((r) => (r.ok ? r.json() : null)).then((x) => x && setStatus(String(x.status))).catch(() => {});
    look();
    document.addEventListener("visibilitychange", look);
    return () => document.removeEventListener("visibilitychange", look);
  }, [made?.token]);
  const post = async (body: object) => {
    browserId();
    const res = await fetch("/api/open/handoff", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
    const out = res ? ((await res.json().catch(() => ({}))) as { token?: string; error?: string }) : {};
    return { ok: Boolean(res?.ok), ...out };
  };
  const share = async (url: string) => {
    const text = t("I got your letter ready. It only needs your OK.", "替您把信写好了，就差您点头。");
    if (navigator.share) return navigator.share({ text, url }).catch(() => {});
    await navigator.clipboard?.writeText(`${text} ${url}`).then(() => setNote(t("Link copied. Paste it into a text or WeChat.", "链接已复制，粘到短信或微信里发给本人。"))).catch(() => {});
  };
  const make = async () => {
    setNote("");
    const out = await post({ op: "make", handed: { from, zh, matter: about, law, letter } });
    if (!out.ok || !out.token) return setNote(out.error ?? t("That did not work. Please try again.", "没做成，请再试一次。"));
    const next = { token: out.token, subject: letter.subject };
    setMade(next);
    setStatus("open");
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
    await share(`${window.location.origin}/for/${out.token}`);
  };
  const takeBack = async () => {
    const out = await post({ op: "revoke", token: made?.token });
    if (!out.ok) return setNote(t("They have already opened it.", "对方已经打开了，收不回了。"));
    setMade(undefined);
    try { localStorage.removeItem(KEY); } catch {}
  };
  return (
    <div style={{ margin: "0 0 20px" }}>
      {!open && !made && <button type="button" style={button} onClick={() => setOpen(true)}>{t("Is this for someone else? Send it to them", "是替别人问的？发给本人")}</button>}
      {open && !made && (
        <div style={{ border: "1px solid #a9c4d2", borderRadius: 14, padding: 14, fontSize: 15, lineHeight: 1.45 }}>
          <p style={{ margin: "0 0 10px" }}>{t("They get the letter, the lines below and the law our AI looked up. They do not see your chat. Nothing is sent until they say so.", "对方看到的是这封信、下面这段经过和查到的法条，看不到您的对话。他点头之前什么都不寄。")}</p>
          <label>{t("Your name, so they know who it is from", "您的名字（让对方知道是谁发的）")}<input style={field} value={from} onChange={(e) => setFrom(e.target.value)} /></label>
          <label>{t("What it is about (take out anything they should not see)", "事情经过（不该给对方看的请删掉）")}<textarea style={field} rows={5} value={about} onChange={(e) => setAbout(e.target.value)} /></label>
          <button type="button" style={{ ...button, background: "var(--teal)", color: "#fff" }} onClick={make}>{t("Send it to them", "送给他")}</button>
        </div>
      )}
      {made && (
        <div style={{ fontSize: 14, lineHeight: 1.45, overflowWrap: "anywhere" }}>
          <p style={{ margin: "0 0 8px" }}>{status === "sent" ? t("They have sent the letter.", "对方已经把信寄出了。") : status === "claimed" ? t("They have opened it.", "对方已经收下了。") : t("Waiting for them to open it:", "等对方打开：")} {status === "open" && <a href={link} style={{ color: "var(--teal)" }}>{link}</a>}</p>
          {status === "open" && <p style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: 0 }}><button type="button" style={button} onClick={() => share(link)}>{t("Share the link", "发链接")}</button><button type="button" style={button} onClick={takeBack}>{t("Take it back", "收回")}</button></p>}
        </div>
      )}
      {note && <p role="status" style={{ fontSize: 14 }}>{note}</p>}
    </div>
  );
}
