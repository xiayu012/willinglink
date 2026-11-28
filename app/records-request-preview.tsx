"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import styles from "./home.module.css";

const providers = ["Gmail", "Outlook / Hotmail", "Other"];

const stateLaws: Record<string, { citation: string }> = {
  Arizona: { citation: "A.R.S. §33-1805" },
  California: { citation: "California Civil Code §§5200–5210" },
  Colorado: { citation: "C.R.S. §38-33.3-317" },
  Delaware: { citation: "25 Del. C. §81-318" },
  Florida: { citation: "Florida Statutes §720.303(4)–(5)" },
  Illinois: { citation: "765 ILCS 160/1-30" },
  Maryland: { citation: "Md. Code, Real Prop. §11B-112" },
  Nevada: { citation: "NRS §116.31175" },
};

function makeDraft(citation: string) {
  return `Dear HOA Board,\n\nPlease send the HOA’s current budget, latest financial statements, and available financial records from the past three years, as applicable under ${citation}. Electronic copies are fine.`;
}

export function RecordsRequestPreview() {
  const [state, setState] = useState("");
  const [provider, setProvider] = useState("");
  const [mobile, setMobile] = useState(false);
  const [drafts, setDrafts] = useState<Partial<Record<string, string>>>({});

  useEffect(() => {
    const media = window.matchMedia("(pointer: coarse)");
    const update = () => setMobile(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  const law = state ? stateLaws[state] : undefined;
  const draft = law ? drafts[state] ?? makeDraft(law.citation) : "";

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
      <div className={styles.recordsNote}>
        <p>Choose your state to draft the email.</p>
        <label>
          <span className="sr-only">Select your property state</span>
          <select
            value={state}
            onChange={(event) => setState(event.target.value)}
          >
            <option value="" disabled>
              Select your state
            </option>
            {Object.keys(stateLaws)
              .sort((a, b) => a.localeCompare(b))
              .map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
          </select>
        </label>
      </div>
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
      <div className={styles.idrDraftWrap}>
        <textarea
          className={styles.idrDraft}
          aria-label="Editable financial records request email"
          rows={8}
          value={draft}
          onChange={(event) => {
            setDrafts((previous) => ({
              ...previous,
              [state]: event.target.value,
            }));
          }}
          placeholder="Choose your state to prepare the email."
        />
        <a
          className={styles.idrOpenMail}
          href={emailUrl}
          aria-disabled={!state}
          onClick={(event) => {
            if (!state) event.preventDefault();
          }}
          target={opensWebMail ? "_blank" : undefined}
          rel={opensWebMail ? "noopener noreferrer" : undefined}
        >
          Open email draft <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}
