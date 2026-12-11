"use client";

import { DraftLinks } from "./webmail-links";
import { FillIn } from "./fill-in";
import { useEffect, useState } from "react";
import styles from "./home.module.css";

export function FinancialDiscussionPreview() {
  const [reference, setReference] = useState("");
  useEffect(() => { setReference(crypto.randomUUID()); }, []);
  // 2026-12-11：要填的放醒目的填写框，信里不留 [方括号]，没填就整段省掉。
  const letter = (v: Record<string, string>) => [
    "Dear HOA Board,",
    "",
    "Please forward this message to the homeowners, so they can discuss whether the expense below reflects a shared priority.",
    "Homeowners can send their views to contact@fretgone.com. Please keep the subject line.",
    ...(v.expense?.trim() ? ["", `Expense to discuss: ${v.expense.trim().replace(/\s+/g, " ")}`] : []),
    "",
    "Thank you,",
    ...(v.name?.trim() ? [v.name.trim()] : []),
  ].join("\n");
  const [values, setValues] = useState<Record<string, string>>({});
  const [draft, setDraft] = useState(letter({}));
  useEffect(() => setDraft(letter(values)), [values]);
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
      <FillIn fields={[{ key: "expense", label: "The expense (line item, amount)", multiline: true }, { key: "name", label: "Your name" }]} values={values} onChange={(k, v) => setValues((x) => ({ ...x, [k]: v }))} />
      <div className={styles.idrDraftWrap}>
        <textarea
          className={styles.idrDraft}
          aria-label="Editable homeowner discussion email"
          rows={12}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
        />
        <DraftLinks className={styles.idrOpenMail} cc={params.get("cc") ?? ""} subject={params.get("subject") ?? ""} body={params.get("body") ?? draft} disabled={!reference} />
      </div>
    </div>
  );
}
