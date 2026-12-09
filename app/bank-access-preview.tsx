"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight } from "lucide-react";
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
      "Dear fellow directors,\n\n" +
      "I'd like us to hold a short online board meeting (about 15 minutes) to update who can sign on the association's bank account. " +
      "FretGone, copied here, will send each of us the meeting notice, a Google Meet link and a page where we each vote by name. " +
      "Afterwards it fills in the resolution, minutes and secretary's certificate for the bank.\n\n" +
      `Meeting time: ${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} 7:00 PM ${tz}\n` +
      "(Change the date or time if you like; keep at least 4 days' notice.)\n\nThank you,",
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
          rows={12}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
        />
        <a className={styles.idrOpenMail} href={reference ? `mailto:?${params}` : undefined} aria-disabled={!reference} onClick={() => reference && send("draft_click", reference)}>
          Open email draft <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}
