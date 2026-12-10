import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { loadPublicPetition } from "@/lib/fretgone/special-meeting/store";
import { meetingRule } from "@/workers/gmail/special-meeting-states.mjs";
import { signBody, signSubject } from "@/workers/gmail/special-meeting.mjs";
import { DraftLinks } from "../../webmail-links";
import styles from "../../settlement/settlement.module.css";

export const metadata: Metadata = { title: "Sign the petition | FretGone", robots: { index: false, follow: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

// 邻居签名页（2026-12-10 生产实测后加）：邀请信里原来是一长串 mailto 链接，难看也不一定能点。
// 现在邀请信放这一页的短链接，页面上给 Gmail / Outlook / 邮件 App 三个按钮，打开一封写好的签名信。
export default async function PetitionSignPage({ params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  const p = /^[a-z0-9]{6,12}$/.test(ref) ? await loadPublicPetition(ref).catch(() => null) : null;
  if (!p) notFound();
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
        Signing asks for a meeting. It is not a vote: every owner gets notice and votes at the meeting.
      </p>
      )}
      <p className={styles.lead}>Sign with one email. Add your name and home, then send it.</p>
      <DraftLinks className={styles.primary} to="contact@fretgone.com" subject={signSubject(p.reference, p.mode)} body={signBody(view)} />
      <p className={styles.muted}>Your email address is not shared with the organizer or the board. Only your name and home go on the {letter ? "letter" : "petition"}.</p>
    </main>
  );
}
