import { MANY_NOTE } from "@/workers/gmail/owner-survey-count.mjs";
import type { BoardView } from "@/lib/fretgone/owner-survey/view";
import styles from "../../violation/[key]/violation.module.css";

/** 各方案几户（可以选多个时是多少户接受它），条的长短按答了的户算；没回的单列，不算任何一边。 */
export function Results({ r, choices }: { r: BoardView["result"]; choices: BoardView["choices"] }) {
  return (
    <div className={styles.form}>
      {r.rows.map((x) => {
        const pic = choices.find((c) => c.n === x.n)?.pic;
        return (
        <div key={x.n}>
          {pic && <img src={pic} alt={`Picture of “${x.text}”`} className={styles.surveyPic} style={{ maxHeight: 160 }} />}
          <div style={{ display: "flex", justifyContent: "space-between", gap: 16 }}><span>{x.text}</span><strong style={{ fontVariantNumeric: "tabular-nums", whiteSpace: r.many ? "nowrap" : undefined }}>{x.count}{r.many && x.n > 0 && (x.count === 1 ? " home accepts it" : " homes accept it")}</strong></div>
          <div aria-hidden="true" style={{ height: 8, marginTop: 4, borderRadius: 4, background: "#dbe6ec", overflow: "hidden" }}><div style={{ height: "100%", width: `${r.answered ? (x.count / r.answered) * 100 : 0}%`, background: "#09364e" }} /></div>
        </div>
        );
      })}
      {r.many && <p className={styles.muted}>{MANY_NOTE}</p>}
      <p className={styles.muted}>{r.answered} of {r.homes} {r.named ? "people" : "homes"} answered. {r.missing > 0 && !r.how && !r.named && "Homes that did not answer are not counted for any choice."}</p>
    </div>
  );
}
