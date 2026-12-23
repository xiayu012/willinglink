import type { BoardView } from "@/lib/fretgone/owner-survey/view";
import styles from "../../violation/[key]/violation.module.css";

/** 各方案几户，条的长短按答了的户算；没回的单列，不算任何一边。 */
export function Results({ r }: { r: BoardView["result"] }) {
  return (
    <div className={styles.form}>
      {r.rows.map((x) => (
        <div key={x.n}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 16 }}><span>{x.text}</span><strong style={{ fontVariantNumeric: "tabular-nums" }}>{x.count}</strong></div>
          <div aria-hidden="true" style={{ height: 8, marginTop: 4, borderRadius: 4, background: "#e3e7e0", overflow: "hidden" }}><div style={{ height: "100%", width: `${r.answered ? (x.count / r.answered) * 100 : 0}%`, background: "#385144" }} /></div>
        </div>
      ))}
      <p className={styles.muted}>{r.answered} of {r.homes} homes answered. {r.missing > 0 && "Homes that did not answer are not counted for any choice."}</p>
    </div>
  );
}
