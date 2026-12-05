import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { inspectionConfig } from "@/lib/fretgone/inspection/config";
import { readReportByToken } from "@/lib/fretgone/inspection/store";
import { isValidReportToken } from "@/lib/fretgone/inspection/token";
import styles from "../../inspection.module.css";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Visual inspection report — FretGone",
  robots: { index: false, follow: false, nocache: true },
};

type Props = { params: Promise<{ token: string }> };

export default async function InspectionReportPage({ params }: Props) {
  const { token } = await params;
  if (!isValidReportToken(token)) notFound();

  const config = inspectionConfig();
  if (!config.postgresUrl) {
    return (
      <main className={styles.page}>
        <div className={styles.sheet}>
          <p className={styles.kicker}>FretGone</p>
          <h1>Report storage is not configured</h1>
          <p className={styles.lead}>
            This deployment cannot read saved inspection reports right now.
          </p>
          <Link className={styles.backLink} href="/inspection">
            Start a new inspection
          </Link>
        </div>
      </main>
    );
  }

  const report = await readReportByToken(config.postgresUrl, token);
  if (!report) notFound();

  const { result } = report;
  const createdAt = new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(new Date(report.createdAt));

  return (
    <main className={styles.page}>
      <article className={styles.sheet}>
        <header className={styles.reportHeader}>
          <p className={styles.kicker}>FretGone · saved visual reference</p>
          <h1>{result.title}</h1>
          <p className={styles.reportMeta}>{createdAt} UTC</p>
        </header>

        <p className={styles.summary}>{result.summary}</p>

        {result.context.length > 0 && (
          <section className={styles.reportSection}>
            <h2>Context from the photo</h2>
            <ul>
              {result.context.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>
        )}

        {result.objectiveAssessment && (
          <section className={styles.reportSection}>
            <h2>Rule or definition check</h2>
            <p>
              <strong>{result.objectiveAssessment.question}</strong>
            </p>
            <p>
              {
                {
                  supports: "Evidence supports the described condition",
                  does_not_support:
                    "Evidence does not support the described condition",
                  cannot_determine:
                    "Cannot determine from the available evidence",
                  not_applicable: "Question does not apply to this subject",
                }[result.objectiveAssessment.outcome]
              }{" "}
              · {Math.round(result.objectiveAssessment.confidence * 100)}% model
              confidence
            </p>
            {result.objectiveAssessment.facts.length > 0 && (
              <>
                <h3>Database facts</h3>
                <ul>
                  {result.objectiveAssessment.facts.map((fact, index) => (
                    <li key={`${fact.sourceId}-${index}`}>
                      <strong>{fact.label}:</strong> {fact.value}
                    </li>
                  ))}
                </ul>
              </>
            )}
            {result.objectiveAssessment.references.length > 0 && (
              <>
                <h3>References checked</h3>
                <ul className={styles.sourceList}>
                  {result.objectiveAssessment.references.map(
                    (source, index) => (
                      <li key={`${source.url}-${index}`}>
                        <a href={source.url} rel="noreferrer" target="_blank">
                          {source.title}
                        </a>
                        <span className={styles.sourceMeta}>
                          {source.publisher ?? "Reference"} · checked{" "}
                          {new Date(source.queriedAt).toISOString()}
                        </span>
                      </li>
                    )
                  )}
                </ul>
              </>
            )}
            <ul>
              {result.objectiveAssessment.limitations.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>
        )}

        <section className={styles.reportSection}>
          <h2>Visible conditions reported</h2>
          {result.findings.length === 0 ? (
            <p>
              This photo did not show the specific visible conditions checked.
              That is not a pass result.
            </p>
          ) : (
            <ul>
              {result.findings.map((finding) => (
                <li key={`${finding.standardId}-${finding.label}`}>
                  <strong>{finding.label}</strong>{" "}
                  <span className={styles.findingMeta}>
                    ({finding.strength}, confidence{" "}
                    {Math.round(finding.confidence * 100)}%)
                  </span>
                  <br />
                  {finding.detail}
                </li>
              ))}
            </ul>
          )}
        </section>

        {result.checkedNotSeen.length > 0 && (
          <section className={styles.reportSection}>
            <h2>Checked, not visible in this photo</h2>
            <ul>
              {result.checkedNotSeen.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>
        )}

        <section className={styles.reportSection}>
          <h2>Not assessed</h2>
          <ul>
            {result.notAssessed.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        <section className={styles.reportSection}>
          <h2>Limitations</h2>
          <ul>
            {result.limitations.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        <section className={styles.reportSection}>
          <h2>Sources</h2>
          <ul className={styles.sourceList}>
            {result.sources.map((source) => (
              <li key={source.id}>
                <a href={source.officialUrl} rel="noreferrer" target="_blank">
                  {source.label}
                </a>
                <span className={styles.sourceMeta}>
                  {source.publisher} · {source.version}
                  {source.versionStatus === "pending-verification"
                    ? " · version pending verification"
                    : ""}
                </span>
                <span className={styles.sourceMeta}>{source.scope}</span>
                <span className={styles.sourceMeta}>{source.rightsNote}</span>
              </li>
            ))}
          </ul>
        </section>

        <p className={styles.disclaimer}>{result.disclaimer}</p>

        <footer className={styles.reportFooter}>
          <Link className={styles.backLink} href="/inspection">
            Take another inspection
          </Link>
          <span>
            This link is private to anyone who has it. FretGone does not store
            the original photo; this report contains derived findings and tool
            evidence.
          </span>
        </footer>
      </article>
    </main>
  );
}
