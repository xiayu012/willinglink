"use client";

import { type FormEvent, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { STATE_CODES, stateName } from "@/lib/fretgone/amendment/law";
import styles from "./home.module.css";

// 首页浮层：五个栏目全部选填，其余（开会日期、董事名单、秘书等）在打印件上手写。
export function BankAccessPreview() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [key, setKey] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/fretgone/bank-access", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify(Object.fromEntries(new FormData(event.currentTarget))),
      });
      const result = await response.json();
      if (!response.ok || !result.key) throw new Error(result.error || "Please try again.");
      setKey(result.key);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (key) {
    const link = `${window.location.origin}/bank-access/${key}`;
    return (
      <div className={styles.idrFields}>
        <p className={styles.recordsNote}>Send this link to the other directors so each one can confirm. Then print the PDF and take it to the bank.</p>
        <input readOnly value={link} onFocus={(e) => e.currentTarget.select()} aria-label="Link for directors" />
        <a className={styles.idrOpenMail} style={{ position: "static" }} href={`/api/fretgone/bank-access/${key}/pdf`}>
          Download PDF <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      </div>
    );
  }

  const label = { display: "grid", gap: 6, fontWeight: 600 } as const;
  const hint = { fontWeight: 400, fontSize: 14, color: "#5b6b60" } as const;
  return (
    <form className={styles.idrFields} onSubmit={submit}>
      <p className={styles.recordsNote}>
        We prepare the papers your bank usually asks for when the board changes who controls the HOA’s account:
        a board resolution, meeting minutes and a secretary’s certificate. Every question is optional. Anything you
        skip stays as a blank line you can fill in by hand.
      </p>
      <label style={label}>
        <span>What is your HOA’s name? <span style={hint}>(optional)</span></span>
        <span style={hint}>Use the name on the bank account, for example “Oak Ridge Homeowners Association”.</span>
        <input name="association" maxLength={150} />
      </label>
      <label style={label}>
        <span>Which state is your HOA in? <span style={hint}>(optional)</span></span>
        <span style={hint}>We add notes on your state’s rules.</span>
        <select name="state" defaultValue="">
          <option value="">Choose a state</option>
          {STATE_CODES.map((code) => <option key={code} value={code}>{stateName(code)}</option>)}
        </select>
      </label>
      <label style={label}>
        <span>Which bank holds the HOA’s account? <span style={hint}>(optional)</span></span>
        <span style={hint}>For example “Wells Fargo”.</span>
        <input name="bank" maxLength={120} />
      </label>
      <label style={label}>
        <span>Who should be able to sign and make payments on the account? <span style={hint}>(optional)</span></span>
        <span style={hint}>Usually two board members. One person per line, with their board title, for example “Jane Doe, President”.</span>
        <textarea className={styles.idrDraft} style={{ paddingBottom: 10 }} name="signers" rows={3} maxLength={600} />
      </label>
      <label style={label}>
        <span>Who should lose access to the account? <span style={hint}>(optional)</span></span>
        <span style={hint}>Usually the management company, for example “ABC Property Management”.</span>
        <input name="revoke" maxLength={300} />
      </label>
      {error ? <p role="alert">{error}</p> : null}
      <button className={styles.idrOpenMail} style={{ position: "static" }} disabled={busy} type="submit">
        {busy ? "Preparing…" : "Create bank papers"}
      </button>
    </form>
  );
}
