import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { loadMatter } from "@/lib/fretgone/matter";
import { matterRefFromKey } from "@/workers/gmail/matter-link.mjs";
import { CommentForm } from "./comment-form";
import styles from "./matter.module.css";

export const metadata: Metadata = { title: "A shared matter | FretGone", robots: { index: false, follow: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

// 事项页（2026-12-17，jimmy）：一件事的邮件线，参与者从邮件里的链接进来看整条线、写意见；意见会以邮件发给线上所有人。
// 这个页面的界面一律英文（对面可能是董事会、律师、邻居）。链接里带签名，别人猜不出别的事项。
export default async function MatterPage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const ref = matterRefFromKey(decodeURIComponent(key));
  if (!ref) notFound();
  const matter = await loadMatter(ref);
  if (!matter) notFound();
  const when = (iso: string) => new Date(iso).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Los_Angeles" });
  return (
    <main className={styles.page}>
      <h1>{matter.subject || "A shared matter"}</h1>
      <p className={styles.note}>
        This page shows the email thread for one matter. Everyone on the thread can follow it here. Anyone who uses Reply all on the emails is added to it automatically. Times are Pacific.
      </p>
      <section aria-label="People on this thread">
        <p className={styles.note}>On this thread:</p>
        <ul className={styles.people}>
          {matter.participants.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      </section>
      <section aria-label="Messages">
        {matter.timeline.length === 0 ? (
          <p className={styles.note}>No messages yet.</p>
        ) : (
          <ol className={styles.thread}>
            {matter.timeline.map((m, i) => (
              <li key={`${m.when}-${i}`} className={styles.item}>
                <div className={styles.meta}>
                  <strong>{m.who}</strong>
                  <span>{when(m.when)}</span>
                  {m.via === "page" ? <span>typed on this page, not verified</span> : null}
                </div>
                <p className={styles.text}>{m.text}</p>
              </li>
            ))}
          </ol>
        )}
      </section>
      {matter.stage === "closed" ? <p className={styles.note}>This matter is marked as closed. You can still add a comment.</p> : null}
      <CommentForm keyParam={key} others={matter.participants.length} />
    </main>
  );
}
