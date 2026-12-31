import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isToken, withSql } from "@/lib/fretgone/handoff";
import type { Shared } from "@/lib/fretgone/share";
import styles from "../../home.module.css";
import { AskYours } from "./ask-yours";

// 别人分享的一段回答（lib/fretgone/share.ts）。不进搜索引擎。
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "An answer about an HOA question · FretGone", description: "Someone shared this answer from FretGone, an AI search engine for HOA problems.", robots: { index: false, follow: false } };

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!isToken(token)) notFound();
  const [row] = await withSql((sql) => sql<{ detail: string }[]>`select detail from fretgone.funnel_event where flow = 'share' and step = 'made' and ref = ${token} limit 1`);
  if (!row) notFound();
  const s = JSON.parse(row.detail) as Shared;
  const t = (en: string, cn: string) => (s.zh ? cn : en);
  return (
    <main className={styles.site} style={{ maxWidth: 640, margin: "0 auto", padding: "24px 16px 60px" }}>
      <p style={{ margin: 0, fontSize: 14 }}><a href="/">FretGone</a> · {t("our AI's answer, shared by someone who asked", "有人把我们 AI 的回答分享给您")}</p>
      {s.title && <h1 style={{ fontSize: 22, lineHeight: 1.3, letterSpacing: "normal" }}>{s.title}</h1>}
      <p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", lineHeight: 1.55 }}>{s.text}</p>
      {s.law && (
        <details style={{ borderTop: "1px solid #b6c5b7", paddingTop: 8, fontSize: 12, lineHeight: 1.5 }}>
          <summary style={{ minHeight: 44, cursor: "pointer", fontWeight: 700 }}>{t("What our AI looked up", "AI 查过的资料")}</summary>
          <div style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{s.law}</div>
        </details>
      )}
      <p style={{ fontSize: 13 }}>{t("This is not legal advice, and your state or your documents may differ.", "这不是法律意见，您所在的州和小区文件可能不同。")}</p>
      <AskYours token={token} zh={s.zh} />
    </main>
  );
}
