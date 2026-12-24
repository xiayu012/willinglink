"use client";

import type { BoardView } from "@/lib/fretgone/owner-survey/view";
import styles from "../../violation/[key]/violation.module.css";

/** 凑够几户写了经过：合成一封给董事会的联名信（2026-12-24）。用首页现成的联名信，填好带过去。 */
export function Joint({ v, joint }: { v: BoardView; joint: NonNullable<BoardView["joint"]> }) {
  const open = () => {
    sessionStorage.setItem("fg-prefill:group-action", JSON.stringify({ goal: "request", audience: "board", hoaName: v.hoa, name: joint.name, to: joint.to, accounts: joint.accounts.join("\n") }));
    location.assign("/#group-action-preview");
  };
  return (
    <section className={styles.card}>
      <h2>{joint.accounts.length} homes wrote what happened</h2>
      <p>Put their accounts into one letter to the board. It carries no names or units; you add only the owners who agree to sign. Read each account first and take out anything that points to who wrote it.</p>
      <div className={styles.actions}><button type="button" className={styles.primary} onClick={open}>Write one joint letter</button></div>
    </section>
  );
}
