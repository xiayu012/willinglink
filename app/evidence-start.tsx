"use client";

import { type FormEvent, useState } from "react";
import type { Answers } from "@/lib/fretgone/features/types";
import { INFLOW } from "./court-forms";
import styles from "./home.module.css";

// “请法院叫停”下面的证据册（2026-12-23）：上面填好的直接带走，只再问邮箱。先只发给他自己，邻居要他在自己的页面上点了才会收到。
export function EvidenceStart({ answers, zh = false }: { answers: Answers; zh?: boolean }) {
  const [state, setState] = useState<"" | "busy" | "sent">("");
  const [error, setError] = useState("");
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.currentTarget));
    setState("busy");
    setError("");
    try {
      const res = await fetch("/api/fretgone/violation/start", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...d, answers, evidence: true }) });
      const x = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(x.error);
      setState("sent");
    } catch (err) {
      setError((err instanceof Error && err.message) || (zh ? "没成功，请再试一次。" : "Please try again."));
      setState("");
    }
  };
  if (state === "sent") return <div className={styles.recordsNote} role="status"><p><strong>{zh ? "去看看你的邮箱" : "Check your email."}</strong></p><p>{zh ? "里面有一条你自己的链接，点开就能拍照，也能请邻居作证。别人都还没被联系。" : "It has your own link: one tap opens the camera, and you can ask neighbors from your page. Nobody else has been contacted."}</p></div>;
  return (
    <form className={styles.recordsNote} onSubmit={submit}>
      <p><strong>{zh ? "把照片和邻居看到的收成一本证据册" : "Collect photos and what neighbors saw"}</strong></p>
      <p>{zh ? "每张照片自动记下时间和文件指纹。邻居各收到一条链接，拍照或写下看到的事。最后编好号，一键打印给律师。" : "Each photo is saved with its time and a file fingerprint. Neighbors get a link to take a photo or write what they saw. You print it all as numbered exhibits for the lawyer."}</p>
      {!(typeof answers.name === "string" && answers.name) && <label><span>{zh ? "你的名字" : "Your name"}</span><input type="text" name="name" required maxLength={100} autoComplete="name" /></label>}
      <label><span>{zh ? "你的邮箱" : "Your email"}</span><input type="email" name="email" required autoComplete="email" /></label>
      {error && <p role="alert">{error}</p>}
      <button type="submit" className={styles.idrOpenMail} style={INFLOW} disabled={state === "busy"}>{state === "busy" ? (zh ? "正在发送" : "Sending") : zh ? "开始收集证据" : "Start my evidence book"}</button>
    </form>
  );
}
