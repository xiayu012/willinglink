"use client";

import { useEffect, useState } from "react";
import { TYPED } from "../../brain-early";
import { browserId } from "../../hand-off";

const mark = (op: "open" | "asked", token: string) => fetch("/api/open/share", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ op, token }), keepalive: true }).catch(() => {});

/** 看完接着问自己的：字带到首页，首页接手时替他发出去（brain-early.ts 的 takeEarly）。 */
export function AskYours({ token, zh }: { token: string; zh: boolean }) {
  const [text, setText] = useState("");
  useEffect(() => { browserId(); mark("open", token); }, [token]);
  const t = (en: string, cn: string) => (zh ? cn : en);
  return (
    <form style={{ marginTop: 20 }} onSubmit={async (e) => { e.preventDefault(); if (!text.trim()) return; try { sessionStorage.setItem(TYPED, JSON.stringify({ text, send: true })); } catch {} await mark("asked", token); window.location.href = "/"; }}>
      <label style={{ display: "block", fontWeight: 700 }}>{t("Ask about your own situation", "问问您自己的事")}
        <textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} style={{ display: "block", width: "100%", boxSizing: "border-box", marginTop: 8, padding: 10, border: "1px solid #a9c4d2", borderRadius: 12, fontSize: 16, fontWeight: 400 }} />
      </label>
      <button type="submit" style={{ width: "100%", minHeight: 48, marginTop: 10, border: "2px solid var(--teal)", borderRadius: 999, background: "var(--teal)", color: "#fff", fontSize: 16, fontWeight: 600 }}>{t("Ask", "问")}</button>
    </form>
  );
}
