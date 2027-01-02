// 门口“只是打听”那条路另加一段“很多业主怎么说”（jimmy 2027-01-02：“利用上那个 4.9 万个案例帖子底下的那些评论”，不求百分百严谨）。
// 翻库由代码固定做：每次都翻，不靠模型自觉。帖子和高赞评论事先挑好搬进网站库 fretgone.owner_talk（lib/db/migrations/manual/fretgone-owner-talk.sql）。
// 跟 Sonar 那份同时做，只往后面接一段；查不到、出错、来不及，就跟没有这一段一样。
// 链接和年份由代码接，模型只报第几帖：链接不拼不猜，老价格看得出是哪年的。
// r/PropertyManagement 不取：那是物业从业者和房东的版，混进来的是出租房和公司电话系统。
import postgres from "postgres";
import { HELPER_MODEL } from "./engine";
import type { gateway } from "./gateway";

export type Thread = { url: string; title: string; year: number; replies: string[] };
export type OwnerSay = { text: string; urls: string[]; usd: number };
export type Find = (groups: string[][]) => Promise<Thread[]>;

const THREADS = 12;
const HEADS = ["What other owners say (their own accounts, not checked by us):", "很多业主怎么说（网友自己的说法，我们没核实）："] as const;

/** 软文、公司自荐、版务留言：不拿来当“业主怎么说”。 */
export const PITCH = /\b(i (work|am working) (for|at|with)|i['’]m (with|from) [A-Z]|we['’ ]a?re (actually )?building|i['’]?m building|full disclosure|dm me|pm me|email me|message me|send me a (message|dm|chat)|reach out to (me|us)|feel free to (contact|reach)|check out (our|my)|our (software|platform|app|product|service)s?\b|my (company|firm|startup)|(schedule|book) a (demo|call)|action was performed automatically|post has been (automatically )?removed)|[\w.+-]+@[\w-]+\.[a-z]{2,}/i;

/** 词只留字母数字，拼成全文检索的式子：一组里任一个，组和组都要有。 */
export function tsQuery(groups: string[][]): string {
  return groups
    .map((g) => g.map((term) => (String(term).toLowerCase().match(/[a-z0-9]+/g) ?? []).join(" <-> ")).filter(Boolean))
    .filter((g) => g.length)
    .map((g) => `(${g.join(" | ")})`)
    .join(" & ");
}

let pool: ReturnType<typeof postgres> | undefined;

export const findThreads: Find = async (groups) => {
  const url = process.env.POSTGRES_URL?.trim();
  if (!url) return [];
  pool ??= postgres(url, { max: 2, idle_timeout: 20, connect_timeout: 5 });
  // 先要每一组都对上；帖子太少就从后面去掉一组（第一组是正题）。
  for (let n = Math.min(groups.length, 3); n > 0; n--) {
    const q = tsQuery(groups.slice(0, n));
    if (!q) continue;
    const rows = await pool<{ url: string; title: string; year: number; replies: string[] }[]>`
      select url, title, year, replies from fretgone.owner_talk
      where words @@ to_tsquery('english', ${q}) and url not like '%/r/PropertyManagement/%'
      order by ts_rank(words, to_tsquery('english', ${q})) * ln(2 + jsonb_array_length(replies)) desc
      limit ${THREADS}`;
    if (rows.length >= 3 || (n === 1 && rows.length)) return [...rows];
  }
  return [];
};

const WORDS = `Give English search words for finding forum threads by homeowners that bear on the question below. The threads are from homeowner and condo association forums, so leave out words like HOA or association. JSON only: {"groups":[["synonym","synonym"],["..."]]}. One to three groups, the main subject first; a thread has to match one term of every group.`;
const SUM = `Below are a question about homeowner associations and replies from numbered forum threads. In the language of the question, give at most four short bullets of what these people say that helps answer it: names, prices, experiences, including where they disagree. Say it as what some owners say. End each bullet with its thread number like [3]. Only what the replies say; leave out advertising and threads about something else. If nothing helps, answer NONE.`;

/** 模型交回来的几条：没标对帖子号的不要，它自己写的网址去掉，链接和年份代码接。 */
export function bullets(text: string, threads: Thread[], zh: boolean): { lines: string[]; urls: string[] } {
  const urls: string[] = [], lines: string[] = [];
  for (const raw of text.split("\n")) {
    const nums = [...raw.matchAll(/[[【](\d+(?:\s*[,，、]\s*\d+)*)[\]】]/g)].flatMap((m) => m[1].split(/[,，、]/).map(Number));
    const from = [...new Set(nums)].map((i) => threads[i - 1]).filter(Boolean).slice(0, 2);
    const said = raw.replace(/[[【]\d+(?:\s*[,，、]\s*\d+)*[\]】]/g, "").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/https?:\/\/\S+/g, "").replace(/^\s*(?:[-*•]|\d+[.)、])\s*/, "").trim();
    if (!from.length || !said) continue;
    const links = from.map((t) => `[${zh ? `${t.year} 年原帖` : `${t.year} thread`}](${t.url})`);
    lines.push(`- ${said} ${links.join(" ")}`);
    urls.push(...from.map((t) => t.url));
    if (lines.length === 4) break;
  }
  return { lines, urls: [...new Set(urls)] };
}

export async function ownersSay(call: typeof gateway, question: string, zh: boolean, find?: Find): Promise<OwnerSay> {
  let usd = 0;
  const none = () => ({ text: "", urls: [], usd });
  if (!find && !process.env.POSTGRES_URL?.trim()) return none();
  const ask = async (system: string, content: string, json: boolean, timeout: number) => {
    const r = await call({ model: HELPER_MODEL, why: "owner-talk", system, note: "", messages: [{ role: "user", content }], tools: [], json, effort: "low", timeout, maxTokens: 1200 });
    usd += r?.usd ?? 0;
    return r?.message.content ?? "";
  };
  try {
    const got = await ask(WORDS, question, true, 8000);
    const groups = (JSON.parse(got.slice(got.indexOf("{"), got.lastIndexOf("}") + 1)) as { groups?: unknown }).groups;
    if (!Array.isArray(groups)) return none();
    const threads = (await (find ?? findThreads)(groups.filter(Array.isArray) as string[][]))
      .map((t) => ({ ...t, replies: t.replies.filter((r) => !PITCH.test(r)) }))
      .filter((t) => t.replies.length);
    if (!threads.length) return none();
    const pages = threads.map((t, i) => `[${i + 1}] ${t.title} (${t.year})\n${t.replies.map((r) => `- ${r}`).join("\n")}`).join("\n\n");
    const { lines, urls } = bullets(await ask(SUM, `Question: ${question}\n${zh ? "Write the bullets in Simplified Chinese.\n" : ""}\n${pages}`, false, 15_000), threads, zh);
    return lines.length ? { text: `${HEADS[zh ? 1 : 0]}\n${lines.join("\n")}`, urls, usd } : none();
  } catch (error) {
    console.warn("owner talk failed", error instanceof Error ? error.message.slice(0, 160) : "unknown");
    return none();
  }
}
