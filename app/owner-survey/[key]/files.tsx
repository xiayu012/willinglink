"use client";

import type { FormEvent } from "react";
import type { BoardView, View } from "@/lib/fretgone/owner-survey/view";
import styles from "../../violation/[key]/violation.module.css";

type Files = View["files"];
const Link = ({ f }: { f: Files[number] }) => <a href={f.url} target="_blank" rel="noreferrer" style={{ overflowWrap: "anywhere", textDecoration: "underline" }}>{f.name}</a>;

/** 发起人给出来的原件，每一户在自己的页面上打开（2026-12-23）。 */
export function FileList({ files }: { files: Files }) {
  const given = files.filter((f) => f.given);
  if (!given.length) return null;
  return <><h3>The files</h3><ul>{given.map((f) => <li key={f.id}><Link f={f} /></li>)}</ul></>;
}

/** 发起人一份份勾：哪几份大家能打开。发出以后也能改。 */
export function PickFiles({ v, send }: { v: BoardView; send: (action: string, more?: Record<string, unknown>) => Promise<boolean> }) {
  if (!v.starter || !v.files.length) return null;
  const save = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); send("files", { files: new FormData(e.currentTarget).getAll("file") }); };
  const on = v.files.filter((f) => f.given).length;
  return (
    <section className={styles.card}>
      <h2>Let every home open the files</h2>
      <p>{on ? `${on} of ${v.files.length} can be opened from every home’s page.` : "Only you can open them now. Check the ones every home should see."}</p>
      <form className={styles.form} key={v.files.map((f) => `${f.id}${f.given}`).join()} onSubmit={save}>
        {v.files.map((f) => <div key={f.id} className={styles.check}><input type="checkbox" name="file" value={f.id} id={`file-${f.id}`} aria-label={`Share ${f.name}`} defaultChecked={f.given} /><Link f={f} /></div>)}
        <p className={styles.muted}>Open each one first. Leave out a file that shows other owners’ names, debts or account numbers.</p>
        <button type="submit" className={styles.secondary}>Save what they can open</button>
      </form>
    </section>
  );
}
