"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import styles from "./home.module.css";

const providers = ["Gmail", "Outlook / Hotmail", "Other"];

const initialDraft = `Dear HOA Board,\n\nI am a homeowner in [community name / unit]. I would like to review the following financial records for [time period]:\n\n• The current approved annual budget\n• The most recent financial statements, including income and expenses and the balance sheet\n• The latest available reserve fund information and reserve study, if maintained\n\nPlease let me know how I can receive or inspect these records, whether any fee applies, and the expected timing. If any requested item is unavailable or cannot be shared, please let me know which item and why.\n\nThank you,\n[Your name]`;

export function RecordsRequestPreview() {
  const [provider, setProvider] = useState("");
  const [mobile, setMobile] = useState(false);
  const [draft, setDraft] = useState(initialDraft);

  useEffect(() => {
    const media = window.matchMedia("(pointer: coarse)");
    const update = () => setMobile(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  const params = new URLSearchParams({
    cc: "contact@fretgone.com",
    subject: "HOA Financial Records Request",
    body: draft,
  });
  const emailUrl =
    !mobile && provider === "Gmail"
      ? `https://mail.google.com/mail/?view=cm&fs=1&${params.toString()}`
      : !mobile && provider === "Outlook / Hotmail"
        ? `https://outlook.live.com/mail/0/deeplink/compose?${new URLSearchParams({
            cc: "contact@fretgone.com",
            subject: "HOA Financial Records Request",
            body: draft,
          }).toString()}`
        : `mailto:?${params.toString()}`;
  const opensWebMail =
    !mobile && (provider === "Gmail" || provider === "Outlook / Hotmail");

  return (
    <div className={styles.idrFields}>
      {!mobile && (
        <fieldset className={styles.idrProviders}>
          <legend>Which email provider do you use?</legend>
          <div>
            {providers.map((option) => (
              <label key={option}>
                <input
                  type="radio"
                  name="records-email-provider"
                  value={option}
                  checked={provider === option}
                  onChange={(event) => setProvider(event.target.value)}
                />
                {option}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <p className={styles.recordsNote}>
        What you can obtain and how long it takes depend on state law and your
        HOA’s governing documents.
      </p>
      <div className={styles.idrDraftWrap}>
        <textarea
          className={styles.idrDraft}
          aria-label="Editable financial records request email"
          rows={12}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
        />
        <a
          className={styles.idrOpenMail}
          href={emailUrl}
          target={opensWebMail ? "_blank" : undefined}
          rel={opensWebMail ? "noopener noreferrer" : undefined}
        >
          Open email draft <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}
