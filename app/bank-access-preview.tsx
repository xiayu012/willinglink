"use client";

import { DraftLinks } from "./webmail-links";
import { useEffect, useState } from "react";
import styles from "./home.module.css";

// 首页浮层：和 IDR/ADR、费用讨论一样，网页上只给一封可改的邮件草稿。
// 发起人用自己的邮箱发给其他董事并抄送 contact@；收信程序据此安排会议（jimmy 2026-12-08）。
const send = (step: string, ref: string) => {
  const data = JSON.stringify({ step, ref });
  if (!navigator.sendBeacon?.("/api/fretgone/event", new Blob([data], { type: "application/json" }))) {
    fetch("/api/fretgone/event", { method: "POST", headers: { "content-type": "application/json" }, body: data, keepalive: true }).catch(() => {});
  }
};
const pad = (n: number) => String(n).padStart(2, "0");

export function BankAccessPreview() {
  const [reference, setReference] = useState("");
  const [draft, setDraft] = useState("");
  useEffect(() => {
    const ref = crypto.randomUUID();
    setReference(ref);
    // 浮层随首页一起渲染，只在真正打开（#bank-access-preview）时记一次。
    let sent = false;
    const onHash = () => { if (!sent && location.hash === "#bank-access-preview") { sent = true; send("draft_open", ref); } };
    onHash();
    window.addEventListener("hashchange", onHash);
    const d = new Date(Date.now() + 5 * 864e5);
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    setDraft(
      "Directors,\n\n" +
      "We need to update who can sign on the association's bank account. That takes a short board meeting, about 10 minutes. " +
      "FretGone (copied) sends the notice and link; its AI host runs the vote.\n\n" +
      `Meeting time: ${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} 7:00 PM ${tz}\n` +
      "(Keep at least 4 days' notice.)",
    );
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  const params = new URLSearchParams({
    cc: "contact@fretgone.com",
    subject: `Board meeting about our bank account [FG-BM-${reference}]`,
    body: draft,
  });

  return (
    <div className={styles.idrFields}>
      <p className={styles.recordsNote}>
        Send this to the other directors from your own email. Add their addresses in the To line.
      </p>
      <div className={styles.idrDraftWrap}>
        <textarea
          className={styles.idrDraft}
          aria-label="Editable email to the other directors"
          rows={9}
          ref={(el) => { if (el) { el.style.height = "auto"; el.style.height = `${el.scrollHeight + 2}px`; } }}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
        />
        <DraftLinks className={styles.idrOpenMail} cc="contact@fretgone.com" subject={params.get("subject") ?? ""} body={draft} disabled={!reference} onOpen={() => reference && send("draft_click", reference)} />
      </div>
    </div>
  );
}
