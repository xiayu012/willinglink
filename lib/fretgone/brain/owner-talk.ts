// 门口“只是打听”那条路另加一段“很多业主怎么说”（jimmy 2027-01-02：“利用上那个 4.9 万个案例帖子底下的那些评论”，不求百分百严谨）。
// 翻库由代码固定做：每次都翻，不靠模型自觉。帖子和高赞评论事先挑好搬进网站库 fretgone.owner_talk（lib/db/migrations/manual/fretgone-owner-talk.sql）。
// 跟 Sonar 那份同时做，只往后面接一段；查不到、出错、来不及，就跟没有这一段一样。
// 链接和年份由代码接，模型只报第几帖：链接不拼不猜，老价格看得出是哪年的。
// r/PropertyManagement 不取：那是物业从业者和房东的版，混进来的是出租房和公司电话系统。
import postgres from "postgres";
import { HELPER_MODEL } from "./engine";
import type { gateway } from "./gateway";
import { scrubShapes, type Source } from "./sources";

export type Thread = { url: string; title: string; year: number; replies: string[] };
/** text 链接在正文里（邮件用）；plain 不带链接，原帖在 sources 里（网页那行“依据”）。 */
export type OwnerSay = { text: string; plain: string; sources: Source[]; usd: number };
export type Find = (groups: string[][]) => Promise<Thread[]>;

const THREADS = 12;
const HEADS = ["What other owners say (their own accounts, not checked by us):", "很多业主怎么说（网友自己的说法，我们没核实）："] as const;

