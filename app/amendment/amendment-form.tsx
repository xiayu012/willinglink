"use client";

import { type FormEvent, useRef, useState } from "react";
import { fillForm, usePrefill } from "@/app/use-prefill";
import { STATE_CODES, stateName } from "@/lib/fretgone/amendment/law";
import { TERMS, withTerms } from "@/lib/fretgone/amendment/terms";
import styles from "../settlement/settlement.module.css";

export function AmendmentForm() {
  // 首页搜索框导购问清的内容自动填进来（见 app/use-prefill.ts）；已经有字的栏位不动。
  const formRef = useRef<HTMLFormElement>(null);
  usePrefill("amendment", (v) => fillForm(formRef.current, { ownerName: v.name, boardEmail: v.to, community: v.hoaName, state: v.state, title: v.title, proposal: v.proposal }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError("");
    setBusy(true);
    const f = new FormData(event.currentTarget);
    const text = (n: string) => String(f.get(n) || "").trim();
    const units = text("totalUnits");
    try {
      const response = await fetch("/api/fretgone/amendment", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ownerName: text("ownerName"), ownerEmail: text("ownerEmail"), boardEmail: text("boardEmail"),
          community: text("community"), state: text("state"), title: text("title"), proposal: withTerms(text("proposal"), f.getAll("terms").map(String)),
          totalUnits: units ? Number(units) : null,
        }),
      });
      const result = await response.json();
      if (!response.ok || !result.id) throw new Error(result.error || "We couldn’t send your request. Please try again.");
      setSent(true);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Please try again.");
      setBusy(false);
    }
  }

  if (sent) {
    return <div className={styles.card}><p className={styles.lead}>Check your email. We sent you a link to confirm the request. Nothing goes to the Board until you confirm.</p></div>;
  }

  return (
    <form ref={formRef} className={styles.card} onSubmit={submit}>
      <div className={styles.fields}>
        <label>Your name<input name="ownerName" required minLength={2} maxLength={100} autoComplete="name" /></label>
        <label>Your email<input name="ownerEmail" type="email" required maxLength={254} autoComplete="email" /></label>
        <label>Board or management email<input name="boardEmail" type="email" required maxLength={254} /></label>
        <label>Community name<input name="community" required minLength={2} maxLength={150} /></label>
        <label>State
          <select name="state" defaultValue="" required>
            <option value="" disabled>Select a state</option>
            {STATE_CODES.map((code) => <option key={code} value={code}>{stateName(code)}</option>)}
          </select>
        </label>
        <label>Homes in the community <span className={styles.muted}>(optional)</span>
          <input name="totalUnits" type="number" min={1} max={100000} />
        </label>
      </div>
      <label>Short title<input name="title" required minLength={5} maxLength={200} placeholder="Allow ductless mini-split systems" /></label>
      <label>
        Full text of the change
        <textarea name="proposal" rows={8} required minLength={20} maxLength={7000}
          placeholder="Paste the exact wording of the provision as it would read after the amendment." />
      </label>
      <fieldset style={{ border: 0, padding: 0, margin: 0, display: "grid", gap: 10 }}>
        <legend style={{ padding: 0, marginBottom: 10 }}>If the change lets owners build or install something, tick what the text should also settle <span className={styles.muted}>(optional)</span></legend>
        {Object.entries(TERMS).map(([id, words]) => (
          <label key={id} style={{ display: "flex", gap: 10, alignItems: "flex-start", fontWeight: 400 }}>
            <input type="checkbox" name="terms" value={id} style={{ width: 18, minWidth: 18, height: 18, marginTop: 3 }} />
            <span>{words}</span>
          </label>
        ))}
      </fieldset>
      <p className={styles.muted}>
        We email the Board from FretGone and copy you. The email asks the Board to put the amendment to an owner vote, explains
        the formal steps in your state, and includes a petition owners can sign. This is not legal advice.
      </p>
      {error ? <p className={styles.error} role="alert">{error}</p> : null}
      <div className={styles.actions}>
        <button className={styles.primary} disabled={busy} type="submit">{busy ? "Sending…" : "Email the Board"}</button>
      </div>
    </form>
  );
}
