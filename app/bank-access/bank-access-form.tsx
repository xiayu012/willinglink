"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useRef, useState } from "react";
import { STATE_CODES, stateName } from "@/lib/fretgone/amendment/law";
import styles from "../settlement/settlement.module.css";

// 全部选填：没填的地方在文书里留下划线，打印后手写。
export function BankAccessForm() {
  const dialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    const body = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const response = await fetch("/api/fretgone/bank-access", {
        method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
      });
      const result = await response.json();
      if (!response.ok || !result.key) throw new Error(result.error || "Please try again.");
      router.push(`/bank-access/${result.key}`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Please try again.");
      setBusy(false);
    }
  }

  const opt = <span className={styles.muted}>(optional)</span>;
  return (
    <>
      <div className={styles.actions}>
        <button className={styles.primary} type="button" onClick={() => dialog.current?.showModal()}>Prepare the bank package</button>
      </div>
      <dialog ref={dialog} aria-label="Bank package details" style={{ maxWidth: 720, width: "95vw", border: 0, borderRadius: 12, padding: 0 }}>
        <form className={styles.card} onSubmit={submit} style={{ margin: 0 }}>
          <p className={styles.muted}>Every field is optional. Anything you leave empty stays as a blank line to fill in by hand.</p>
          <div className={styles.fields}>
            <label>Association name {opt}<input name="association" maxLength={150} /></label>
            <label>State {opt}
              <select name="state" defaultValue="">
                <option value="">Select a state</option>
                {STATE_CODES.map((code) => <option key={code} value={code}>{stateName(code)}</option>)}
              </select>
            </label>
            <label>Bank {opt}<input name="bank" maxLength={120} /></label>
            <label>Name on the account {opt}<input name="accountName" maxLength={150} /></label>
            <label>Last 4 digits of the account {opt}<input name="accountLast4" inputMode="numeric" pattern="\d{1,4}" maxLength={4} /></label>
            <label>Board meeting date {opt}<input name="meetingDate" maxLength={40} placeholder="January 15, 2027" /></label>
            <label>Meeting place {opt}<input name="meetingPlace" maxLength={200} /></label>
            <label>Secretary {opt}<input name="secretary" maxLength={100} /></label>
          </div>
          <label>Directors at the meeting, one per line {opt}<textarea name="directors" rows={4} maxLength={600} /></label>
          <label>New authorized signers, one per line with title {opt}<textarea name="signers" rows={3} maxLength={600} placeholder="Jane Doe, President" /></label>
          <label>View-only online banking access, one per line {opt}<textarea name="viewers" rows={3} maxLength={600} /></label>
          <label>Whose authority to revoke {opt}<input name="revoke" maxLength={300} placeholder="ABC Property Management, Inc." /></label>
          {error ? <p className={styles.error} role="alert">{error}</p> : null}
          <div className={styles.actions}>
            <button className={styles.secondary} type="button" onClick={() => dialog.current?.close()}>Cancel</button>
            <button className={styles.primary} disabled={busy} type="submit">{busy ? "Preparing…" : "Create package"}</button>
          </div>
        </form>
      </dialog>
    </>
  );
}
