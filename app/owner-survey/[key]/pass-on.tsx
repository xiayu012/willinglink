"use client";

import { useState } from "react";
import type { BoardView } from "@/lib/fretgone/owner-survey/view";
import styles from "../../violation/[key]/violation.module.css";

/** 名单上没有的邻居：把这段话转出去，他们自己加进来（2026-12-23）。 */
export function PassOn({ pass }: { pass: NonNullable<BoardView["pass"]> }) {
  const [copied, setCopied] = useState(false);
  const copy = () => navigator.clipboard.writeText(pass.text).then(() => setCopied(true), () => setCopied(false));
  return (
    <section className={styles.card}>
      <h2>Reach the homes not on your list</h2>
      <p>Pass this note on by email, in the owners’ group, or on paper at the door. Neighbors add their own home, and each gets its own page.</p>
      <div className={styles.letter}>{pass.text}</div>
      <div className={styles.actions}>
        <button type="button" className={styles.primary} onClick={copy}>{copied ? "Copied" : "Copy the note"}</button>
        <a className={styles.secondary} href={`mailto:?subject=${encodeURIComponent("A question for every owner")}&body=${encodeURIComponent(pass.text)}`}>Email it</a>
      </div>
    </section>
  );
}
