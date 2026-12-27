import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { loadJoinPage } from "@/lib/fretgone/owner-survey/view";
import styles from "../../../violation/[key]/violation.module.css";
import { JoinForm } from "./join-form";

export const metadata: Metadata = { title: "A question for every owner", robots: { index: false, follow: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

// 邻居转来的链接（2026-12-23）：没有业主名单时，靠它一家传一家，每一户都看得到材料、答得了。
export default async function Page({ params }: { params: Promise<{ key: string }> }) {
  const key = decodeURIComponent((await params).key);
  const v = await loadJoinPage(key).catch((e) => { console.error("Owner survey join page failed:", e instanceof Error ? e.message : "error"); return null; });
  if (!v) notFound();
  return (
    <main className={styles.page}>
      <h1>{v.hoa}</h1>
      <p className={styles.next}>{v.open ? `${v.who}, an owner, ${v.how === "sign" ? "asks every home to read and sign this" : "wants to hear from every home"} by ${v.closes}.` : "This question has closed."}</p>
      <section className={styles.card}>
        <h2>{v.question}</h2>
        {v.background && <p className={styles.pre}>{v.background}</p>}
        {!v.how && <h3>The choices</h3>}
        {!v.how && <ul>{v.choices.map((c) => <li key={c.text}>{c.text}{c.cost && <span className={styles.muted}> {c.cost}</span>}</li>)}</ul>}
        {v.files > 0 && <p className={styles.muted}>{v.files === 1 ? "One file opens" : `${v.files} files open`} from your own page. Add your home below to get it.</p>}
        {v.pictures && <p className={styles.muted}>There are pictures on your own page.</p>}
      </section>
      {v.open && (
        <section className={styles.card}>
          <h2>{v.how === "sign" ? "Sign for your home" : "Answer for your home"}</h2>
          <JoinForm k={key} />
          <p className={styles.muted}>One answer counts per home. {v.private}</p>
        </section>
      )}
      <p className={styles.muted}>You can pass this page on to other owners. {v.notYet} {v.who} asks the question. This page is only the tool.</p>
    </main>
  );
}
