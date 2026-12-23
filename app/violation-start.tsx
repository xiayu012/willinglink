"use client";

import { type FormEvent, useState } from "react";
import type { Answers } from "@/lib/fretgone/features/types";
import { INFLOW } from "./court-forms";
import styles from "./home.module.css";

// 违规通知页下面的“替你跑到底”（2026-12-23）：上面填好的内容直接带走，只再问几个邮箱。先只发给他自己，点头才寄给业主。
export function ViolationStart({ answers }: { answers: Answers }) {
  const [state, setState] = useState<"" | "busy" | "sent">("");
  const [error, setError] = useState("");
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    setState("busy");
    setError("");
    try {
      const res = await fetch("/api/fretgone/violation/start", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...Object.fromEntries(d), challenged: d.get("challenged") === "on", answers }) });
      const x = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(x.error);
      setState("sent");
    } catch (err) {
      setError((err instanceof Error && err.message) || "Please try again.");
      setState("");
    }
  };
  if (state === "sent") return <div className={styles.recordsNote} role="status"><p><strong>Check your email.</strong></p><p>We sent you one link. Read the notice there and tap Approve and send. Nobody else has been contacted.</p></div>;
  return (
    <form className={styles.recordsNote} onSubmit={submit}>
      <p><strong>Or let us run it to the end</strong></p>
      <p>We send the notice when you approve it and track the date. The owner answers on their own page, neighbors send photos, the hearing is online, and the decision, the account and the court papers follow. You approve each letter.</p>
      <label><span>Directors’ emails, yours first</span><input type="text" name="directors" required autoComplete="email" inputMode="email" /></label>
      <label><span>The owner’s email</span><input type="email" name="ownerEmail" /></label>
      <label><span>The owner’s mailing address, if you have no email or your state wants paper</span><input type="text" name="ownerAddress" maxLength={300} /></label>
      <details>
        <summary style={{ minHeight: 44, display: "flex", alignItems: "center", cursor: "pointer" }}>Does the owner say the association has no authority?</summary>
        <p>Give what you know and the notice answers it with the public record.</p>
        <label style={{ display: "flex", gap: 10, alignItems: "center", minHeight: 44 }}><input type="checkbox" name="challenged" style={{ width: 20, height: 20, flexShrink: 0 }} /><span>The owner has said so.</span></label>
        <label><span>County where the declaration is recorded</span><input type="text" name="recordedCounty" maxLength={100} /></label>
        <label><span>Date it was recorded</span><input type="text" name="recordedOn" maxLength={60} /></label>
        <label><span>Document number</span><input type="text" name="recordedNo" maxLength={60} /></label>
        <label><span>Date this owner bought</span><input type="text" name="boughtOn" maxLength={60} /></label>
        <p>Also check with your Secretary of State that the association’s registration is active.</p>
      </details>
      {error && <p role="alert">{error}</p>}
      <button type="submit" className={styles.idrOpenMail} style={INFLOW} disabled={state === "busy"}>{state === "busy" ? "Sending" : "Send me the notice to approve"}</button>
    </form>
  );
}
