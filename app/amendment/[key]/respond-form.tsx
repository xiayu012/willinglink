"use client";

import { type FormEvent, useState } from "react";
import styles from "../../settlement/settlement.module.css";

export function RespondForm({ keyId }: { keyId: string }) {
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [error, setError] = useState("");

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const choice = ((event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null)?.value;
    if (state === "busy" || !choice) return;
    setError("");
    setState("busy");
    const f = new FormData(form);
    try {
      const response = await fetch(`/api/fretgone/amendment/${encodeURIComponent(keyId)}/respond`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ unit: String(f.get("unit") || ""), name: String(f.get("name") || ""), choice }),
      });
      if (!response.ok) throw new Error((await response.json()).error || "Please try again.");
      setState("done");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Please try again.");
      setState("idle");
    }
  }

  if (state === "done") {
    return <p className={styles.lead}>Thank you. Your answer was recorded. You can change it by answering again from the same unit.</p>;
  }
  return (
    <form className={styles.card} onSubmit={send}>
      <div className={styles.fields}>
        <label>Your unit or address<input name="unit" required maxLength={60} /></label>
        <label>Your name<input name="name" required minLength={2} maxLength={100} autoComplete="name" /></label>
      </div>
      <p className={styles.muted}>
        This shows support only. It is not a vote, and one answer counts per unit. Any amendment still needs a properly
        noticed meeting or ballot under your governing documents.
      </p>
      {error ? <p className={styles.error} role="alert">{error}</p> : null}
      <div className={styles.actions}>
        <button className={styles.primary} disabled={state === "busy"} type="submit" value="support">I support this</button>
        <button className={styles.secondary} disabled={state === "busy"} type="submit" value="question">I have questions</button>
        <button className={styles.secondary} disabled={state === "busy"} type="submit" value="not_now">Not now</button>
      </div>
    </form>
  );
}
