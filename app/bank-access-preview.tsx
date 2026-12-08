"use client";

import { type FormEvent, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import styles from "./home.module.css";

// 首页浮层：不要表格（jimmy 2026-12-08），点一下直接生成通用文件，空处打印后手写。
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
        body: "{}",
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
      <p className={styles.recordsNote}>
        We prepare the papers banks usually ask for when the board changes who controls the HOA’s account: a board
        resolution, meeting minutes and a secretary’s certificate. Names and details are left blank to fill in by hand.
      </p>
      {error ? <p role="alert">{error}</p> : null}
      <button className={styles.idrOpenMail} style={{ position: "static" }} disabled={busy} type="submit">
        {busy ? "Preparing…" : "Create bank papers"}
      </button>
    </form>
  );
}
