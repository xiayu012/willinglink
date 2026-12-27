import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PrintButton } from "@/app/violation/[key]/record/print-button";
import { loadStatements } from "@/lib/fretgone/owner-survey/view";
import { signBlock } from "@/workers/gmail/statement-rules.mjs";
import styles from "../../../violation/[key]/violation.module.css";

export const metadata: Metadata = { title: "Statement", robots: { index: false, follow: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

// 证人陈述书：一人一页，能单独签了附进法院材料。事实只有本人自己打的那些字，一个字不加、不改、不带发起人的标题和背景。
export default async function Page({ params }: { params: Promise<{ key: string }> }) {
  const v = await loadStatements(decodeURIComponent((await params).key)).catch(() => null);
  if (!v || !v.list.length) notFound();
  return (
    <main className={styles.page}>
      <PrintButton />
      {v.list.map((s, i) => (
        <section key={i} className={`${styles.card} ${i ? styles.exhibit : ""}`} style={{ marginTop: 16 }}>
          <h1 style={{ fontSize: "1.5rem" }}>Statement of {s.name}</h1>
          <p>My name is {s.name}. What follows is what I saw or heard myself.</p>
          <p className={styles.pre}>{s.words}</p>
          <p>Written on {s.written}.</p>
          {signBlock(v.state, s.name).lines.map((line, n) => <p key={n} style={{ marginTop: 18 }}>{line}</p>)}
        </section>
      ))}
      <p className={`${styles.muted} ${styles.noPrint}`}>{v.mine ? "Print it, read it once more, sign it as shown and hand the signed paper to the person who asked. " : "Each person signs their own page. An unsigned printout is not a statement. "}{signBlock(v.state, "").notary ? `For ${v.state} we have not found a rule that lets this be signed without a notary, so it has a notary block.` : `The sentence above the signature is ${v.state}’s form for a statement signed without a notary. A court or agency can have its own rule, so check the one you file in.`}</p>
    </main>
  );
}
