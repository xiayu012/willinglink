import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { petitionText } from "@/lib/fretgone/amendment/compose";
import { publicCampaign } from "@/lib/fretgone/amendment/store";
import styles from "../../settlement/settlement.module.css";

export const metadata: Metadata = {
  title: "Petition: proposed amendment | FretGone",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};
export const dynamic = "force-dynamic";

// 可打印的签名请愿书。只有亲笔签名交给董事会才有法律意义，所以网页不收集任何表态。
export default async function PetitionPage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const c = /^[A-Za-z0-9_-]{16,40}$/.test(key) ? await publicCampaign(key).catch(() => null) : null;
  if (!c) notFound();
  const view = { community: c.community, state: c.state, title: c.title, proposal: c.proposal, totalUnits: c.total_units, ownerName: c.owner_name };
  const cell = { border: "1px solid #999", padding: "14px 8px" } as const;
  return (
    <main className={styles.page}>
      <h1>Petition: {c.title}</h1>
      <p>{petitionText(view)}</p>
      <h2>Amendment</h2>
      <pre style={{ whiteSpace: "pre-wrap", font: "inherit" }}>{c.proposal}</pre>
      <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 24 }}>
        <thead><tr>{["Owner name (print)", "Address or unit", "Signature", "Date"].map((h) => <th key={h} style={{ ...cell, textAlign: "left" }}>{h}</th>)}</tr></thead>
        <tbody>{Array.from({ length: 12 }, (_, i) => <tr key={i}>{[0, 1, 2, 3].map((j) => <td key={j} style={cell}>&nbsp;</td>)}</tr>)}</tbody>
      </table>
      <p className={styles.muted}>Print this page, have each owner of record sign, and deliver the signed pages to the Board. Keep a copy. Signing is not a vote.</p>
    </main>
  );
}
