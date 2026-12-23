"use client";

import styles from "../violation.module.css";

export const PrintButton = () => <button type="button" className={`${styles.primary} ${styles.noPrint}`} onClick={() => window.print()}>Print or save as PDF</button>;
