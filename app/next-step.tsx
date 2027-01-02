"use client";

import type { MouseEvent, ReactNode } from "react";
import sources from "./sources.module.css";
import styles from "./next-step.module.css";

// 回话下面能办的事（jimmy 2027-01-01：不叫那个带钱味的名字、不摆图标和抬头；东西一多人不知道从哪开始）：
// 只亮一件（一句话、一个按钮），其余收成一行小灰字，和“依据”那行一个样子，点开一行一个名字，都能点。
// 先亮哪一件由代码定：写好了的信最省事，信框自己就是那一件（brain-chat.tsx）；没有信才从这里亮排在最前、还没点过的那件。
// “过了日子要吃亏的排第一”没做：功能和卡上没有可靠的期限数据，不猜。

export type Step = { id: string; title: string; what: string; href?: string; zh?: { title: string; what: string } };

export const startedStep = (id: string) => `step:${id}`;

const name = (x: Step, zh: boolean) => (zh && x.zh?.title) || x.title;

/** 点了会怎样，一句话：卡上的名字，加说明里第一句不是问句的话。 */
export function stepSentence(x: Step, zh: boolean): string {
  const what = (zh && x.zh?.what) || x.what, chinese = /[\u4e00-\u9fff]/.test(what);
  const said = what.split(/(?<=[。？！])|(?<=[.?!])\s+/).find((s) => s.trim() && !/[?？]$/.test(s.trim()));
  const first = (said ?? "").split(/[;；]/)[0].trim().replace(/[.。]$/, "");
  const title = name(x, zh);
  if (!first) return chinese ? `${title}。` : `${title}.`;
  if (chinese) return `${title}：${first}。`;
  // 说明里自己带冒号的另起一句，不叠两个冒号。
  return first.includes(":") ? `${title}. ${first}.` : `${title}: ${first.replace(/^[A-Z](?=[a-z ])/, (c) => c.toLowerCase())}.`;
}

/** 亮哪一件、收起哪些。点过的排到后面。 */
export function arrange(items: Step[], started: readonly string[], lead: boolean): { first?: Step; rest: Step[] } {
  const done = (x: Step) => started.includes(startedStep(x.id));
  const order = [...items.filter((x) => !done(x)), ...items.filter(done)];
  const first = lead && order[0] && !done(order[0]) ? order[0] : undefined;
  return { first, rest: first ? order.slice(1) : order };
}

export function NextSteps({ items, started, lead, zh, link }: { items: Step[]; started: readonly string[]; /** 上面没有写好的东西时，这里亮一件。 */ lead: boolean; zh: boolean; /** 一件事怎么办起来：开它的页面，或替他说一句。 */ link: (x: Step, className: string, children: ReactNode) => ReactNode }) {
  const { first, rest } = arrange(items, started, lead);
  if (!first && !rest.length) return null;
  const n = rest.length;
  return (
    <section className={styles.steps}>
      {first && (
        <div className={styles.first}>
          <p className={styles.say}>{stepSentence(first, zh)}</p>
          {link(first, styles.go, zh ? "开始" : "Start")}
        </div>
      )}
      {n > 0 && (
        <details className={sources.sources}>
          <summary className={sources.count}>{zh ? `还有 ${n} 件可以做` : `${n} more thing${n > 1 ? "s" : ""} to do`}</summary>
          <ul className={sources.list}>
            {rest.map((x) => <li key={x.id}>{link(x, `${sources.line} ${styles.row}`, name(x, zh))}</li>)}
          </ul>
        </details>
      )}
    </section>
  );
}

export type Click = (e: MouseEvent<HTMLElement>) => void;

/** 写好的信叫什么：只有称呼行里真写着收信人才说给谁。 */
export function draftedSentence(letters: { body: string; email: boolean }[], zh: boolean): string {
  if (letters.length !== 1) return zh ? `${letters.length} 封信写好了。` : `Your ${letters.length} letters are drafted.`;
  const [{ body, email }] = letters;
  const greeted = /^[ \t>*]*Dear[ \t]+([^,:\n[\]]{2,60})[,:]/im.exec(body)?.[1].trim();
  const who = greeted && !/^(?:sir|madam|all\b|owner|resident)/i.test(greeted) ? greeted.replace(/^neighbou?r$/i, "your neighbor").replace(/^(?=(?:board|association|hoa|management|property|community|manager|president)\b)/i, "the ") : "";
  if (zh) return `${who ? `给 ${who.replace(/^(?:the|your) /, "")} 的` : "您的"}${email ? "邮件" : "信"}写好了。`;
  return `Your ${email ? "email" : "letter"}${who ? ` to ${who}` : ""} is drafted.`;
}
