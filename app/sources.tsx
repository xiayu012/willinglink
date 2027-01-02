import type { Source } from "@/lib/fretgone/brain/sources";
import styles from "./sources.module.css";

// 回话末尾的“依据”（jimmy 2026-12-31：像大公司的 AI 搜索，一行很小的字，点开就地展开，不跳页）：
// 收着是“3 sources”，点开一行一个出处，再点一行看用到的那一小段和原文链接。聊天页、分享页、转手页共用。
// 法条、网页、社区帖子都是同一个样子（名字、链接、可有可无的一段）。

/** 法条写成“California Civil Code § 798.37.5”；别的是名字加出处的站名。 */
const line = ({ name, where }: Source) => (!where ? name : /^(§|Chapter )/.test(name) && !where.includes(".") ? `${where} ${name}` : `${name} · ${where}`);
const site = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return url; } };

export function Sources({ list, zh }: { list?: Source[]; zh: boolean }) {
  if (!list?.length) return null;
  return (
    <details className={styles.sources}>
      <summary className={styles.count}>{zh ? `依据 ${list.length} 条` : `${list.length} source${list.length > 1 ? "s" : ""}`}</summary>
      <ul className={styles.list}>
        {list.map((s, i) => (
          <li key={`${s.url} ${s.name}`}>
            <details>
              <summary className={styles.line}>{`${i + 1} · ${line(s)}`}</summary>
              <div className={styles.body}>
                {s.passage && <blockquote className={styles.passage}>{s.passage}</blockquote>}
                <a className={styles.link} href={s.url} target="_blank" rel="noopener noreferrer nofollow">{`${site(s.url)} ↗`}</a>
              </div>
            </details>
          </li>
        ))}
      </ul>
    </details>
  );
}
