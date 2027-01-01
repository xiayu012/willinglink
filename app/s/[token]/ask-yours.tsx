"use client";

import { useEffect, useState } from "react";
import { TYPED } from "../../brain-early";
import { browserId } from "../../hand-off";
import page from "./share.module.css";

const mark = (op: "open" | "asked", token: string) => fetch("/api/open/share", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ op, token }), keepalive: true }).catch(() => {});

/** 看完接着问自己的：字带到首页，首页接手时替他发出去（brain-early.ts 的 takeEarly）。 */
export function AskYours({ token, zh }: { token: string; zh: boolean }) {
  const [text, setText] = useState("");
  useEffect(() => { browserId(); mark("open", token); }, [token]);
  const t = (en: string, cn: string) => (zh ? cn : en);
  return (
    <form className={page.ask} onSubmit={async (e) => { e.preventDefault(); if (!text.trim()) return; try { sessionStorage.setItem(TYPED, JSON.stringify({ text, send: true })); } catch {} await mark("asked", token); window.location.href = "/"; }}>
      <label htmlFor="ask-yours">{t("Ask about your own situation", "问问您自己的事")}</label>
      <div>
        <textarea id="ask-yours" rows={2} value={text} onChange={(e) => setText(e.target.value)} placeholder={t("What is going on with your HOA?", "您的协会出了什么事？")} />
        <button type="submit">{t("Ask", "问")}</button>
      </div>
    </form>
  );
}
