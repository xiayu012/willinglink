// 固定答案页（jimmy 施工清单第 2 项）：一个问题一个网址，拿来分享、给搜索引擎收。
// 这里不写法律内容：整段话用 guides.ts 里查过的同一份事实拼出来，州表改了这页跟着改。
// 先只放一页样板；铺开时往 ANSWERS 里加行，网址、标题、描述、sitemap 都自动跟上。
import { buildDraft, inputFromParams, SITE, stateSlug } from "./guides";

export const ANSWERS = [
  { slug: "florida-hoa-fine", state: "Florida", question: "Can my Florida HOA fine me?" },
] as const;

export function answerFor(slug: string) {
  const a = ANSWERS.find((x) => x.slug === slug);
  if (!a) return null;
  const d = buildDraft(inputFromParams("fine-dispute", a.state, {}));
  if (!d.ok) return null;
  const fact = (label: string) => d.facts.find((f) => f.label === label)?.text ?? "";
  const notice = fact("Notice and hearing");
  const yes = notice.startsWith("Yes. ");
  const paragraph = [
    yes ? `Yes, but ${notice.charAt(5).toLowerCase()}${notice.slice(6)}` : notice,
    fact("Deadline"),
    `Who decides: ${fact("Who decides")}`,
    `Fine cap: ${fact("Cap")}`,
    fact("If you don't pay"),
  ].join(" ");
  return {
    ...a,
    paragraph,
    law: fact("Law"),
    condo: d.kindChoice,
    url: `${SITE}/answers/${a.slug}`,
    letter: `/open/fine-dispute/${stateSlug(a.state)}`,
    description: `${a.state} HOA fines: notice, hearing, who decides, the cap, and a free letter to contest one.`,
  };
}
