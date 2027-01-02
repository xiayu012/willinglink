import type { Source } from "@/lib/fretgone/brain/sources";
import styles from "./sources.module.css";

// 回话下面的“依据”：一张出处一张小卡，点开是原文网页（lib/fretgone/brain/sources.ts）。聊天页、分享页、转手页共用。
export function Sources({ list, zh }: { list?: Source[]; zh: boolean }) {
  if (!list?.length) return null;
  const title = zh ? "依据" : "Sources";
  return (
    <section className={styles.sources} aria-label={title}>
      <p className={styles.title}>{title}</p>
      <ul className={styles.list}>
        {list.map((s, i) => (
          <li key={s.url}>
            <a className={styles.card} href={s.url} target="_blank" rel="noopener noreferrer nofollow">
              <span className={styles.number} aria-hidden="true">{i + 1}</span>
              <span className={styles.words}>
                <span className={styles.name}>{s.name}</span>
                {s.where && <span className={styles.where}>{s.where}</span>}
              </span>
              <span className={styles.go} aria-hidden="true">↗</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
