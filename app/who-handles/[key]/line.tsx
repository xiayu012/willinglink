import type { View } from "@/lib/fretgone/who-handles/view";
import { cap, plainDay } from "@/workers/gmail/who-handles-lines.mjs";
import styles from "../../violation/[key]/violation.module.css";

export type LineView = View["lines"][number];
const HEAD = { done: "Done", taken: "", none: "No one has taken this", waiting: "" } as const;

/** 一行现在的样子：谁认了、谁说不归他、谁还没答。 */
export function Line({ l }: { l: LineView }) {
  const head = HEAD[l.state];
  return (
    <>
      {head && <p className={l.state === "none" ? styles.error : undefined}><strong>{head}</strong></p>}
      <ul>
        {l.takers.map((x) => <li key={x.id}><strong>{cap(x.who)}</strong> {l.state === "done" ? `took it, for ${plainDay(x.by)}.` : `will handle it by ${plainDay(x.by)}.`}{x.note && ` ${x.note}`}</li>)}
        {l.noes.map((x) => <li key={x.id}><strong>{cap(x.who)}</strong>: not mine. {x.note}</li>)}
        {l.state !== "done" && l.silent.map((x) => <li key={x}>{cap(x)} has not answered.</li>)}
      </ul>
    </>
  );
}
