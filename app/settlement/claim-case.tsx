"use client";

import Link from "next/link";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { InspectionCamera } from "../inspection/inspection-camera";
import { attachmentError, fileAccept } from "./claim-intake";
import styles from "./settlement.module.css";

type Claim = {
  state: string;
  summary: string;
  hoaEmail?: string | null;
  forwardAddress?: string | null;
  version: number;
  status: string;
  ownerVerified: boolean;
  draft?: Draft & { version: number };
  agreement?: string;
  emailDeliveryPending?: boolean;
  signedAgreementAvailable?: boolean;
  proposalExpired?: boolean;
  offer?: {
    cents: number;
    paymentDue: string;
    scope: string;
    repairResponsibility: string;
  };
  evidence: Array<{ id: string; name: string; type: string }>;
  events: Array<{ type: string; at: string; text?: string }>;
  analysis?: {
    ownerSummary: string;
    missingEvidence: string[];
    comparisons?: unknown[];
    comparisonSources?: { title: string; url: string }[];
    proposal: {
      recommendedCents: number;
      lowCents: number;
      highCents: number;
    } | null;
  };
};

type Draft = { to?: string; subject: string; text: string };
type CaseAction =
  | {
      action: "offer";
      text: string;
      scope: string;
      paymentDue: string;
      repairResponsibility: string;
    }
  | { action: "message" | "hoa_email" | "verify_owner"; text: string }
  | {
      action:
        | "request_analysis"
        | "request_verification"
        | "draft_email"
        | "send_email"
        | "check_email_delivery"
        | "agreement"
        | "payment_received";
    };

const dollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

function displayStatus(value: string) {
  return value
    .replaceAll("_", " ")
    .replace(/^./, (letter) => letter.toUpperCase());
}

