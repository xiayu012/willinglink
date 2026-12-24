import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { loadPublicPetition } from "@/lib/fretgone/special-meeting/store";
import { meetingRule } from "@/workers/gmail/special-meeting-states.mjs";
import { signBody, signSubject } from "@/workers/gmail/special-meeting.mjs";
import { electionSignBody, electionSignSubject } from "@/workers/gmail/election-votes.mjs";
import { human } from "@/workers/gmail/dates.mjs";
import { electionMethod, electionRule, turnoutLine } from "@/workers/gmail/proxy-rules.mjs";
import { ElectionPlan } from "./election-page";
import { DraftLinks } from "../../webmail-links";
import styles from "../../settlement/settlement.module.css";

export const metadata: Metadata = { title: "Sign by email | FretGone", robots: { index: false, follow: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

// 邻居签名页（2026-12-10 生产实测后加）：邀请信里原来是一长串 mailto 链接，难看也不一定能点。
// 现在邀请信放这一页的短链接，页面上给 Gmail / Outlook / 邮件 App 三个按钮，打开一封写好的签名信。
export default async function PetitionSignPage({ params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  const p = /^[a-z0-9]{6,12}$/.test(ref) ? await loadPublicPetition(ref).catch(() => null) : null;
  if (!p) notFound();
  if (p.mode === "election" || p.mode === "vote") {
    const vote = p.mode === "vote";
    const { by } = electionMethod(p);
    const holder = p.proxy_holder || p.organizer_name;
    return (
      <main className={styles.page}>
        <h1>{vote ? "Owners' vote" : "Board election"}{p.community ? ` at ${p.community}` : ""}</h1>
        {p.meeting_on && <p className={styles.lead}>{human(p.meeting_on)}{p.meeting_place ? `, ${p.meeting_place}` : ""}</p>}
        {!vote && <p className={styles.lead}>{turnoutLine(p)}</p>}
        {vote && p.items.length > 0 && <p className={styles.lead}>The question: {p.items[0]}</p>}
        {!vote && p.items.length > 0 && (
          <>
            <p className={styles.lead}>{p.organizer_name || "A neighbor"} is asking for your vote for:</p>
            <ul>{p.items.map((i) => <li key={i}>{i}</li>)}</ul>
            <p className={styles.muted}>Others may be running too. You can vote for anyone.</p>
          </>
        )}
        <ElectionPlan by={by as "proxy" | "ballot"} subject={electionSignSubject(p.reference, p.mode)} bodies={{ proxy: electionSignBody("proxy"), ballot: electionSignBody("ballot"), come: electionSignBody("come") }} />
        {by === "proxy" && p.meeting_on && !electionRule(p.state, p.kind).boardForm && (
          <p className={styles.lead}><a href={`/petition/${p.reference}/proxy`} style={{ textDecoration: "underline" }}>Download the proxy form</a>{holder && !electionRule(p.state, p.kind).oneEach ? ` and give it, signed, to ${holder}.` : "."}</p>
        )}
        {vote && by === "proxy" && (
          <p className={styles.lead}><a href={`/petition/${p.reference}/revoke`} style={{ textDecoration: "underline" }}>Already signed a proxy and changed your mind? Download the form that takes it back.</a></p>
        )}
        <p className={styles.muted}>Only your name, home and plan are shared with {p.organizer_name || "the organizer"}. Your email stays private. We email you only about this vote.</p>
      </main>
    );
  }
  const rule = meetingRule(p.state, p.kind);
  const letter = p.mode === "letter";
  const view = { community: p.community || "", items: p.items, mode: p.mode };
  return (
    <main className={styles.page}>
      <h1>{letter ? `Joint letter to the board${p.community ? ` of ${p.community}` : ""}` : `Petition for a special meeting${p.community ? ` of ${p.community}` : ""}`}</h1>
      <p className={styles.lead}>
        {letter
          ? `${p.organizer_name || "An owner"} is asking neighbors to co-sign a letter asking the board to:`
          : `${p.organizer_name || "An owner"} is asking the board to call a special meeting of the members to consider:`}
      </p>
      <ul>
        {p.items.map((i) => (
          <li key={i}>{i}</li>
        ))}
      </ul>
      {letter ? (
        <p className={styles.lead}>{p.deadline ? `It goes to the board before ${p.deadline}. ` : ""}The more homes sign, the harder it is to ignore.</p>
      ) : (
      <p className={styles.lead}>
        {rule?.pct
          ? `Under ${rule.cite}, owners holding ${rule.pct}% of the votes can require the board to call this meeting.`
          : "Under the bylaws, enough owners together can require the board to call this meeting."}{" "}
        Signing asks for a meeting. It is not a vote.
      </p>
      )}
      <p className={styles.lead}>Add your name and home, then send.</p>
      <DraftLinks className={styles.primary} to="contact@fretgone.com" subject={signSubject(p.reference, p.mode)} body={signBody(view)} />
      <p className={styles.muted}>Only your name and home are shared. Your email stays private.</p>
    </main>
  );
}
