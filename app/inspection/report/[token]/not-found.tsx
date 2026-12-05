import Link from "next/link";
import styles from "../../inspection.module.css";

export default function InspectionReportNotFound() {
  return (
    <main className={styles.page}>
      <div className={styles.sheet}>
        <p className={styles.kicker}>FretGone</p>
        <h1>Report not found</h1>
        <p className={styles.lead}>
          This inspection link is invalid or no longer available.
        </p>
        <Link className={styles.backLink} href="/inspection">
          Start a new inspection
        </Link>
      </div>
    </main>
  );
}
