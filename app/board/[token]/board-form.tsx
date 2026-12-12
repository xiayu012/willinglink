"use client";

import { useState } from "react";
import type { BoardFormData, Company } from "@/lib/fretgone/emergency/board";
import styles from "./board.module.css";

const ROWS = [
  ["Plumbing", "Plumber"],
  ["Electrical", "Electrician"],
] as const;

export function BoardForm({ token, form }: { token: string; form: BoardFormData | null }) {
  const [open, setOpen] = useState(true);
  const [companies, setCompanies] = useState<Record<string, Company>>(() => form?.companies ?? {});
  const [phone, setPhone] = useState(form?.phone ?? "");
  const [done, setDone] = useState<"" | "approve" | "no">("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (!open) return null;

  const close = () => {
    setOpen(false);
    window.history.replaceState(null, "", "/");
  };
  const set = (trade: string, key: keyof Company, value: string) =>
    setCompanies((c) => ({ ...c, [trade]: { ...(c[trade] ?? { name: "", phone: "", email: "" }), [key]: value } }));
  const submit = async (vote: "approve" | "no") => {
    setError("");
    const filled = ROWS.map(([trade]) => ({ trade, ...(companies[trade] ?? { name: "", phone: "", email: "" }) })).filter((c) => c.name || c.phone || c.email);
    if (vote === "approve" && filled.some((c) => c.phone.replace(/\D/g, "").length < 7)) return setError("Please add a phone number for each company you list.");
    setBusy(true);
    const res = await fetch("/api/fretgone/emergency/board", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token, vote, phone, companies: filled }) }).catch(() => null);
    setBusy(false);
    if (!res?.ok) return setError("That didn't go through. Please try again, or just reply to our email.");
    setDone(vote);
  };

  return (
    <div className={styles.veil}>
      <div className={styles.panel} role="dialog" aria-modal="true" aria-label="Emergency repairs">
        <button type="button" className={styles.close} onClick={close} aria-label="Close">×</button>
        {!form ? (
          <p>This link is no longer valid. You can reply to our email instead.</p>
        ) : done ? (
          <>
            <h2>Thank you</h2>
            <p>{done === "approve" ? "We have your approval. We'll email the board when it's on." : "We noted your answer."}</p>
            <button type="button" className={styles.primary} onClick={close}>See what else we do</button>
          </>
        ) : (
          <>
            <h2>Emergency repairs{form.community ? ` at ${form.community}` : ""}</h2>
            <p>When something breaks, a homeowner reports it and the tool dispatches your repair company right away.</p>
            {ROWS.map(([trade, label]) => (
              <fieldset key={trade} className={styles.group}>
                <legend>{label}</legend>
                <input aria-label={`${label} company name`} placeholder="Company name" value={companies[trade]?.name ?? ""} onChange={(e) => set(trade, "name", e.target.value)} />
                <input aria-label={`${label} phone`} type="tel" placeholder="24-hour phone" value={companies[trade]?.phone ?? ""} onChange={(e) => set(trade, "phone", e.target.value)} />
                <input aria-label={`${label} email`} type="email" placeholder="Email" value={companies[trade]?.email ?? ""} onChange={(e) => set(trade, "email", e.target.value)} />
              </fieldset>
            ))}
            <fieldset className={styles.group}>
              <legend>Your phone (optional)</legend>
              <input aria-label="Your phone" type="tel" placeholder="In case the company can't come" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </fieldset>
            {error && <p className={styles.error} role="alert">{error}</p>}
            <button type="button" className={styles.primary} disabled={busy} onClick={() => submit("approve")}>Approve</button>
            <button type="button" className={styles.secondary} disabled={busy} onClick={() => submit("no")}>Not for us</button>
          </>
        )}
      </div>
    </div>
  );
}
