"use client";

import { type FormEvent, useState } from "react";
import styles from "../../../violation/[key]/violation.module.css";

export function JoinForm({ k }: { k: string }) {
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState("");
  const [error, setError] = useState("");
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/fretgone/owner-survey/join", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...d, key: k }) });
      const x = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(x.error);
      setSent(String(d.email));
    } catch (err) {
      setError((err instanceof Error && err.message) || "Please try again.");
    } finally {
      setBusy(false);
    }
  };
  if (sent) return <p role="status">Check {sent}. The email has your home’s own page, and you choose there.</p>;
  return (
    <form className={styles.form} onSubmit={submit}>
      <label>Your unit or address<input name="unit" required maxLength={100} autoComplete="street-address" /></label>
      <label>Your name<input name="name" required maxLength={100} autoComplete="name" /></label>
      <label>Your email<input name="email" type="email" required maxLength={254} autoComplete="email" /></label>
      {error && <p role="alert" className={styles.error}>{error}</p>}
      <button type="submit" className={styles.primary} disabled={busy}>{busy ? "Sending" : "Email me my page"}</button>
    </form>
  );
}
