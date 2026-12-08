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

  return (
    <form className={styles.idrFields} onSubmit={submit}>
      <p className={styles.recordsNote}>All optional. Blanks stay as lines to fill in by hand.</p>
      <input name="association" maxLength={150} placeholder="Association name" aria-label="Association name" />
      <select name="state" defaultValue="" aria-label="State">
        <option value="">State</option>
        {STATE_CODES.map((code) => <option key={code} value={code}>{stateName(code)}</option>)}
      </select>
      <input name="bank" maxLength={120} placeholder="Bank" aria-label="Bank" />
      <textarea className={styles.idrDraft} style={{ paddingBottom: 10 }} name="signers" rows={2} maxLength={600}
        placeholder={"New signers, one per line\nJane Doe, President"} aria-label="New signers" />
      <input name="revoke" maxLength={300} placeholder="Remove authority from (e.g. management company)" aria-label="Remove authority from" />
      {error ? <p role="alert">{error}</p> : null}
      <button className={styles.idrOpenMail} style={{ position: "static" }} disabled={busy} type="submit">
        {busy ? "Preparing…" : "Create bank package"}
      </button>
    </form>
  );
}
