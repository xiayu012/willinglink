"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import { fillForm, usePrefill } from "@/app/use-prefill";
import { InspectionCamera } from "../inspection/inspection-camera";
import styles from "./settlement.module.css";

const states =
  "AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY".split(
    " "
  );
const labels = [
  "Alabama",
  "Alaska",
  "Arizona",
  "Arkansas",
  "California",
  "Colorado",
  "Connecticut",
  "Delaware",
  "District of Columbia",
  "Florida",
  "Georgia",
  "Hawaii",
  "Idaho",
  "Illinois",
  "Indiana",
  "Iowa",
  "Kansas",
  "Kentucky",
  "Louisiana",
  "Maine",
  "Maryland",
  "Massachusetts",
  "Michigan",
  "Minnesota",
  "Mississippi",
  "Missouri",
  "Montana",
  "Nebraska",
  "Nevada",
  "New Hampshire",
  "New Jersey",
  "New Mexico",
  "New York",
  "North Carolina",
  "North Dakota",
  "Ohio",
  "Oklahoma",
  "Oregon",
  "Pennsylvania",
  "Rhode Island",
  "South Carolina",
  "South Dakota",
  "Tennessee",
  "Texas",
  "Utah",
  "Vermont",
  "Virginia",
  "Washington",
  "West Virginia",
  "Wisconsin",
  "Wyoming",
];

export const fileAccept = ".pdf,.jpg,.jpeg,.png,.webp,.eml,.txt";

export function attachmentError(files: File[]) {
  if (files.some((file) => !/\.(pdf|jpe?g|png|webp|eml|txt)$/i.test(file.name))) {
    return "Choose a PDF, photo, saved email (.eml), or text file (.txt).";
  }
  if (
    files.length > 6 ||
    files.reduce((bytes, file) => bytes + file.size, 0) > 4 * 1024 * 1024
  ) {
    return "Choose up to six files totaling 4 MB or less.";
  }
  return "";
}

export function ClaimIntake({
  cameraAvailable,
  cameraUnavailableReason,
}: {
  cameraAvailable: boolean;
  cameraUnavailableReason: string | null;
}) {
  // 首页搜索框导购问清的内容自动填进来（见 app/use-prefill.ts）；已经有字的栏位不动。
  const formRef = useRef<HTMLFormElement>(null);
  usePrefill("settlement", (v) => fillForm(formRef.current, { state: v.state, summary: v.summary, hoaEmail: v.to }));
  const [files, setFiles] = useState<File[]>([]);
  const [showCamera, setShowCamera] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);

  function addFiles(added: File[]) {
    const combined = [...files, ...added];
    const problem = attachmentError(combined);
    setError(problem);
    if (problem) return;
    setFiles(combined);
    setShowCamera(false);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError("");
    setBusy(true);
    const data = new FormData(event.currentTarget);
    for (const file of files) data.append("files", file);
    try {
      const response = await fetch("/api/fretgone/settlement", {
        method: "POST",
        body: data,
      });
      const result = await response.json();
      if (!response.ok || !result.caseId || !result.accessToken) {
        throw new Error(
          result.error || "We couldn’t start your claim. Please try again."
        );
      }
      window.location.assign(
        `/settlement/${encodeURIComponent(result.caseId)}#key=${encodeURIComponent(result.accessToken)}`
      );
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Please try again.");
      setBusy(false);
    }
  }

  return (
    <form ref={formRef} className={styles.card} method="post" onSubmit={submit}>
      <div className={styles.fields}>
        <label>
          Your email
          <input
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={254}
          />
        </label>
        <label>
          Property state
          <select name="state" defaultValue="" required>
            <option value="" disabled>
              Select a state
            </option>
            {states.map((code, index) => (
              <option key={code} value={code}>
                {labels[index]}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label>
        What happened?
        <textarea
          name="summary"
          rows={5}
          minLength={10}
          required
          maxLength={8_000}
          placeholder="What was damaged, and when did you first notice it?"
        />
      </label>
      <label>
        HOA email <span className={styles.muted}>(optional)</span>
        <input name="hoaEmail" type="email" maxLength={254} />
      </label>
      <section className={styles.attachments} aria-labelledby="attach-title">
        <h2 id="attach-title">Add what you have</h2>
        <p>
          Photos, a repair quote, an inspection report, HOA rules, or a past
          email. You can add more later.
        </p>
        <p className={styles.muted}>
          Up to 6 files, 4 MB total. PDF, JPG, PNG, WebP, or EML.
        </p>
        {cameraAvailable && (
          <p className={styles.muted}>
            Live photo tips send camera previews to Google Gemini. Google may
            use them to improve its services.
          </p>
        )}
        <label className={styles.fileLabel}>
          Choose files
          <input
            type="file"
            multiple
            accept={fileAccept}
            onChange={(event) => {
              addFiles(Array.from(event.target.files || []));
              event.target.value = "";
            }}
          />
        </label>
        {cameraAvailable && (
          <button
            className={styles.secondary}
            type="button"
            onClick={() => setShowCamera(!showCamera)}
          >
            {showCamera ? "Close camera" : "Take a photo with live tips"}
          </button>
        )}
        {showCamera && (
          <div className={styles.camera}>
            <InspectionCamera
              available={cameraAvailable}
              unavailableReason={cameraUnavailableReason}
              onSelectPhoto={(photo) => addFiles([photo])}
            />
          </div>
        )}
        {files.length > 0 && (
          <ul className={styles.fileList}>
            {files.map((file, index) => (
              <li key={`${file.name}-${file.lastModified}-${index}`}>
                <span>{file.name}</span>
                <button
                  type="button"
                  className={styles.textButton}
                  aria-label={`Remove ${file.name}`}
                  onClick={() => {
                    setFiles(files.filter((_, position) => position !== index));
                    setError("");
                  }}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      <noscript>Enable JavaScript to start your claim.</noscript>
      <button className={styles.primary} type="submit" disabled={!ready || busy}>
        {busy ? "Starting claim…" : "Start my claim"}
      </button>
    </form>
  );
}
