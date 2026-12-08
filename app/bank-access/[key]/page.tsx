import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { buildPackage } from "@/lib/fretgone/bank-access/documents";
import { loadPackage } from "@/lib/fretgone/bank-access/store";
import styles from "../../settlement/settlement.module.css";
import { ConfirmForm } from "./confirm-form";

export const metadata: Metadata = {
  title: "Bank package | FretGone",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};
export const dynamic = "force-dynamic";

export default async function PackagePage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const pkg = /^[A-Za-z0-9_-]{16,40}$/.test(key) ? await loadPackage(key).catch(() => null) : null;
  if (!pkg) notFound();
  const sections = buildPackage(pkg.fields);
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link className={styles.brand} href="/">FretGone.</Link>
      </header>
      <h1>{sections[0].title}</h1>
      <p className={styles.lead}>
        Send this page’s link to the other directors. Each one reads the documents and confirms. Then download the
        PDF, print it, and take it to the bank.
      </p>
      <div className={styles.actions}>
        <a className={styles.primary} href={`/api/fretgone/bank-access/${key}/pdf`}>Download PDF</a>
      </div>
      <section className={styles.card}>
        <h2>Directors who confirmed ({pkg.confirmations.length})</h2>
        {pkg.confirmations.length ? (
          <ul>{pkg.confirmations.map((c) => <li key={c.name}>{c.name}{c.title ? `, ${c.title}` : ""}</li>)}</ul>
        ) : <p className={styles.muted}>No one has confirmed yet.</p>}
        <ConfirmForm packageKey={key} />
      </section>
      {sections.map((s) => (
        <section className={styles.card} key={s.title}>
          <h2>{s.title}</h2>
          {s.lines.map((line, i) => (line ? <p key={i} style={{ margin: "4px 0", paddingLeft: line.startsWith(" ") ? 18 : 0 }}>{line.trim()}</p> : <br key={i} />))}
        </section>
      ))}
    </main>
  );
}
