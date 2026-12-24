"use client";

import { type FormEvent, useState } from "react";
import { MEETING_STATES } from "@/workers/gmail/special-meeting-states.mjs";
import styles from "../violation/[key]/violation.module.css";

export function PhotoLogForm() {
  const [state, setState] = useState<"" | "busy" | "sent">("");
  const [error, setError] = useState("");
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.currentTarget));
    setState("busy");
    setError("");
    try {
      const res = await fetch("/api/fretgone/violation/start", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: d.name, email: d.email, answers: d, evidence: true, kind: "record" }) });
      const x = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(x.error || "Please try again.");
      setState("sent");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Please try again.");
      setState("");
    }
  };
  if (state === "sent") return <div className={styles.card} role="status"><p><strong>Check your email.</strong></p><p>It has your own link: one tap opens the camera. Nobody else has been contacted.</p></div>;
  return (
    <form className={styles.card} onSubmit={submit}>
      <label>What is it about?<textarea name="act" rows={2} required maxLength={600} placeholder="A truck parked across my driveway" /></label>
      <label>State<select name="state" required defaultValue=""><option value="" disabled>Choose your state</option>{(MEETING_STATES as readonly string[]).map((s) => <option key={s}>{s}</option>)}</select></label>
      <label>HOA name (optional)<input name="hoaName" type="text" maxLength={200} /></label>
      <label>Your name<input name="name" type="text" required maxLength={100} autoComplete="name" /></label>
      <label>Your email<input name="email" type="email" required autoComplete="email" /></label>
      {error && <p role="alert" className={styles.error}>{error}</p>}
      <button type="submit" className={styles.primary} disabled={state === "busy"}>{state === "busy" ? "Sending" : "Start my photo record"}</button>
    </form>
  );
}
