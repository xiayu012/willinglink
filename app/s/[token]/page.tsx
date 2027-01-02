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
export const metadata: Metadata = { title: "A shared chat about an HOA question · FretGone", description: "Someone shared this chat from FretGone, AI Search Engine for Everything HOA.", robots: { index: false, follow: false } };

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!isToken(token)) notFound();
  const row = await shared(token);
  if (row === "none") notFound();
  if (row === "making") return <main className={`${styles.site} ${page.page}`}><p className={page.fine}>This chat is still being prepared. Reload the page in a moment.</p></main>;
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
        {s.found && (
          <details className={page.law}>
            <summary>{t("What our AI looked up", "AI 查过的资料")}</summary>
            <div>{s.found}</div>
          </details>
        )}
        <AskYours token={token} zh={s.zh} />
        <p className={page.fine}>{t("This is not legal advice, and your state or your documents may differ.", "这不是法律意见，您所在的州和小区文件可能不同。")}</p>
      </div>
    </main>
  );
}

/** 链接可能在抹名字那一步做完之前就被点开（分享面板一出来就会去读）：在做的等一会儿；查无此串的只多等两三秒。 */
async function shared(token: string): Promise<{ detail: string } | "making" | "none"> {
  for (let i = 0; ; i++) {
    const rows = await withSql((sql) => sql<{ step: string; detail: string }[]>`select step, detail from fretgone.funnel_event where flow = 'share' and ref = ${token} and step in ('making', 'made', 'failed')`);
    const made = rows.find((r) => r.step === "made");
    if (made) return made;
    if (rows.some((r) => r.step === "failed") || (!rows.length && i >= 3)) return "none";
    if (i >= 20) return "making";
    await new Promise((r) => setTimeout(r, 1000));
  }
}

/** 分享出来的是一整段字，每一回以“Question:”“FretGone AI:”单独一行开头（brain-chat.tsx）；认不出的整段当回话。 */
function splitTurns(text: string): { who: "you" | "ai"; text: string }[] {
  const parts = text.split(/^(Question|问|FretGone AI):[ \t]*$/m);
  const turns = parts.slice(1).reduce<{ who: "you" | "ai"; text: string }[]>((out, part, i, all) => (i % 2 ? out : [...out, { who: part === "FretGone AI" ? "ai" : "you", text: (all[i + 1] ?? "").trim() }]), []);
  return [...(parts[0].trim() ? [{ who: "ai" as const, text: parts[0].trim() }] : []), ...turns].filter((x) => x.text);
}