/** 软文、公司自荐、版务留言：不拿来当“业主怎么说”。 */
export const PITCH = /\b(i (work|am working) (for|at|with)|i['’]m (with|from) [A-Z]|we['’ ]a?re (actually )?building|i['’]?m building|full disclosure|dm me|pm me|email me|message me|send me a (message|dm|chat)|reach out to (me|us)|feel free to (contact|reach)|check out (our|my)|our (software|platform|app|product|service)s?\b|my (company|firm|startup)|(schedule|book) a (demo|call)|action was performed automatically|post has been (automatically )?removed)|[\w.+-]+@[\w-]+\.[a-z]{2,}/i;

/** 这段最多几条（2027-01-02：20 帖实跑里它常比正文还长）。代码截，不靠模型数。 */
const MOST_BULLETS = 2;
/** 讲法律怎么规定的整条不要：网友记错的规定（实跑里出过“州里规定至少 10% 准备金”）不能借我们的嘴转述，法律由上面正文和它的出处讲。 */
export const LAW_CLAIM = /\b(by law|laws? (says?|requires?|allows?|caps?|limits?|prohibits?|bans?|only)|(under|per) [a-z ]{0,20}laws?\b|state[- ](minimum|mandated?|required|cap|limit)|statutes?|(civil|property) code|legally (required|cannot|can't|must|may not))|法律(规定|要求|允许|禁止|上限)|州法|州里?规定|依法/i;

/** 说“这些回复没讲到”的不是业主的话（40 帖实跑里整段只剩这么一句也摆出来过）。 */
const NOT_SAID = /\b(none of (the|these) (replies|threads|posts|comments)|(replies|threads|posts|comments) (here )?(do not|don['’]t|are unrelated|are about)|rest of the (replies|threads|posts))\b|(回复|帖子|评论)[^。]{0,8}(没有|未|都不)(提|涉及|讨论|回答)/i;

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
const SUM = `Below are a question about homeowner associations and replies from numbered forum threads. In the language of the question, give at most four short bullets of what these people say that helps answer it: names, prices, experiences, including where they disagree. Say it as what some owners say. End each bullet with the numbers of the replies it uses, like [3.2]. Only what the replies say; leave out advertising and threads about something else. Keep only bullets that directly answer this question; if you are not sure any do, answer NONE.`;

/** 点开那一行看到的：用到的那一两条评论原话，太长截短；邮箱、电话、门牌抹掉。 */
const quote = (replies: string[]) => scrubShapes(replies.map((r) => r.replace(/https?:\/\/\S+/g, "").trim()).map((r) => (r.length > 480 ? `${r.slice(0, 480).replace(/\s+\S*$/, "")} …` : r)).join("\n\n"));

const MARK = /[[【](\d+(?:\.\d+)?(?:\s*[,，、]\s*\d+(?:\.\d+)?)*)[\]】]/g;

/** 模型交回来的几条：没标对帖子号的不要，它自己写的网址去掉；链接、年份、原话代码接。 */
export function bullets(text: string, threads: Thread[], zh: boolean): { lines: string[]; plain: string[]; sources: Source[] } {
  const lines: string[] = [], plain: string[] = [], used = new Map<Thread, Set<string>>();
  for (const raw of text.split("\n")) {
    // [3.2]：第 3 帖第 2 条。只写了帖子号的，点开只给链接。
    const marks = [...raw.matchAll(MARK)].flatMap((m) => m[1].split(/[,，、]/).map((x) => x.trim().split(".").map(Number)));
    const from = [...new Set(marks.map(([i]) => threads[i - 1]))].filter(Boolean).slice(0, 2);
    const said = raw.replace(MARK, "").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/https?:\/\/\S+/g, "").replace(/^\s*(?:[-*•]|\d+[.)、])\s*/, "").replace(/[ \t]*[(（][\s,;，、]*[)）]/g, "").replace(/[ \t]+(?=[.,;:!?。，；：！？）)])/g, "").replace(/\bThreads? \d+(?:\.\d+)?\b/g, "One thread").trim();
    if (!from.length || !said || LAW_CLAIM.test(said) || NOT_SAID.test(said)) continue;
    const links = from.map((t) => `[${zh ? `${t.year} 年原帖` : `${t.year} thread`}](${t.url})`);
    lines.push(`- ${said} ${links.join(" ")}`);
    // 网页上不带链接，年份照样跟在句尾：2023 年的价钱、“这周就打电话”这种话，看得出是旧的。
    const years = [...new Set(from.map((t) => t.year))].join(zh ? "、" : ", ");
    plain.push(zh ? `- ${said}（${years} 年）` : `- ${said} (${years})`);
    for (const t of from) {
      const had = used.get(t) ?? new Set<string>();
      used.set(t, had);
      for (const [i, r] of marks) if (threads[i - 1] === t && r && t.replies[r - 1]) had.add(t.replies[r - 1]);
    }
    if (lines.length === MOST_BULLETS) break;
  }
  const sources = [...used].map(([t, replies]): Source => {
    const passage = quote([...replies].slice(0, 2));
    return { name: `${zh ? `${t.year} 年原帖：` : `${t.year} thread: `}${t.title.length > 60 ? `${t.title.slice(0, 60).trimEnd()}…` : t.title}`, where: "reddit.com", url: t.url, ...(passage ? { passage } : {}) };
  });
  return { lines, plain, sources };
}

export async function ownersSay(call: typeof gateway, question: string, zh: boolean, find?: Find): Promise<OwnerSay> {
  let usd = 0;
  const none = (): OwnerSay => ({ text: "", plain: "", sources: [], usd });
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
    const pages = threads.map((t, i) => `[${i + 1}] ${t.title} (${t.year})\n${t.replies.map((r, j) => `[${i + 1}.${j + 1}] ${r}`).join("\n")}`).join("\n\n");
    const { lines, plain, sources } = bullets(await ask(SUM, `Question: ${question}\n${zh ? "Write the bullets in Simplified Chinese.\n" : ""}\n${pages}`, false, 15_000), threads, zh);
    const under = (list: string[]) => `${HEADS[zh ? 1 : 0]}\n${list.join("\n")}`;
    return lines.length ? { text: under(lines), plain: under(plain), sources, usd } : none();
  } catch (error) {
    console.warn("owner talk failed", error instanceof Error ? error.message.slice(0, 160) : "unknown");
    return none();
  }
}

const NOTE_THREADS = 8, NOTE_CHARS = 400;

/** 问出检索词、翻库，摆成给搜索模型看的原话；翻不到就是空的。 */
export async function ownerNotes(call: typeof gateway, question: string, find?: Find): Promise<{ notes: string; threads: Thread[]; usd: number }> {
  let usd = 0;
  const none = () => ({ notes: "", threads: [] as Thread[], usd });
  if (!find && !process.env.POSTGRES_URL?.trim()) return none();
  try {
    const r = await call({ model: HELPER_MODEL, why: "owner-talk", system: WORDS, note: "", messages: [{ role: "user", content: question }], tools: [], json: true, effort: "low", timeout: 4000, maxTokens: 1200 });
    usd += r?.usd ?? 0;
    const got = r?.message.content ?? "";
    const groups = (JSON.parse(got.slice(got.indexOf("{"), got.lastIndexOf("}") + 1)) as { groups?: unknown }).groups;
    if (!Array.isArray(groups)) return none();
    const threads = (await (find ?? findThreads)(groups.filter(Array.isArray) as string[][]))
      .map((t) => ({ ...t, replies: t.replies.filter((x) => !PITCH.test(x)).map((x) => scrubShapes(x.replace(/https?:\/\/\S+/g, "").trim()).slice(0, NOTE_CHARS)) }))
      .filter((t) => t.replies.length)
      .slice(0, NOTE_THREADS);
    const notes = threads.map((t, i) => `${t.title} (${t.year})\n${t.replies.map((x, j) => `[${i + 1}.${j + 1}] ${x}`).join("\n")}`).join("\n\n");
    return { notes, threads, usd };
  } catch (error) {
    console.warn("owner notes failed", error instanceof Error ? error.message.slice(0, 160) : "unknown");
    return none();
  }
}

const OWN_MARKS = /(?:[ \t]*\[\d{1,2}\.\d{1,2}(?:\s*[,;，、]\s*\d{1,2}\.\d{1,2})*\])+/g;

/** 回答里标了原话号的句子：代码接上“网友帖子 + 年份”和原帖；讲法律怎么规定的那句不要。标号全拿掉。 */
export function weave(answer: string, threads: Thread[], zh: boolean): { text: string; plain: string; sources: Source[] } {
  const used = new Map<Thread, Set<string>>();
  const moved = answer.replace(new RegExp(`([.!?。！？])(${OWN_MARKS.source})`, "g"), "$2$1");
  const linked: string[] = [], bare: string[] = [];
  for (const line of moved.split("\n")) {
    const parts = line.split(/(?<=[.!?])(?=\s)|(?<=[。！？])/).map((part) => {
      const from: Thread[] = [];
      for (const mark of part.match(OWN_MARKS) ?? []) for (const [, i, r] of mark.matchAll(/(\d+)\.(\d+)/g)) {
        const t = threads[Number(i) - 1], reply = t?.replies[Number(r) - 1];
        if (!t || !reply) continue;
        if (!from.includes(t)) from.push(t);
        used.set(t, (used.get(t) ?? new Set<string>()).add(reply));
      }
      return { said: part.replace(OWN_MARKS, ""), from };
    }).filter((x) => !(x.from.length && LAW_CLAIM.test(x.said)));
    const put = (links: boolean) => parts.map((x) => {
      if (!x.from.length) return x.said;
      const years = [...new Set(x.from.map((t) => t.year))].join(zh ? "、" : ", ");
      const tag = links ? ` ${x.from.map((t) => `[${zh ? `${t.year} 年原帖` : `${t.year} owner post`}](${t.url})`).join(" ")}` : zh ? `（网友帖子，${years} 年）` : ` (owner posts, ${years})`;
      return x.said.replace(/([.!?。！？:：*]*)$/, `${tag}$1`);
    }).join("");
    if (line.trim() && !parts.length) continue;
    linked.push(put(true));
    bare.push(put(false));
  }
  const sources = [...used].map(([t, replies]): Source => {
    const passage = quote([...replies].slice(0, 2));
    return { name: `${zh ? `${t.year} 年原帖：` : `${t.year} thread: `}${t.title.length > 60 ? `${t.title.slice(0, 60).trimEnd()}…` : t.title}`, where: "reddit.com", url: t.url, ...(passage ? { passage } : {}) };
  });
  return { text: linked.join("\n").trim(), plain: bare.join("\n").trim(), sources };
}
