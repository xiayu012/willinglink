import type { ReactNode } from "react";
import { blocks } from "./answer-blocks";
import styles from "./answer-text.module.css";

// AI 回话的排版：聊天页和分享页共用一套（jimmy 2026-12-31：分享页“看得眼睛都疼”，五步刚调好时读起来很舒服）。
// 带搜索的模型回的是 markdown（**粗**、- 列表、[1] 出处），原来原样露在屏幕上。只改呈现：认段落、小标题、列表、引用、链接、出处号。

const host = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return url; } };
const link = (key: number, href: string, label: string) => <a key={key} href={href} target="_blank" rel="noopener noreferrer">{label}</a>;

/** 一行里的：**粗**、[字](https://…)、裸网址、[1] 出处号。只认 https。 */
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*\n]+\*\*|\[[^\]\n]+\]\(https:\/\/[^\s)]+\)|https:\/\/[^\s<>"'）]+[^\s<>"'）.,;:。，；]|(?:\[\d{1,2}\])+)/g).map((part, i) => {
    if (i % 2 === 0) return part.replace(/\*\*/g, "");
    if (part.startsWith("**")) return <strong key={i}>{inline(part.slice(2, -2))}</strong>;
    if (part.startsWith("http")) return link(i, part, host(part));
    const md = /^\[([^\]]+)\]\((.+)\)$/.exec(part);
    return md ? link(i, md[2], md[1]) : <sup key={i}>{part.replace(/\]\[/g, ",").slice(1, -1)}</sup>;
  });
}

export function AnswerText({ text }: { text: string }) {
  return (
    <div className={styles.prose}>
      {blocks(text).map((b, i) => {
        if (b.kind === "h") return <h3 key={i}>{inline(b.items[0].text)}</h3>;
        if (b.kind === "p") return <p key={i}>{inline(b.items.map((x) => x.text).join("\n"))}</p>;
        if (b.kind === "quote") return <blockquote key={i}>{inline(b.items.map((x) => x.text).join("\n"))}</blockquote>;
        if (b.kind === "cite") return <ul key={i} className={styles.cites}>{b.items.map((x, j) => <li key={j}><span>{x.n}</span>{inline(x.text)}</li>)}</ul>;
        const List = b.kind;
        return <List key={i}>{b.items.map((x, j) => <li key={j} value={x.n}>{inline(x.text)}</li>)}</List>;
      })}
    </div>
  );
}
