import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Outfit } from "next/font/google";
import { AnswerText } from "../../answer-text";
import { isToken, withSql } from "@/lib/fretgone/handoff";
import type { Shared } from "@/lib/fretgone/share";
import styles from "../../home.module.css";
import { AskYours } from "./ask-yours";
import page from "./share.module.css";

const wordmark = Outfit({ subsets: ["latin"], weight: ["500"] });

// 别人分享的一段回答（lib/fretgone/share.ts）。不进搜索引擎。
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "A shared chat about an HOA question · FretGone", description: "Someone shared this chat from FretGone, an AI search engine for HOA problems.", robots: { index: false, follow: false } };

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!isToken(token)) notFound();
  const [row] = await withSql((sql) => sql<{ detail: string }[]>`select detail from fretgone.funnel_event where flow = 'share' and step = 'made' and ref = ${token} limit 1`);
  if (!row) notFound();
  const s = JSON.parse(row.detail) as Shared;
  const t = (en: string, cn: string) => (s.zh ? cn : en);
  const turns = splitTurns(s.text);
  return (
    <main className={`${styles.site} ${page.page}`}>
      <header className={page.top}>
        <a href="/" className={`${page.brand} ${wordmark.className}`}>FretGone</a>
        <span>{t("Shared chat", "分享的聊天")}</span>
      </header>
      <div className={page.column}>
        {s.title && <h1 className={page.title}>{s.title}</h1>}
        {turns.map((turn, i) =>
          turn.who === "you" ? (
            <div key={i} className={page.asked} aria-label={t("Question", "问")}>{turn.text}</div>
          ) : (
            <section key={i} className={page.answer} aria-label="FretGone AI">
              <p className={page.who}><span aria-hidden="true">AI</span>FretGone</p>
              <AnswerText text={turn.text} />
            </section>
          ),
        )}
        {s.law && (
          <details className={page.law}>
            <summary>{t("What our AI looked up", "AI 查过的资料")}</summary>
            <div>{s.law}</div>
          </details>
        )}
        <AskYours token={token} zh={s.zh} />
        <p className={page.fine}>{t("This is not legal advice, and your state or your documents may differ.", "这不是法律意见，您所在的州和小区文件可能不同。")}</p>
      </div>
    </main>
  );
}

/** 分享出来的是一整段字，每一回以“Question:”“FretGone AI:”单独一行开头（brain-chat.tsx）；认不出的整段当回话。 */
function splitTurns(text: string): { who: "you" | "ai"; text: string }[] {
  const parts = text.split(/^(Question|问|FretGone AI):[ \t]*$/m);
  const turns = parts.slice(1).reduce<{ who: "you" | "ai"; text: string }[]>((out, part, i, all) => (i % 2 ? out : [...out, { who: part === "FretGone AI" ? "ai" : "you", text: (all[i + 1] ?? "").trim() }]), []);
  return [...(parts[0].trim() ? [{ who: "ai" as const, text: parts[0].trim() }] : []), ...turns].filter((x) => x.text);
}
