import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { formatWhen, outcome, votingState } from "@/lib/fretgone/board-meeting/rules";
import { loadByViewKey } from "@/lib/fretgone/board-meeting/store";
import styles from "../../../settlement/settlement.module.css";

export const metadata: Metadata = { title: "Board meeting | FretGone", robots: { index: false, follow: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

// 每场会议一页、只读：董事随时回来看谁回了信、投票和结果。所有操作仍靠回信。会后 30 天整页删除。
export default async function MeetingStatusPage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const m = /^[A-Za-z0-9_-]{20,64}$/.test(key) ? await loadByViewKey(key).catch(() => null) : null;
  if (!m) notFound();
  const at = new Date(m.meeting_at);
  const state = votingState(at);
  const o = outcome(m.members);
  const deleteOn = formatWhen(new Date(at.getTime() + 30 * 86_400_000), m.tz).replace(/ at .*/, "");
  const dial = m.meet_phone && m.meet_pin ? formatDial(m.meet_phone, m.meet_pin) : null;
  const name = (x: (typeof m.members)[number]) => x.name || "A director (name not given yet)";
  return (
    <main className={styles.page}>
      <h1>Board meeting about the bank account</h1>
      <p className={styles.lead}>{formatWhen(at, m.tz)}</p>
      {m.meet_url && state !== "closed" ? (
        <div className={styles.actions} style={{ marginBottom: 16, alignItems: "center" }}>
          <a className={styles.primary} href={m.meet_url}>Join the meeting</a>
          {dial ? <p className={styles.lead} style={{ margin: 0 }}>Or call <a href={`tel:${m.meet_phone},,${m.meet_pin}#`}>{dial}</a></p> : null}
        </div>
      ) : null}
      <section className={styles.card}>
        <h2>{state === "before" ? "Replies so far" : "Votes"}</h2>
        <ul>
          {m.members.map((x) => (
            <li key={x.email}>
              {name(x)}
              {state === "before"
                ? x.willing_signer || x.willing_secretary
                  ? ` · willing to be ${[x.willing_signer && "a signer", x.willing_secretary && "the secretary"].filter(Boolean).join(" and ")}`
                  : x.name ? " · replied" : " · no reply yet"
                : ` · ${x.vote ? `voted ${x.vote.toUpperCase()}` : "not voted yet"}`}
            </li>
          ))}
        </ul>
        {state !== "before" ? (
          <p>{o.yes} for, {o.no} against, {o.absent} not voted. {o.passed ? "The resolution is approved." : "Approval needs a majority of all directors."}</p>
        ) : null}
      </section>
      <section className={styles.card}>
        <h2>What happens next</h2>
        <p>
          {state === "before" && (dial ? "Reply to the notice with your name and SIGNER, SECRETARY or NONE. At the meeting time, the AI host calls in and asks each director yes or no." : "Reply to the notice with your name and SIGNER, SECRETARY or NONE. When the meeting starts, everyone gets an email to vote by reply.")}
          {state !== "before" && !o.passed && (dial ? "Answer the AI host yes or no, or reply YES or NO to the email \"The board meeting is starting\"." : "Reply YES or NO to the email \"The board meeting is starting\".")}
          {o.passed && !m.package_key && `The secretary${o.secretary?.name ? ` (${o.secretary.name})` : ""} confirms by replying "I certify". Then everyone gets the bank papers as a PDF by email.`}
          {o.passed && m.package_key && "Done. The bank papers were emailed to every director as a PDF."}
        </p>
      </section>
      <p className={styles.lead}>Everything works by email; you never need this page. It is deleted on {deleteOn}.</p>
    </main>
  );
}

function formatDial(e164: string, pin: string) {
  const d = e164.replace(/\D/g, "");
  const n = d.length === 11 && d.startsWith("1") ? `(${d.slice(1, 4)}) ${d.slice(4, 7)}-${d.slice(7)}` : e164;
  return `${n}, PIN ${pin.replace(/(\d{3})(?=\d)/g, "$1 ")}#`;
}
