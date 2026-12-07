"use client";

import { type FormEvent, useState } from "react";
import styles from "../settlement/settlement.module.css";

export function AmendmentForm() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError("");
    setBusy(true);
    const f = new FormData(event.currentTarget);
    const text = (n: string) => String(f.get(n) || "").trim();
    const units = text("totalUnits");
    try {
      const response = await fetch("/api/fretgone/amendment", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ownerName: text("ownerName"), ownerEmail: text("ownerEmail"), boardEmail: text("boardEmail"),
          community: text("community"), state: text("state"), title: text("title"), proposal: text("proposal"),
          totalUnits: units ? Number(units) : null,
        }),
      });
      const result = await response.json();
      if (!response.ok || !result.id || !result.ownerToken) throw new Error(result.error || "We couldn’t send your request. Please try again.");
      window.location.assign(`/amendment/owner/${encodeURIComponent(result.id)}#key=${encodeURIComponent(result.ownerToken)}`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Please try again.");
      setBusy(false);
    }
  }

  return (
    <form className={styles.card} onSubmit={submit}>
      <div className={styles.fields}>
        <label>Your name<input name="ownerName" required minLength={2} maxLength={100} autoComplete="name" /></label>
        <label>Your email<input name="ownerEmail" type="email" required maxLength={254} autoComplete="email" /></label>
        <label>Board or management email<input name="boardEmail" type="email" required maxLength={254} /></label>
        <label>Community name<input name="community" required minLength={2} maxLength={150} /></label>
        <label>State
          <input name="state" required pattern="[A-Za-z]{2}" maxLength={2} placeholder="FL" />
        </label>
        <label>Homes in the community <span className={styles.muted}>(optional)</span>
          <input name="totalUnits" type="number" min={1} max={100000} />
        </label>
      </div>
      <label>Short title<input name="title" required minLength={5} maxLength={200} placeholder="Allow ductless mini-split systems" /></label>
      <label>
        Full text of the change
        <textarea name="proposal" rows={8} required minLength={20} maxLength={8000}
          placeholder="Paste the exact wording of the provision as it would read after the amendment." />
      </label>
      <p className={styles.muted}>
        We email the Board from FretGone and copy you. Florida is fully supported; for other states we only relay your
        request. This is not legal advice.
      </p>
      {error ? <p className={styles.error} role="alert">{error}</p> : null}
      <div className={styles.actions}>
        <button className={styles.primary} disabled={busy} type="submit">{busy ? "Sending…" : "Email the Board"}</button>
      </div>
    </form>
  );
}
