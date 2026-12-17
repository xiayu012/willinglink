"use client";

import { useState } from "react";
import styles from "./matter.module.css";

export function CommentForm({ keyParam, others }: { keyParam: string; others: number }) {
  const [name, setName] = useState("");
  const [text, setText] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [message, setMessage] = useState("");
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setState("sending");
    try {
      const res = await fetch("/api/matter/comment", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ key: decodeURIComponent(keyParam), name, text }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not send that.");
      setState("sent");
      setMessage(`Sent to ${data.sent} ${data.sent === 1 ? "person" : "people"} on this thread. Reload to see it here.`);
      setText("");
    } catch (error) {
      setState("error");
      setMessage(error instanceof Error ? error.message : "Could not send that.");
    }
  }
  return (
    <form className={styles.form} onSubmit={submit}>
      <label>
        Your name
        <input value={name} onChange={(event) => setName(event.target.value)} maxLength={80} placeholder="e.g. Ben Lee, Unit 5" />
      </label>
      <label>
        Add a comment
        <textarea value={text} onChange={(event) => setText(event.target.value)} maxLength={2000} required minLength={5} placeholder="Your comment will be emailed to everyone on this thread." />
      </label>
      <p className={styles.note}>Your comment is emailed to the {others} {others === 1 ? "person" : "people"} listed above and kept on this page. We do not check who you are, and the email says so. Replies with Reply all stay in the same thread.</p>
      <button className={styles.send} type="submit" disabled={state === "sending" || text.trim().length < 5}>
        {state === "sending" ? "Sending…" : "Send to everyone on the thread"}
      </button>
      {state === "sent" ? <p className={styles.ok}>{message}</p> : null}
      {state === "error" ? <p className={styles.err}>{message}</p> : null}
    </form>
  );
}
