"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import styles from "./home.module.css";

export function FinancialDiscussionPreview() {
  const [reference, setReference] = useState("");
  useEffect(() => { setReference(crypto.randomUUID()); }, []);
  const [draft, setDraft] = useState(
    "Dear HOA Board,\n\nPlease forward this message to the homeowners so they can discuss whether the expense(s) below reflect a shared priority for our community. Please ask homeowners to send their views to contact@fretgone.com and keep the subject line when replying.\n\nFinancial record or expense to discuss:\n[Add the line item(s) or describe them]\n\nThank you,",
  );
  const params = new URLSearchParams({
    cc: "contact@fretgone.com",
    subject: `Homeowner discussion of HOA expenses [FG-${reference}]`,
    body: `${draft}\n\nDiscussion reference: FG-${reference}`,
  });

  return (
    <div className={styles.idrFields}>
      <p className={styles.recordsNote}>
        Ask your board to circulate a neutral discussion prompt to homeowners.
      </p>
      <div className={styles.idrDraftWrap}>
        <textarea
          className={styles.idrDraft}
          aria-label="Editable homeowner discussion email"
          rows={12}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
        />
        <a className={styles.idrOpenMail} href={reference ? `mailto:?${params}` : undefined} aria-disabled={!reference}>
          Open email draft <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}
