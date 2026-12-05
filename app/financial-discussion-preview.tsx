"use client";

import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import styles from "./home.module.css";

export function FinancialDiscussionPreview() {
  const [draft, setDraft] = useState(
    "Dear HOA Board,\n\nPlease forward this message to the homeowners so they can discuss whether the expense(s) below reflect a shared priority for our community.\n\nFinancial record or expense to discuss:\n[Add the line item(s) or describe them]\n\nPlease share the responses with the community and include the range of views in the board’s consideration. This discussion is intended to gather homeowner perspectives; it does not assume that an expense was improper.\n\nThank you,",
  );
  const params = new URLSearchParams({
    cc: "contact@fretgone.com",
    subject: "Homeowner discussion of HOA expenses",
    body: draft,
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
        <a className={styles.idrOpenMail} href={`mailto:?${params}`}>
          Open email draft <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}