export function ClaimCase({
  caseId,
  cameraAvailable,
  cameraUnavailableReason,
}: {
  caseId: string;
  cameraAvailable: boolean;
  cameraUnavailableReason: string | null;
}) {
  const [claim, setClaim] = useState<Claim | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [photos, setPhotos] = useState<File[]>([]);
  const [showCamera, setShowCamera] = useState(false);
  const token = useRef("");
  const endpoint = `/api/fretgone/settlement/${encodeURIComponent(caseId)}`;

  useEffect(() => {
    const storageKey = `fretgone-claim-${caseId}`;
    const incoming = new URLSearchParams(location.hash.slice(1)).get("key");
    try {
      if (incoming) sessionStorage.setItem(storageKey, incoming);
      token.current = incoming || sessionStorage.getItem(storageKey) || "";
    } catch {
      token.current = incoming || "";
    }
    if (!token.current) {
      setError(
        "Open the private link you received when you started your claim."
      );
      return;
    }
    const controller = new AbortController();
    setError("");
    void fetch(endpoint, {
      headers: { Authorization: `Bearer ${token.current}` },
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok)
          throw new Error(
            "We couldn’t open this claim. Check your private link and try again."
          );
        setClaim((await response.json()) as Claim);
      })
      .catch((caught: unknown) => {
        if (!controller.signal.aborted) {
          setError(
            caught instanceof Error
              ? caught.message
              : "We couldn’t open this claim."
          );
        }
      });
    return () => controller.abort();
  }, [caseId, endpoint]);

  async function update(action: CaseAction | FormData) {
    if (!claim || busy) return false;
    setError("");
    setNotice("");
    setBusy(true);
    const multipart = action instanceof FormData;
    if (multipart) action.set("version", String(claim.version));
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token.current}`,
          ...(!multipart && { "Content-Type": "application/json" }),
        },
        body: multipart
          ? action
          : JSON.stringify({ version: claim.version, ...action }),
      });
      const payload = await response.json();
      const latest = await fetch(endpoint, {
        headers: { Authorization: `Bearer ${token.current}` },
      });
      if (latest.ok) setClaim((await latest.json()) as Claim);
      if (!response.ok) {
        throw new Error(
          payload.error || "We couldn’t update the claim. Please try again."
        );
      }
      if (!latest.ok)
        throw new Error(
          "Your update was received. Refresh to see the latest claim."
        );
      setNotice(
        !multipart && action.action === "request_verification"
          ? "Check your email for the verification code."
          : "Claim updated."
      );
      return true;
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Please try again.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function refreshClaim() {
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch(endpoint, {
        headers: { Authorization: `Bearer ${token.current}` },
      });
      if (!response.ok) {
        throw new Error("We couldn’t refresh this claim. Try again.");
      }
      setClaim((await response.json()) as Claim);
      setNotice("Claim refreshed.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function download(query: URLSearchParams, filename: string) {
    if (busy) return;
    setError("");
    setBusy(true);
    try {
      const response = await fetch(`${endpoint}?${query}`, {
        headers: { Authorization: `Bearer ${token.current}` },
      });
      if (!response.ok)
        throw new Error("The file couldn’t be downloaded. Please try again.");
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30_000);
    } catch (error) {
      setError(error instanceof Error ? error.message : "The download failed.");
    } finally {
      setBusy(false);
    }
  }

  async function note(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const text = String(new FormData(form).get("text") || "").trim();
    if (text && (await update({ action: "message", text }))) form.reset();
  }

  async function addEvidence(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const files = data
      .getAll("files")
      .filter(
        (entry): entry is File => entry instanceof File && entry.size > 0
      );
    files.push(...photos);
    const problem = attachmentError(files);
    if (problem || !files.length) {
      setError(problem || "Choose a file first.");
      return;
    }
    data.delete("files");
    for (const file of files) data.append("files", file);
    if (await update(data)) {
      form.reset();
      setPendingFiles([]);
      setPhotos([]);
      setShowCamera(false);
    }
  }

  function setHoaEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get("text");
    if (typeof value === "string")
      void update({ action: "hoa_email", text: value });
  }

  function offer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    void update({
      action: "offer",
      text: String(data.get("amount") || ""),
      scope: String(data.get("scope") || ""),
      paymentDue: String(data.get("paymentDue") || ""),
      repairResponsibility: String(data.get("repairResponsibility") || ""),
    });
  }

  async function copyLink() {
    const url = new URL(location.pathname, location.origin);
    url.hash = new URLSearchParams({ key: token.current }).toString();
    try {
      await navigator.clipboard.writeText(url.href);
      setNotice("Private claim link copied.");
    } catch {
      location.hash = url.hash;
      setNotice("Copy the private link from your address bar.");
    }
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link className={styles.brand} href="/">
          FretGone.
        </Link>
        <Link href="/">Back to services</Link>
      </header>
      <h1>Your property damage claim</h1>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      {notice && <p role="status">{notice}</p>}
      {!claim && !error && <p role="status">Opening your claim…</p>}
      {claim && (
        <>
          <p className={styles.lead}>
            {displayStatus(claim.status)} · {claim.state} · Keep this link
            private.{" "}
            <button
              className={styles.textButton}
              type="button"
              onClick={() => void copyLink()}
            >
              Copy link
            </button>{" "}
            <button
              className={styles.textButton}
              type="button"
              disabled={busy}
              onClick={() => void refreshClaim()}
            >
              Refresh claim
            </button>
          </p>
          <section className={styles.card}>
            <h2>{claim.analysis ? "Your claim review" : "What you shared"}</h2>
            <p>{claim.analysis?.ownerSummary || claim.summary}</p>
            {claim.analysis?.proposal && (
              <p>
                Suggested request{" "}
                <strong>
                  {dollars.format(
                    claim.analysis.proposal.recommendedCents / 100
                  )}
                </strong>{" "}
                ({dollars.format(claim.analysis.proposal.lowCents / 100)} to{" "}
                {dollars.format(claim.analysis.proposal.highCents / 100)}).
              </p>
            )}
            {claim.analysis?.proposal && !claim.analysis.comparisons?.length && (
              <p>This estimate has no verified case comparison to show.</p>
            )}
            {Boolean(claim.analysis?.comparisonSources?.length) && (
              <details>
                <summary>Comparable case sources</summary>
                <ul>
                  {claim.analysis?.comparisonSources?.map((source) => (
                    <li key={source.url}>
                      <a href={source.url} target="_blank" rel="noreferrer">
                        {source.title}
                      </a>
                    </li>
                  ))}
                </ul>
              </details>
            )}
            {claim.analysis && claim.analysis.missingEvidence.length > 0 && (
              <>
                <h3>What would help next</h3>
                <ul className={styles.timeline}>
                  {claim.analysis.missingEvidence.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </>
            )}
            <button
              className={styles.secondary}
              type="button"
              disabled={busy}
              onClick={() => void update({ action: "request_analysis" })}
            >
              {claim.analysis ? "Update review" : "Review my claim"}
            </button>
          </section>

          <section className={styles.card}>
            <h2>Evidence</h2>
            {claim.evidence.length > 12 && (
              <p>
                Each review uses the 12 most recent files. All files remain
                available below.
              </p>
            )}
            {claim.forwardAddress && (
              <p>
                Forward relevant emails to{" "}
                <a href={`mailto:${claim.forwardAddress}`}>
                  {claim.forwardAddress}
                </a>
                .
              </p>
            )}
            {claim.evidence.length > 0 && (
              <ul className={styles.timeline}>
                {claim.evidence.map((item) => (
                  <li key={item.id}>
                    <button
                      className={styles.secondary}
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void download(
                          new URLSearchParams({ evidence: item.id }),
                          item.name || "evidence"
                        )
                      }
                    >
                      {item.name || "Download evidence"}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {claim.status !== "closed" && cameraAvailable && (
              <>
                <button
                  className={styles.secondary}
                  type="button"
                  disabled={busy}
                  onClick={() => setShowCamera(!showCamera)}
                >
                  {showCamera ? "Close camera" : "Take a photo with live tips"}
                </button>
                {showCamera && (
                  <div className={styles.camera}>
                    <p className={styles.muted}>
                      Live photo tips send camera previews to Google Gemini. Google
                      may use them to improve its services.
                    </p>
                    <InspectionCamera
                      available={cameraAvailable}
                      unavailableReason={cameraUnavailableReason}
                      onSelectPhoto={(photo) => {
                        const problem = attachmentError([...pendingFiles, ...photos, photo]);
                        if (problem) {
                          setError(problem);
                          return;
                        }
                        setError("");
                        setPhotos([...photos, photo]);
                        setShowCamera(false);
                      }}
                    />
                  </div>
                )}
              </>
            )}
            <form className={styles.actions} onSubmit={addEvidence}>
              <label className={styles.fileLabel}>
                Add files
                <input
                  type="file"
                  name="files"
                  accept={fileAccept}
                  multiple
                  required={photos.length === 0}
                  onChange={(event) =>
                    setPendingFiles(Array.from(event.target.files || []))
                  }
                />
              </label>
              <button
                className={styles.secondary}
                type="submit"
                disabled={busy}
              >
                Upload
              </button>
              {pendingFiles.length > 0 && (
                <p>{pendingFiles.map((file) => file.name).join(", ")}</p>
              )}
              {photos.length > 0 && (
                <ul className={styles.fileList}>
                  {photos.map((photo, index) => (
                    <li key={`${photo.name}-${index}`}>
                      <span>{photo.name}</span>
                      <button
                        type="button"
                        className={styles.textButton}
                        disabled={busy}
                        aria-label={`Remove ${photo.name}`}
                        onClick={() => setPhotos(photos.filter((_, position) => index !== position))}
                      >
                        Remove
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </form>
            <form className={styles.timeline} onSubmit={note}>
              <label>
                Add a private note
                <textarea name="text" rows={3} maxLength={8_000} required />
              </label>
              <button
                className={styles.secondary}
                type="submit"
                disabled={busy}
              >
                Save note
              </button>
            </form>
          </section>

          <section className={styles.card}>
            <h2>Proposal to your HOA</h2>
            {claim.status !== "closed" && !claim.ownerVerified && (
              <form
                className={styles.timeline}
                onSubmit={(event) => {
                  event.preventDefault();
                  const text = String(
                    new FormData(event.currentTarget).get("code") || ""
                  );
                  void update({ action: "verify_owner", text });
                }}
              >
                <p>Verify your email before we contact your HOA.</p>
                <button
                  className={styles.secondary}
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void update({ action: "request_verification" })
                  }
                >
                  Email me a verification code
                </button>
                <label>
                  Verification code{" "}
                  <input
                    name="code"
                    autoComplete="one-time-code"
                    required
                    maxLength={16}
                  />
                </label>
                <button
                  className={styles.secondary}
                  type="submit"
                  disabled={busy}
                >
                  Verify email
                </button>
              </form>
            )}
            {claim.offer && (
              <p>
                Saved proposal{" "}
                <strong>{dollars.format(claim.offer.cents / 100)}</strong>, due{" "}
                {claim.offer.paymentDue}.
              </p>
            )}
            {claim.status === "gathering_evidence" && (
              <form
                className={styles.timeline}
                onSubmit={setHoaEmail}
                key={claim.hoaEmail ?? ""}
              >
                <label>
                  HOA email{" "}
                  <input
                    name="text"
                    type="email"
                    defaultValue={claim.hoaEmail || ""}
                    required
                    maxLength={254}
                  />
                </label>
                <button
                  className={styles.secondary}
                  type="submit"
                  disabled={busy}
                >
                  Save HOA email
                </button>
              </form>
            )}
            {["gathering_evidence", "negotiating"].includes(claim.status) && (
              <>
                {claim.proposalExpired && (
                  <p>The payment date has passed. Choose a new date and send the revised proposal to your HOA.</p>
                )}
                <form
                  className={styles.timeline}
                  onSubmit={offer}
                  key={JSON.stringify(claim.offer ?? null)}
                >
                  <div className={styles.fields}>
                    <label>
                      Proposed payment (USD)
                      <input
                        name="amount"
                        type="number"
                        min="0.01"
                        step="0.01"
                        defaultValue={
                          claim.offer ? (claim.offer.cents / 100).toFixed(2) : undefined
                        }
                        required
                      />
                    </label>
                    <label>
                      Proposed payment date
                      <input
                        type="date"
                        name="paymentDue"
                        defaultValue={claim.offer?.paymentDue}
                        required
                      />
                    </label>
                  </div>
                  <label>
                    What the proposed agreement covers
                    <textarea
                      name="scope"
                      defaultValue={claim.offer?.scope}
                      rows={2}
                      required
                      maxLength={2_000}
                    />
                  </label>
                  <label>
                    Who handles the repairs
                    <textarea
                      name="repairResponsibility"
                      defaultValue={claim.offer?.repairResponsibility}
                      rows={2}
                      required
                      maxLength={2_000}
                    />
                  </label>
                  <button
                    className={styles.secondary}
                    type="submit"
                    disabled={busy}
                  >
                    {claim.offer ? "Save revised proposal" : "Save proposal"}
                  </button>
                </form>
                <button
                  className={styles.secondary}
                  type="button"
                  disabled={busy}
                  onClick={() => void update({ action: "draft_email" })}
                >
                  Prepare HOA email
                </button>
                {claim.draft?.version === claim.version && (
                  <>
                    <p>
                      <strong>{claim.draft.subject}</strong>
                      {claim.draft.to && ` · To ${claim.draft.to}`}
                    </p>
                    <div className={styles.draft}>{claim.draft.text}</div>
                    <button
                      className={styles.primary}
                      type="button"
                      disabled={busy || !claim.ownerVerified}
                      onClick={() => void update({ action: "send_email" })}
                    >
                      Send this email
                    </button>
                  </>
                )}
              </>
            )}
          </section>

          <section className={styles.card}>
            <h2>Agreement and payment</h2>
            {claim.emailDeliveryPending && (
              <div className={styles.actions}>
                <button
                  className={styles.secondary}
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void update({ action: "check_email_delivery" })
                  }
                >
                  Check if the HOA email was sent
                </button>
              </div>
            )}
            {claim.status === "negotiating" && (
              <p>Once your HOA accepts by email, you can prepare the agreement.</p>
            )}
            <div className={styles.actions}>
              {claim.status === "agreement_ready" && !claim.agreement && (
                <button
                  className={styles.secondary}
                  type="button"
                  disabled={busy}
                  onClick={() => void update({ action: "agreement" })}
                >
                  Prepare agreement
                </button>
              )}
              {claim.agreement && claim.status !== "negotiating" && (
                <button
                  className={styles.secondary}
                  type="button"
                  disabled={busy}
                  onClick={() => void download(
                    new URLSearchParams({ document: "agreement" }),
                    "settlement-agreement.pdf"
                  )}
                >
                  Download agreement PDF
                </button>
              )}
            </div>
            {claim.agreement && claim.status !== "negotiating" && (
              <>
                <div className={styles.draft}>{claim.agreement}</div>
              </>
            )}
            {claim.status === "closed" ? (
              <p>You confirmed receiving the HOA’s payment. This claim is closed.</p>
            ) : claim.status === "awaiting_payment" ? (
              <p>Confirm here once you’ve received payment from your HOA.</p>
            ) : null}
            {claim.status === "awaiting_signatures" && (
              <>
                <p>Attach the downloaded PDF to your email conversation with the HOA. Sign it however you both prefer, then upload one PDF with both signatures.</p>
                <form className={styles.timeline} onSubmit={async (event) => {
                  event.preventDefault();
                  const form = event.currentTarget;
                  const data = new FormData(form);
                  data.set("action", "upload_signed_agreement");
                  if (await update(data)) form.reset();
                }}>
                  <label>
                    Signed agreement PDF (up to 4 MB)
                    <input name="files" type="file" accept=".pdf,application/pdf" required />
                  </label>
                  <label>
                    <input name="bothSigned" type="checkbox" value="yes" required />
                    {" "}Both parties signed this agreement.
                  </label>
                  {!claim.ownerVerified && <p>Verify your email above to upload the signed agreement.</p>}
                  <button className={styles.primary} type="submit" disabled={busy || !claim.ownerVerified}>
                    Upload signed agreement
                  </button>
                </form>
              </>
            )}
            {claim.signedAgreementAvailable && (
              <button
                className={styles.secondary}
                type="button"
                disabled={busy}
                onClick={() =>
                  void download(
                    new URLSearchParams({ document: "signed" }),
                    "signed-settlement.pdf"
                  )
                }
              >
                Download signed agreement
              </button>
            )}
            {claim.status === "awaiting_payment" && (
              <button
                className={styles.secondary}
                type="button"
                disabled={busy}
                onClick={() => void update({ action: "payment_received" })}
              >
                Confirm I’ve been paid
              </button>
            )}
          </section>

          <section className={styles.card}>
            <h2>Claim activity</h2>
            {claim.events.length === 0 ? (
              <p>Email replies and claim updates will appear here.</p>
            ) : (
              <ol className={styles.timeline}>
                {claim.events.map((event, index) => (
                  <li key={`${event.at}-${index}`}>
                    <strong>{displayStatus(event.type)}</strong>{" "}
                    <time className={styles.muted} dateTime={event.at}>
                      {new Date(event.at).toLocaleString()}
                    </time>
                    {event.text && <p>{event.text}</p>}
                  </li>
                ))}
              </ol>
            )}
          </section>
        </>
      )}
    </main>
  );
}
