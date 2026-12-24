import type { Metadata } from "next";
import styles from "../violation/[key]/violation.module.css";
import { PhotoLogForm } from "./form";

export const metadata: Metadata = { title: "Keep a dated photo record — FretGone", robots: { index: false, follow: false } };

// 停车、噪音、罚款这些事的照片收集（2026-12-24）：就是违规案的证据册（私人链接、取景框、文件指纹），业主自己开一本。
export default function PhotoLogPage() {
  return (
    <main className={styles.page}>
      <h1>Keep a dated photo record</h1>
      <p>Each photo is saved with its time. Attach the ones you need to your own letter, or print them all.</p>
      <PhotoLogForm />
    </main>
  );
}
