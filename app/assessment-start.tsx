"use client";

import { type FormEvent, useState } from "react";
import { planFor } from "@/lib/fretgone/features/defs/special-assessment-vote";
import type { Answers } from "@/lib/fretgone/features/types";
import { INFLOW } from "./court-forms";
import styles from "./home.module.css";

// “大修筹钱”那封信下面的“替你跑到底”（2026-12-23）：上面填好的直接带走，只再问名单、会议和缴款日。先只发给他自己，点头才寄给业主。
export function AssessmentStart({ answers }: { answers: Answers }) {
  const plan = planFor(answers);
  const { secret, paper, byShare, noticeMin: minDays, noticeMax: maxDays } = plan;
  const votes = plan.mode !== "board";
  const [state, setState] = useState<"" | "busy" | "sent">("");
  const [error, setError] = useState("");
  const loan = answers.pay === "loan";
  const emergency = answers.emergency === true && !loan;
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const at = new Date(String(d.get("at") || ""));
    setState("busy");
    setError("");
    try {
      const res = await fetch("/api/fretgone/assessment/start", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...Object.fromEntries(d), at: Number.isNaN(at.getTime()) ? "" : at.toISOString(), tz: Intl.DateTimeFormat().resolvedOptions().timeZone, online: d.get("online") === "on", byShare: d.get("byShare") === "on", answers }) });
      const x = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(x.error);
      setState("sent");
    } catch (err) {
      setError((err instanceof Error && err.message) || "Please try again.");
      setState("");
    }
  };
  if (state === "sent") return <div className={styles.recordsNote} role="status"><p><strong>Check your email.</strong></p><p>We sent you one link. Read the notice there and approve it. No owner has been contacted.</p></div>;
  const check = { display: "flex", gap: 10, alignItems: "center", minHeight: 44 } as const;
  const box = { width: 20, height: 20, flexShrink: 0 } as const;
  return (
    <form className={styles.recordsNote} onSubmit={submit}>
      <p><strong>Or let us run it to the last payment</strong></p>
      <p>Each owner gets their own share and a private page. We {votes ? "remind the homes that have not voted, count the votes by the right rule, " : ""}write the payment letter, {loan ? "write to a home that falls behind" : "remind before each date"} and keep the account. You approve each letter.</p>
      <label><span>Directors’ emails, yours first</span><input type="text" name="directors" required autoComplete="email" inputMode="email" /></label>
      <label><span>Every home, one per line: unit, owner’s name, email. {byShare ? "Add each home’s ownership percentage, because state law counts this vote by it." : "Add a percentage if shares are not equal."} No email? Leave it out and you print that one.</span><textarea name="owners" required rows={6} placeholder={"Unit 1, Ana Ruiz, ana@example.com, 12.5%\nUnit 2, Sam Cole, sam@example.com, 12.5%"} /></label>
      {!emergency && <label><span>Online meeting, {minDays} to {maxDays} days from now. We make the room.</span><input type="datetime-local" name="at" required /></label>}
      <label><span>First payment due{emergency ? "" : ", after the meeting"}</span><input type="date" name="dueOn" required /></label>
      {votes && !emergency && (
        <>
          {!byShare && <label style={check}><input type="checkbox" name="byShare" style={box} /><span>Our documents count votes by ownership percentage, not one per home.</span></label>}
          {!secret && !paper && <label style={check}><input type="checkbox" name="online" style={box} /><span>Our documents or state law let owners vote online. If not, owners sign a paper ballot or vote at the meeting, and you record it.</span></label>}
        </>
      )}
      {error && <p role="alert">{error}</p>}
      <button type="submit" className={styles.idrOpenMail} style={INFLOW} disabled={state === "busy"}>{state === "busy" ? "Sending" : "Send me the notice to approve"}</button>
    </form>
  );
}
