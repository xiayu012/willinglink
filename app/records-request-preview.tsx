"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import styles from "./home.module.css";

const providers = ["Gmail", "Outlook / Hotmail", "Other"];

const stateLaws: Record<string, string> = {
  Arizona: "A.R.S. §33-1805",
  California: "California Civil Code §§5200–5210",
  Colorado: "C.R.S. §38-33.3-317",
  Delaware: "25 Del. C. §81-318",
  Florida: "Florida Statutes §720.303(4)–(5)",
  Illinois: "765 ILCS 160/1-30",
  Maryland: "Md. Code, Real Prop. §11B-112",
  Nevada: "NRS §116.31175",
};

const states = [
  "Alabama", "Alaska", "Arizona", "Arkansas", "California", "Colorado",
  "Connecticut", "Delaware", "Florida", "Georgia", "Hawaii", "Idaho",
  "Illinois", "Indiana", "Iowa", "Kansas", "Kentucky", "Louisiana",
  "Maine", "Maryland", "Massachusetts", "Michigan", "Minnesota",
  "Mississippi", "Missouri", "Montana", "Nebraska", "Nevada",
  "New Hampshire", "New Jersey", "New Mexico", "New York",
  "North Carolina", "North Dakota", "Ohio", "Oklahoma", "Oregon",
  "Pennsylvania", "Rhode Island", "South Carolina", "South Dakota",
  "Tennessee", "Texas", "Utah", "Vermont", "Virginia", "Washington",
  "West Virginia", "Wisconsin", "Wyoming",
];

function makeDraft(state: string) {
  const citation = stateLaws[state];
  const legalReference = citation
    ? `\n\nFor reference, ${citation} addresses access to association records.`
    : "";

  return `Dear HOA Board,\n\nCould you send me the current budget, latest financial statements, and any financial records available for the past three years? If the records are online or available to review in person, please let me know where I can find them.${legalReference}\n\nThank you.`;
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

  const draft = state ? drafts[state] ?? makeDraft(state) : "";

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
            {states.map((name) => (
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
