"use client";

import { useState } from "react";
import { DraftLinks } from "../../webmail-links";
import styles from "../../settlement/settlement.module.css";

type Plan = "proxy" | "ballot" | "come";

// 邻居选一种投票方式，再发一封写好的登记邮件。登记不等于委托票或选票，页面上写明白（jimmy 点头的方案里要求的）。
export function ElectionPlan({ by, subject, bodies }: { by: "proxy" | "ballot"; subject: string; bodies: Record<Plan, string> }) {
  const [plan, setPlan] = useState<Plan>(by);
  const choices: [Plan, string][] = [
    [by, by === "proxy" ? "I can't come. I'll sign a proxy." : "I'll mail my ballot."],
    ["come", "I'll come to the meeting."],
  ];
  return (
    <>
      <fieldset style={{ border: 0, margin: "16px 0", padding: 0, display: "grid", gap: 10 }}>
        <legend style={{ fontWeight: 600, marginBottom: 8 }}>How will you vote?</legend>
        {choices.map(([id, label]) => (
          <label key={id} style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 44, cursor: "pointer" }}>
            <input type="radio" name="plan" value={id} checked={plan === id} onChange={() => setPlan(id)} style={{ width: 20, height: 20 }} />
            {label}
          </label>
        ))}
      </fieldset>
      <p className={styles.lead}>Add your name and home, then send.</p>
      <DraftLinks key={plan} className={styles.primary} to="contact@fretgone.com" subject={subject} body={bodies[plan]} />
      {plan !== "come" && (
        <p className={styles.lead}>
          <strong>{by === "proxy" ? "This email is not a proxy." : "This email is not a vote."}</strong> {by === "proxy" ? "Only a form you sign counts. We email it to you next." : "Only the ballot counts. We email you when to send it."}
        </p>
      )}
    </>
  );
}
