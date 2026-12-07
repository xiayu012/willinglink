import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { publicCampaign } from "@/lib/fretgone/amendment/store";
import styles from "../../settlement/settlement.module.css";
import { RespondForm } from "./respond-form";

export const metadata: Metadata = {
  title: "Proposed change to your community's rules | FretGone",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};
export const dynamic = "force-dynamic";

export default async function InvitationPage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const campaign = /^[A-Za-z0-9_-]{16,40}$/.test(key) ? await publicCampaign(key).catch(() => null) : null;
  if (!campaign) notFound();
  return (
    <main className={styles.page}>
      <h1>{campaign.title}</h1>
      <p className={styles.lead}>A neighbor in {campaign.community} proposes this change to the governing documents.</p>
      <div className={styles.card}>
        <pre style={{ whiteSpace: "pre-wrap", font: "inherit" }}>{campaign.proposal}</pre>
      </div>
      <RespondForm keyId={key} />
    </main>
  );
}
