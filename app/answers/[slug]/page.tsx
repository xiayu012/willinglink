import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { answerFor } from "@/lib/fretgone/open/answers";
import styles from "../../home.module.css";
import { logOpen } from "../../open/log";
import { AskBox } from "./ask-box";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = answerFor((await params).slug);
  if (!a) return {};
  const title = `${a.question} — FretGone`;
  return {
    title,
    description: a.description,
    alternates: { canonical: a.url },
    openGraph: { title, description: a.description, url: a.url },
  };
}

export default async function AnswerPage({ params }: Props) {
  const a = answerFor((await params).slug);
  if (!a) notFound();
  logOpen("page", (await headers()).get("user-agent"), null, `answer ${a.slug}`);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "QAPage",
    mainEntity: {
      "@type": "Question",
      name: a.question,
      answerCount: 1,
      acceptedAnswer: { "@type": "Answer", text: a.law ? `${a.paragraph} (${a.law})` : a.paragraph, url: a.url },
    },
  };
  return (
    <div className={`${styles.site} ${styles.searchHome}`}>
      <script
        type="application/ld+json"
        // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD 只来自我们自己的数据
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <main className={styles.answerMain}>
        <p className={styles.answerName}>
          <a className={styles.brand} href="/">
            FretGone<span>.</span>
          </a>
        </p>
        <AskBox question={a.question} />
        <article className={styles.answerText}>
          <h1>{a.question}</h1>
          <p>{a.paragraph}</p>
          <p>
            {a.law && `Law: ${a.law}. `}General information, not legal advice.
            {a.condo && " This is the rule for HOAs (houses, townhomes); condos have their own."}
          </p>
          <p>
            <a href={a.letter}>{a.letterText} →</a>
          </p>
        </article>
      </main>
      <footer className={styles.footer}>
        <div>
          <span>© {new Date().getFullYear()} FretGone LLC</span>
        </div>
        <nav aria-label="Footer navigation">
          <a href="mailto:contact@fretgone.com">Contact</a>
          <a href="/privacy">Privacy</a>
          <a href="/terms">Terms</a>
        </nav>
      </footer>
    </div>
  );
}
