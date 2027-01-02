// 网页上的主路（jimmy 2026-12-28）：拆成几步，每步一个只干一件事的 AI，只问它一句话。头一回先过门口（door.ts：不归我们办的在那里回绝，不进来），再五问：关键点、查答案、该怎么办、动手做、跟他说；往后三问：这句要什么、动手做、回他。
// 每一步看到的是整段来往写成的一份记录（chat-state.ts recordOf），不是一个越聊越长的 AI。以前那个什么都管的主 AI 留在下面当参考，不再走。
// 它说的话、写的信原样给他（jimmy 2026-12-28：挑可疑、交回去改那一步整个拿掉）：后面没有别的步骤再看、再动它的字。
// 信框、替他寄、存底稿照旧在 app/api/open/brain/route.ts。
// 网页和邮件都走这里，记录是同一种（chat-state.ts）。短信不走。FRETGONE_CHAT_ROAD=0：两样都退回卷宗那条老路，只留这一条退路；退回去、再回来都接得上。
import { generateText, jsonSchema, type ModelMessage, stepCountIs, type StepResult, tool, type ToolSet } from "ai";
import type { BrainReply, BrainState, CartItem, talk } from "./brain";
import { beyondLetter, beyondOn, HANDS } from "./beyond-letter";
import { addCards, HAND_IDS, handCard } from "./hand-cards";
import { type CaseTurn, fileOf, guessedFrom, hearHands, LETTER, LOOKUPS, type Ms, quoted, timed, today, withGuessBox } from "./case-file";
import { noteTool } from "./call-log";
import { chatModel } from "./chat-model";
import { chatOf, cleanChat, isShown, recordOf, shownCall } from "./chat-state";
import { deskTool, pageDesk } from "./desk";
import { atDoor } from "./door";
import { ENGINE_MODEL, HELPER_MODEL, plain } from "./engine";
import { fit } from "./fit";
import { gateway } from "./gateway";
import { LETTER_TOOL } from "./hand-in";
import { dated } from "./letter-blanks";
import type { SendAsk } from "./hands/connect";
import { sending } from "./hands/which-letter";
import { named, searchLaw, stateCode } from "./law-search";
import { tableFor } from "./law-table";
import { whole } from "./letter-boxes";
import type { Guess } from "./levers/clues";
import { sealLetter } from "./own-letter";
import { ANSWER_THEM, ANSWERED, ASK_INVITE, BELOW_WORDS, CARRY_OUT, GOAL, ONE_POINT, ownCameIn, SETTLE_IT, WHAT_NEXT, WHAT_NOW, WHOLE_MATTER } from "./own-words";
import { ownerNotes, weave } from "./owner-talk";
import { pageParts } from "./page-parts";
import { ABOUT, insideFor, menu, THINGS } from "./things";
import { pickSources, type Seen, signed, tableSeen, URL_IN } from "./sources";
import { searchWeb } from "./web";
import { heardFrom } from "./web-path";
import { LOOK, photosFor } from "@/lib/fretgone/violation/photo-look";
import { scrub } from "@/workers/gmail/brain.mjs";
import { talkIn } from "@/workers/gmail/talk-language.mjs";

export const chatRoadOn = () => process.env.FRETGONE_CHAT_ROAD !== "0";
/** 不催它（jimmy 2026-12-28：放宽到五十轮，可以很慢）：只在请求本身快到头时收手，桌上的信照当时的样子给他。
 *  网页一次最多三十分钟（route.ts maxDuration）；邮件那头的收信程序只等五分钟。 */
const STEPS = 50;
/** 查一次法条，最多摊这么多段原文。 */
const LAID_MOST = 30;
/** 摆给他看的法条最多这么多字。 */
const WEB_END_MS = 28 * 60_000, MAIL_END_MS = 270_000, ONE_ASK_MS = 240_000;
/** 查一样东西最多等这么久：数据库或网页卡住时照实说没查到，不让整个回合陪着等（2026-12-28 查法条卡过五分钟）。办事的不掐，免得办成了却以为没办。 */
/** 查答案这一步小模型来答，单价是主模型的二十分之一（jimmy 2026-12-29）。找关键点、定主意不行：换过，关键点一泛，后面全跟着偏；定主意会照着目录挑工具；写信办事也换过，信偏软，jimmy 当天叫换回来；跟他说也换过，不肯自己上网搜，还把“给我的法条原文”说漏嘴。 */
const BY_HELPER = new Set(["settle"]);
const OWNERS_MOST_MS = 10_000;
/** 段尾或单独一行的一串链接：“参考：[名字](网址) · [名字](网址)”，有没有“参考：”都算。句子中间的链接不动。 */
const LABEL = String.raw`(?:\*\*)?(?:[A-Za-z]{2,15}[ \t]){0,2}(?:sources?|links?|参考|来源|资料来源)(?:\*\*)?[ \t]*[:：](?:\*\*)?`;
/** “参考：某某指南 · [名字](网址)”：夹着的没链接的名字（网址不是搜索给的，web.ts 去掉了链接）也算这一串。 */
const NAMES = String.raw`(?:[^\n\[\]·|｜.!?。！？]{1,60}[·|｜])*`;
const LINK_TAIL = new RegExp(String.raw`(?:(?:^|(?<=[.!?。！？]))[ \t]*(?:${LABEL}${NAMES})?)(?:[ \t]*(?:[·|｜,，、;；]|and)?[ \t]*\[[^\]\n]*\]\(${URL_IN}\))+[ \t.。]*$`, "gim");
/** 链接全被拿掉、只剩名字的“Sources: …”整行：“依据”里已经有了。 */
const BARE_SOURCES = /^[ \t]*(?:\*\*)?(?:sources?|参考|来源|资料来源)(?:\*\*)?[ \t]*[:：](?:\*\*)?(?![^\n]*https?:)[^\n]*$/gim;
/** 两个网址是不是同一页：不看 http、www、末尾斜杠；Reddit 帖子只认帖子号。 */
const pageKey = (url: string) => url.replace(/^https?:\/\/(www\.)?/i, "").replace(/^(reddit\.com\/r\/\w+\/comments\/\w+).*$/i, "$1").replace(/\/$/, "");
const LOOK_MOST_MS = Number(process.env.FRETGONE_LOOK_MOST_MS) || 75_000;

type Options = NonNullable<Parameters<typeof talk>[2]> & { guess?: Guess };
type Spec = { type: "function"; function: { name: string; description: string; parameters: unknown } };
type Use = (name: string, args: Record<string, unknown>) => Promise<unknown>;
type Engine = { tools: Spec[]; use: (name: string, args: Record<string, unknown>) => Promise<unknown>; onText?: (piece: string) => void };
/** 换得掉的几处，考试时用。 */
type Deps = { pages?: typeof pageParts; look?: typeof photosFor; law?: typeof searchLaw; web?: typeof searchWeb; talk?: typeof ownerNotes; now?: () => number };

/** 来往里查到过的东西。 */
const resultsIn = (list: ModelMessage[]) => list.flatMap((m) => (m.role === "tool" ? m.content : [])).flatMap((p) => (p.type === "tool-result" && p.output.type === "text" && !isShown(p.output.value) ? [p.output.value] : []));
/** 记进来往的那一行，也是“这件事查过了”的记号。 */
const LOOKED_UP = "What was looked up about it: ";
/** 工具说明的头一句。 */
const headline = (text: unknown) => String(text).split(/(?<=[.!?])\s/)[0];
/** 第一步手里的：只看，不办事。 */
const READS = new Set(["read_law", "read_sample_documents", "search_web", "open_page", "state_office", ABOUT]);
/** 真去办事的那几样（open_claim 名字像查东西，也是办事）。 */
const acts = (name: string) => name !== "write_letter" && (!LOOKUPS.test(name) || name === "open_claim");
/** 查东西的，到点就不等了。 */
export const inTime = <T>(name: string, work: Promise<T>, most = LOOK_MOST_MS): Promise<T | { error: string }> => {
  if (acts(name)) return work;
  let timer: ReturnType<typeof setTimeout> | undefined;
  return Promise.race([work, new Promise<{ error: string }>((go) => { timer = setTimeout(() => go({ error: "that took too long, nothing came back" }), most); })]).finally(() => clearTimeout(timer));
};
/** 网页或邮件的一回合：以前的来往加上这一句 → 回话（信标好头尾）和新的来往。没答成返回空回话，由外面照旧直接回答。 */
export async function chatTurn(run: typeof talk, before: BrainState | undefined, said: string, came: string, options: Options, call: typeof gateway = gateway, about = options.background, { pages = pageParts, look = photosFor, law = searchLaw, web = searchWeb, talk: owners = ownerNotes, now = Date.now }: Deps = {}): Promise<CaseTurn> {
  const began = now(), ms: Ms = {}, steps: string[] = [];
  const file = fileOf(before), past = chatOf(before), own = [...ownCameIn(file), ...(came.startsWith(ANSWERED) ? [] : [came])].join("\n\n");
  // 前三问每件事只问一次。以前没真查过的（只打了个招呼、正在漏水先救急），他再开口就从头问。
  const first = !past.length || (!options.notice && !options.inbound && !came.startsWith(ANSWERED) && !past.some((m) => m.role === "user" && JSON.stringify(m.content).includes(LOOKED_UP)));
  const mail = sending(past), hand = hearHands(file?.court, options.guess, own), zh = talkIn([...ownCameIn(file), ...(came.startsWith(ANSWERED) ? [] : [came])]) === "zh";
  // 以前跟他说过什么从来往里看：邮件每封单独来，会话是空的，只看会话会把问过的又问一遍。
  const shown: BrainState = { ...(before ?? { drafts: [] }), messages: past.flatMap((m) => (m.role === "tool" || m.role === "system" ? [] : [{ role: m.role, content: typeof m.content === "string" ? m.content : m.content.flatMap((p) => (p.type === "text" ? [p.text] : [])).join("\n") }])) };
  // 以前查到的、卷宗。以前写的信不算。
  const known = [...(file ? [file.point, ...file.entries.filter((e) => !e.startsWith(LETTER))] : []), ...resultsIn(past)];
  let usd = 0, asks: string[] = [], send: SendAsk | undefined, chat = past, facts: string[] = [], letters: string[] = [], retried = false, answered = false, asked = false, cards: CartItem[] = [];
  let point = before?.point ?? file?.point ?? "", settled = "", plan = "", spokenNow = "";
  let basis: CaseTurn["basis"];
  /** 这一回读到的法条、结论表、网页：回话引了哪样，页面下面就摆哪样的链接（sources.ts）。 */
  const seenNow: Seen[] = [];
  const cite = (seen: Seen[], said: string) => { const list = signed(pickSources(seen, said)); if (list.length) basis = { sources: list }; };
  const engine = async (a: Engine) => {
    const use = hand.through(a.use);
    const images = await look(came).catch((): string[] => []);
    const list = [...a.tools.filter((t) => t.function.name !== "write_letter"), deskTool(LETTER_TOOL), ...["change_letter", ...(a.tools.some((t) => t.function.name === "fill_form") ? ["change_form"] : [])].map((name) => deskTool({ type: "function", function: { name, description: "", parameters: {} } }))].map((t) => withGuessBox(t, options.guess));
    /** 漏填了必填的格子：照实告诉它，让它自己补上再叫。 */
    const blank = (f: Spec["function"], args: Record<string, unknown>) => {
      const empty = ((f.parameters as { required?: string[] }).required ?? []).filter((k) => args[k] === undefined || args[k] === null || !String(args[k]).trim());
      return empty.length ? JSON.stringify({ error: `not run: ${empty.join(", ")} was empty`, needs: empty }) : "";
    };
    /**
     * 【样板之二，以后照着学】手伸出去，只差他一点东西，就开口跟他要。
     * jimmy 2026-12-28：“这改的两处真是太对味儿了，太对劲了……以后肯定要经常模仿一下。”
     * 好在哪：不写“记得要邮箱”这种规矩，也不替它写话。手自己最清楚差什么，代码只把“这件事还没开始、差哪几样”原样递给最后说话的那一步，
     * 怎么开口由它。每只手都一样，新接一只手不用改这里。
     * 来历：挡土墙案，拍照存证差他的邮箱，它就叫他自己去拍。
     */
    const waits = new Map<string, string>();
    /** 翻开过的那几页（things/）：定主意时看过的，动手、说话那两步也看得到，免得说话的人不知道接下来谁做什么。 */
    const opened = new Map<string, unknown>(), pagesOpen = () => (opened.size ? [`How the things we can do really go:\n${quoted([...opened.values()].map((x) => JSON.stringify(x)).join("\n"))}`] : []);
    const waiting = (f: Spec["function"], needs: unknown) => {
      if (!acts(f.name) || !Array.isArray(needs) || !needs.length) { waits.delete(f.name); return; }
      waits.set(f.name, `Not started: ${headline(f.description)} We can start it once they give us: ${needs.map((x) => String(x).replaceAll("_", " ")).join(", ")}.`);
    };
    const tools: ToolSet = Object.fromEntries(list.map(({ function: f }) => [f.name, tool({
      description: f.description, inputSchema: jsonSchema<Record<string, unknown>>(f.parameters as object),
      execute: (args, { toolCallId }) => noteTool(f.name, args, async () => {
        const missed = blank(f, args);
        // 真动了手的那样，说话那一步也要知道接下来谁做什么，不管它翻没翻开过。
        if (!missed) for (const t of THINGS) if ((f.name === "write_letter" && args.starts ? args.starts === t.id : t.hand === f.name && !t.inside) && !opened.has(t.id)) opened.set(t.id, { about: t.id, how_it_goes: t.page });
        if (missed) { if (acts(f.name)) waiting(f, (JSON.parse(missed) as { needs: string[] }).needs); return missed; }
        if (f.name === "write_letter") { options.onStep?.("writing"); return mail.wrote(toolCallId, args); }
        if (f.name === "change_letter") { options.onStep?.("writing"); return mail.changed(toolCallId, args); }
        // 里面那一层的哪一样还没翻开过就动手：要填哪几格在那一页上，先把那一页给它，它照着再叫一次（这一次什么都没填）。
        const sheet = insideFor(f.name, args);
        if (sheet && !opened.has(sheet.id)) {
          const page = (await use(ABOUT, { which: sheet.id })) as Record<string, unknown>;
          opened.set(sheet.id, page);
          return JSON.stringify({ error: `nothing filled yet: this is the page for ${sheet.id}; call ${f.name} again with its cells`, ...page });
        }
        const out = await timed(ms, `tool:${f.name}`, inTime(f.name, f.name === "open_page" ? openPage(args) : f.name === "change_form" ? use("fill_form", { form: args.form, change: { was: String(args.old_words), now: String(args.new_words ?? "") } }) : use(f.name, args))).catch(() => ({ error: "that did not work" }));
        if (acts(f.name)) waiting(f, (out as { missing?: unknown } | undefined)?.missing);
        if (f.name === ABOUT && !(out as { error?: unknown }).error) opened.set(String(args.which), out);
        const got = f.name === "send_letter" ? await mail.send(args, out) : out;
        if (f.name === "search_web") for (const url of (got as { sources?: string[] } | undefined)?.sources ?? []) seenNow.push({ kind: "search", url });
        return fit(got, stateCode(String(args.state ?? "")));
      }),
    })]));
    const openPage = async (args: Record<string, unknown>) => {
      options.onStep?.("open_page");
      const url = String(args.url ?? "").replace(/\s+/g, " ").trim(), wanted = String(args.looking_for ?? "");
      // 个人信息不许塞进网址里带出去。
      const page = scrub(url) === url ? await pages(url, [came, wanted]).catch(() => undefined) : undefined;
      if (!page) return { error: "could not open that page" };
      known.push(`${url}\n${page.whole}`);
      seenNow.push({ kind: "page", url, text: page.whole });
      const got = await pageDesk(call, page, url, wanted, own);
      usd += got.usd;
      steps.push(got.step);
      return got.out;
    };

    // 一步一步来，每步是一个只干这一件事的 AI，眼前只有这件事的记录和一句问话（jimmy 2026-12-28：不再用一个什么都管的主 AI）。
    // 一：关键点和它的答案。二：该怎么办。三：照着写信、填表、办事。四：跟他说。往后的回合关键点已经有了，从第二步起。
    const where = guessedFrom(options.guess);
    const end = began + (options.channel === "email" ? MAIL_END_MS : WEB_END_MS), left = () => end - now();
    const finished: StepResult<ToolSet>[] = [];
    /** 走一步。kit 空着就只想、只说。 */
    const step = async (name: string, system: string, before: ModelMessage[], ask: string, kit: ToolSet = {}): Promise<{ text: string; made: ModelMessage[] }> => {
      // 查资料的给后面写信、说话的留出时间（邮件一共只有四分半）。
      const spare = kit === reading ? 100_000 : 0, mineNow: StepResult<ToolSet>[] = [];
      const mind = chatModel({ call, model: BY_HELPER.has(name) ? HELPER_MODEL : ENGINE_MODEL, why: name, images: name === "point" ? [] : images, spent: (x) => { usd += x; }, timeout: () => Math.min(ONE_ASK_MS, Math.max(15_000, left() - spare)), again: () => { if (left() < 60_000) return false; retried = true; return true; } });
      await timed(ms, name, generateText({
        model: mind, ...(system ? { system } : {}), messages: [...before, { role: "user", content: ask }], tools: kit, maxRetries: 0, stopWhen: [stepCountIs(STEPS), () => left() - spare < 45_000],
        onStepFinish: (x) => { finished.push(x); mineNow.push(x); },
      })).catch((e) => { console.warn("step cut short", name, e instanceof Error ? e.message.slice(0, 200) : "unknown"); });
      const text = plain(mineNow.at(-1)?.text ?? "").trim();
      steps.push(`step:${name}:${text || mineNow.length ? mineNow.length : "failed"}`);
      return { text, made: (mineNow.at(-1)?.response.messages ?? []) as ModelMessage[] };
    };
    // 法条原文直接摊在它面前，不经柜台那个小模型转述（2026-12-28 斧头案：要的那条就在交过去的 44 段里，小模型没看见，交回来“没写”）。
    // 同一段对话里摊过的不再摊第二遍，一次最多三十段：原文是最花钱的一样（一回几十万字）。
    let laid = new Set<string>();
    const tabled = new Set<string>();
    const pagesOf: Use = async (name, args) => {
      options.onStep?.("read_law");
      // 原文之外，各州核对过的结论表里对得上的也给它（law-table.ts）。放在原文前面：记进来往时长的从后面截。
      const [got, table] = await Promise.all([
        timed(ms, "tool:read_law", inTime(name, law(String(args.state ?? ""), [String(args.question ?? ""), String(args.legal_wording ?? "")]))).catch(() => ({ error: "the look-up failed, so this says nothing about the law" })),
        timed(ms, "tool:law_table", tableFor(call, String(args.state ?? ""), String(args.question ?? ""), tabled)).catch(() => ({ text: "", usd: 0, topics: [] })),
      ]);
      usd += table.usd;
      if (table.text) steps.push(`law-table:${table.topics.join(",")}`);
      seenNow.push(...tableSeen(table.text), ...(Array.isArray(got) ? got.map((p) => ({ kind: "law" as const, url: p.url, text: p.text })) : []));
      if (!Array.isArray(got)) return [table.text, JSON.stringify(got)].filter(Boolean).join("\n---\n");
      const all = got.slice(0, LAID_MOST).map((p) => named(p.url, p.text)), fresh = all.filter((x) => !laid.has(x));
      for (const x of fresh) laid.add(x);
      return [...(table.text ? [table.text] : []), ...fresh, ...(got.notHeld?.length ? [`Our library does not hold ${got.notHeld.join(", ")}: that says nothing about whether it exists. The web may have it.`] : []), ...(fresh.length < all.length ? [`${all.length - fresh.length} more passages are ones you already have above.`] : [])].join("\n---\n") || "Nothing found in our library. The web may have it.";
    };
    // 照旧从 hand 那里过：是猜的州由代码说一句，读过的条号填表时认。
    const heard = hand.through(pagesOf), lawSpec = list.find((t) => t.function.name === "read_law")?.function;
    const reading: ToolSet = Object.fromEntries(Object.entries(tools).filter(([name]) => READS.has(name)).map(([name, t]) => [name, name !== "read_law" || !lawSpec ? t : tool({ description: t.description, inputSchema: t.inputSchema as ReturnType<typeof jsonSchema<Record<string, unknown>>>, execute: (args) => noteTool(name, args, async () => blank(lawSpec, args) || String(await heard(name, args))) })]));
    const doing: ToolSet = Object.fromEntries(Object.entries(tools).filter(([name]) => !READS.has(name) || name === ABOUT));
    const dayAndPlace = [today(began).trim(), ...(where ? [where] : [])].join("\n");
    /** 头一回：关键点、查到的答案、该怎么办，接着往下答。定主意的只拿到结论，不带原文：原文最费钱，它有疑问自己再翻（2026-12-29 三个帖子主意都不错）。 */
    let thread: ModelMessage[] = [];
    // 门口：还没放进来过的才问。带了照片、文件的，家里此刻正出事的，直接进。
    // 上一句短答过的，这一句照头一件正事走五步。
    const seen = first && !point && !images.length && !options.attached && !before?.chat?.asked ? await timed(ms, "door", atDoor(call, came, recordOf(past))) : { ask: false, usd: 0 };
    usd += seen.usd;
    // 搜一下就能答好的：他的原话给带搜索的模型，答案带出处，后面代码接一句。搜不成就照常走五步。
    if (seen.ask && !past.length && !options.notice && !options.inbound && !came.startsWith(ANSWERED)) {
      options.onStep?.("search_web");
      // 先翻业主原话，交给搜索模型一次写成一个回答；翻不到、来不及就照常只搜。
      const dug = await inTime("read_owner_talk", timed(ms, "owners", owners(call, String(scrub(came)))), OWNERS_MOST_MS).catch(() => undefined);
      const owned = dug && "notes" in dug ? dug : undefined;
      usd += owned?.usd ?? 0;
      const got = await timed(ms, "ask", web(came, true, owned?.notes ?? ""));
      usd += got.usd;
      const { found: raw, sources = [] } = got.out as { found?: string; sources?: string[] };
      const say = raw ? weave(raw, owned?.threads ?? [], zh) : undefined;
      const found = say && (options.channel ?? "web") === "web" ? say.plain : say?.text;
      if (found) {
        steps.push("step:door:ask");
        if (say?.sources.length) steps.push("step:door:owners");
        // 网页上出处摆在回话下面的卡里，回话里不再堆一份网址；邮件没有卡，照旧写在信里。
        const onPage = (options.channel ?? "web") === "web";
        const linksIn = (text: string) => [...text.matchAll(new RegExp(String.raw`\]\((${URL_IN})\)`, "g"))].map((m) => m[1]);
        const inText = linksIn(found);
        // 网页上网页来源和原帖都收进“依据”那一行（2027-01-02）：段尾列链接的那一串、[3] 这种标号都不再摆，原帖链接也不夹在正文里。邮件没有那一行，照旧写在信里。
        let shown = found.trim();
        if (onPage) {
          const web = pickSources([...sources, ...inText].map((url) => ({ kind: "search" as const, url })), [found, ...sources].join("\n"));
          // 同一个 Reddit 帖子，搜索给的网址带标题尾巴、业主那段的不带：只列一行，留有原话和标题的那一行。
          const theirs = say?.sources ?? [], held = new Set(theirs.map((x) => pageKey(x.url)));
          const list = signed([...web.filter((x) => !held.has(pageKey(x.url))), ...theirs]);
          if (list.length) basis = { sources: list };
          const listed = (url: string) => list.some((x) => pageKey(x.url) === pageKey(url));
          shown = shown.replace(/[ \t]?(?:\[\d{1,2}\])+(?!\()/g, "").replace(LINK_TAIL, (tail) => (linksIn(tail).every(listed) ? "" : tail)).replace(list.length ? BARE_SOURCES : /(?!)/, "").replace(/[ \t]+$/gm, "").replace(/\n{3,}/g, "\n\n").trim();
        }
        spokenNow = [shown, ...(sources.length && !onPage ? [`${zh ? "来源：" : "Sources:"}\n${sources.map((x, i) => `[${i + 1}] ${x}`).join("\n")}`] : []), ASK_INVITE[zh ? 1 : 0]].join("\n\n");
        chat = [{ role: "user", content: `${today(began).trim()}\n\n${came}` }, { role: "assistant", content: [{ type: "text", text: spokenNow }] }];
        asked = answered = true;
        return { text: spokenNow, usd: 0, timing: { tools: [] } };
      }
      steps.push("step:door:ask:failed");
    }
    if (seen.usd) steps.push("step:door:in");
    if (first) {
      const asked = `${quoted(own)}\n\n${ONE_POINT}`;
      const settle = async () => {
        const got = await step("point", WHOLE_MATTER, [], asked);
        point = got.text.slice(0, 1500);
        if (!point) return;
        const lookUp = [recordOf(past), dayAndPlace, SETTLE_IT].filter(Boolean).join("\n\n"), opened: ModelMessage[] = [{ role: "user", content: asked }, { role: "assistant", content: point }];
        const found = await step("settle", WHOLE_MATTER, opened, lookUp, reading);
        // 一样都没查的不算查过：那是还没说出什么事。
        settled = found.made.some((m) => m.role === "tool") ? found.text.slice(0, 2000) : "";
        if (settled) thread = [...opened, { role: "user", content: lookUp }, { role: "assistant", content: settled }];
      };
      const ask = settle();
      await ask;
    }
    // 这件事以外我们手里已有的（他在别处说过的、在办的事、邮件往来）：每回现给，只给这一回看，不记进来往，免得越滚越长。
    const aside = ([["From before, not part of this matter:", options.status], ["What we already had about them:", about]] as const).flatMap(([label, text]) => (text ? [`${label}\n${quoted(text)}`] : []));
    const facts0 = [today(began).trim(), ...(first && where ? [where] : [])].join("\n");
    /** 他这一句和我们为它想好的，记进来往的就是这一条；他的话以外的都接在后面，看他原话时从那里切掉（chat-state.ts asSaid）。 */
    const thoughts = () => [...(first && point ? [`What it turns on: ${point}`] : []), ...(settled ? [`${LOOKED_UP}${settled}`] : []), ...(plan ? [`What was decided: ${plan}`] : [])];
    const say = (extra: string[]): ModelMessage => ({ role: "user", content: [facts0, ...extra, came, ...(images.length ? [LOOK] : []), ...thoughts()].join("\n\n") });
    /** 这件事到现在的记录，给下一步看。 */
    const soFar = (more: string[] = []) => [recordOf(past), ...aside, dayAndPlace, `What they just wrote:\n${quoted(came)}`, ...(images.length ? [LOOK] : []), ...(first || !point || recordOf(past).includes(point) ? [] : [`What it turns on: ${point}`]), ...thoughts(), ...more].filter(Boolean).join("\n\n");
    if (!thread.length) laid = new Set();
    /**
     * 【样板之一，以后照着学】先让它看一眼自己有哪些手，再问该怎么办。
     * jimmy 2026-12-28：“这改的两处真是太对味儿了，太对劲了……以后肯定要经常模仿一下。”
     * 好在哪：不教它什么时候用哪只手，只让它知道自己有手，用不用、用哪只由它判断；单子从工具说明的头一句现取，新接一只手自动就在里面。
     * 来历：挡土墙案，明明有拍照存证，它却叫他自己附上带日期的照片，因为定主意的时候没人告诉它我们会这个。
     */
    const can = `Things we can do for them:\n${menu(Object.entries(doing).map(([name, t]) => ({ name, first: headline(t.description) }))).join("\n")}`;
    plan = (thread.length ? await step("decide", WHOLE_MATTER, thread, [...aside, can, WHAT_NOW].join("\n\n"), reading) : await step("decide", WHOLE_MATTER, [], `${soFar()}\n\n${can}\n\n${first ? WHAT_NOW : WHAT_NEXT}`, reading)).text.slice(0, 4000);
    const did = await step("do", WHOLE_MATTER, [], `${soFar(pagesOpen())}\n\n${CARRY_OUT}`, doing);
    const day = new Date(began);
    const letterNow = () => mail.drafts().map((x) => ({ ...x, text: dated(x.text, day), subject: dated(x.subject, day) }));
    const [formsLine, ...others] = hand.lines({ zh, letter: mail.drafts().length > 0, before: shown, channel: options.channel });
    const made = [formsLine, ...others, ...hand.got.papers.values(), ...letterNow().map((x) => `Letter to ${x.to}:\n${whole(x)}`)].filter(Boolean).join("\n\n");
    options.onStep?.("look_again");
    const goes = mail.asks();
    // 说话的时候看出信或表里有一处不对，当场就能改；没有这两样时它只好叫他自己改（2026-12-29 北卡、佐治亚留底：“签之前把那一行改成……”）。
    // 它自己上网搜，跟平常聊天一样；法条原文不给，前面查过了，原文又最费钱。
    const searching: ToolSet = Object.fromEntries(Object.entries(tools).filter(([name]) => name === "search_web" || name === "open_page"));
    const touchUp: ToolSet = made ? Object.fromEntries(Object.entries(doing).filter(([name]) => name === "change_letter" || name === "change_form")) : {};
    const told = await step("tell", GOAL, [], `${soFar([`${BELOW_WORDS}\n${made ? quoted(made) : "Nothing."}`, ...(goes ? [`We are emailing it to them now to check. After their YES we send it to ${goes.to.join(", ")}.`] : []), ...waits.values(), ...pagesOpen(), ...(did.text ? [`Note from the one who made it: ${did.text}`] : [])])}${first ? "" : `\n\n${ANSWER_THEM}`}`, { ...searching, ...touchUp });
    const spoken = told.text;
    /* 参考代码，不再走（jimmy 2026-12-28）：一个主 AI 拿着全部工具，自己查、写、改、说、回头看。换成了上面一步一步的做法，缺什么再从这里拿。
    // 一个大循环：查、写、改、说、回头看，每一步工具都在手上。说完了把他会收到的整份摆给它看，它觉得没有要改的才算完。
    // 还可能改，所以字不边想边往屏幕上写，只说在做什么。
    const since = () => now() - began, end = options.channel === "email" ? MAIL_END_MS : WEB_END_MS;
    const model = chatModel({ call, images, spent: (x) => { usd += x; }, timeout: () => Math.min(ONE_ASK_MS, Math.max(15_000, end - since())), again: () => { if (since() > end - 60_000) return false; retried = true; return true; } });
    const finished: StepResult<ToolSet>[] = [], talkNow = [...past, say(aside)], day = new Date(began);
    const letterNow = () => mail.drafts().map((x) => ({ ...x, text: dated(x.text, day), subject: dated(x.subject, day) }));
    let spoken = "";
    // 走一趟：查、写、改随便几轮，直到它不再动工具。broke：半路断了，已经做好的照样算数。
    const go = async () => {
      const mineNow: StepResult<ToolSet>[] = [];
      let broke = false;
      await generateText({
        model, system: GOAL, messages: [...talkNow], tools, maxRetries: 0,
        stopWhen: [stepCountIs(Math.max(1, STEPS - finished.length)), () => since() > end - 30_000],
        onStepFinish: (s) => { finished.push(s); mineNow.push(s); if (s.toolCalls.some((c) => LOOKUPS.test(c.toolName))) options.onStep?.("writing"); },
      }).catch((e) => { broke = true; console.warn("chat road cut short", e instanceof Error ? e.message.slice(0, 200) : "unknown"); });
      if (mineNow.length) talkNow.push(...(mineNow.at(-1)!.response.messages as ModelMessage[]));
      // 停下来说的那段就是回话；最后没开口的，前面边做边说的也算。
      const said = plain(mineNow.at(-1)?.text ?? "").trim() || mineNow.map((s) => plain(s.text).trim()).filter(Boolean).join("\n\n");
      return { said, used: mineNow.some((s) => s.toolCalls.length > 0), broke };
    };
    const wholeNow = () => { const [head, ...tail] = hand.lines({ zh, letter: mail.drafts().length > 0, before: shown, channel: options.channel }); return [head, spoken, ...tail, ...hand.got.papers.values(), ...letterNow().map((x) => `Letter to ${x.to}:\n${whole(x)}`)].filter(Boolean).join("\n\n"); };
    const NOTHING = /^\W*NOTHING\b/;
    await timed(ms, "chat", (async () => {
      let last = await go();
      spoken = last.said;
      while (!last.broke && finished.length < STEPS && since() < end - 90_000) {
        options.onStep?.("look_again");
        talkNow.push({ role: "user", content: ONCE_MORE(wholeNow()) });
        last = await go();
        const none = !last.said || NOTHING.test(last.said);
        if (!none) spoken = last.said;
        steps.push(`look:${last.used ? "changed" : none ? "nothing" : "said"}`);
        if (none && !last.used) break;
      }
    })());
    */
    // 收下的信：同一封写了两遍的只留后写的，写信的日子填上，别的一个字不动。
    const back = did.made, results = finished.flatMap((s) => s.toolResults), mine = letterNow();
    send = mail.asks();

    if (!spoken && !mine.length && !send) throw new Error("the turn ended without a word");

    facts = resultsIn(back).map((x) => x.slice(0, 400));
    // 这几只手它自己都有：要不要用由它定，不再另找一个知道得更少的来推（2026-12-28：只说几位证人，却问每一户的门牌）。
    const holds = HANDS.every((h) => a.tools.some((t) => t.function.name === h.id));
    const cart = (options.channel ?? "web") === "web", tried = cart ? hand.reached([...waits.keys()].filter((id) => HAND_IDS.includes(id))).tried : [];
    const more = beyondOn() && (cart || !holds) && !options.notice && !options.inbound ? await timed(ms, "beyond", beyondLetter({ point, facts, letter: mine.map(whole).join("\n\n"), zh, wrote: said, earlier: ownCameIn(file), byMail: options.channel === "email", cart, had: [...hand.had(shown), ...tried], canRemind: !holds && (!mine.length || Boolean(send)) && a.tools.some((x) => x.function.name === "set_reminder") && !results.some((x) => x.toolName === "set_reminder"), today: new Date(began).toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" }), use: a.use, call }).catch(() => ({ lines: [], asks: [], usd: 0 }))) : { lines: [] as string[], asks: [] as string[], usd: 0 };
    usd += more.usd;
    // 它自己拿着全部的手时，挑功能那一步只往车里摆卡，不往话里添句子，也不另设提醒。
    asks = holds ? [] : more.asks ?? [];
    cards = [...tried.map((id) => handCard(id)), ...(("cards" in more ? more.cards : undefined) ?? [])];
    // 每轮说的话合在最后那一条里；被后写的顶掉的信不留：下一回它看到的就是他看到的。
    const kept = back.flatMap((m): ModelMessage[] => {
      const inPlay = (x: { toolName: string }) => /^(?:write_letter|change_letter|change_form)$/.test(x.toolName);
      if (m.role === "tool") { const content = m.content.filter((p) => p.type !== "tool-result" || !inPlay(p)); return content.length ? [{ ...m, content }] : []; }
      const calls = m.role !== "assistant" || typeof m.content === "string" ? [] : m.content.filter((p) => p.type === "tool-call" && !inPlay(p));
      return calls.length ? [{ role: "assistant", content: calls }] : [];
    });
    // 填过的表：这一回最后那份整个记下，改掉的那句下一回不会又回来。
    for (const [form, facts] of hand.got.given) { const id = `form_${form}_${began.toString(36)}`; kept.push({ role: "assistant", content: [{ type: "tool-call", toolCallId: id, toolName: "fill_form", input: { form, facts, whole: true } }] }, { role: "tool", content: [{ type: "tool-result", toolCallId: id, toolName: "fill_form", output: { type: "text", value: "{\"filled\":true}" } }] }); }
    if (mine.length) kept.push(
      { role: "assistant", content: mine.map((x) => ({ type: "tool-call" as const, toolCallId: x.id, toolName: "write_letter", input: { to: x.to, subject: x.subject, text: x.text, ...(x.starts && x.ref ? { starts: x.starts, ref: x.ref } : {}) } })) },
      { role: "tool", content: mine.map((x) => ({ type: "tool-result" as const, toolCallId: x.id, toolName: "write_letter", output: { type: "text" as const, value: shownCall } })) },
    );

    letters = mine.map(whole);
    const sealed = letters.map((x) => sealLetter(x));
    // 他叫我们寄的是以前写的：原样摆回信框，放在这一回的信后面。他在框里改过的就是他改的那封。
    for (const x of mail.again()) { letters.push(whole(x)); sealed.push(sealLetter(whole(x))); }

    spokenNow = spoken;
    // 页面下面只摆出处链接。想的经过、查资料的记录、法条原文只给 AI，不往页面上送。
    cite(seenNow, [spoken, ...mine.map(whole)].join("\n\n"));
    const [formsSaid, ...lines] = hand.lines({ zh, letter: sealed.length > 0, before: shown, channel: options.channel });
    chat = [...mail.kept(), say([]), ...kept, ...(spoken ? [{ role: "assistant" as const, content: [{ type: "text" as const, text: spoken }] }] : [])];
    answered = true;
    return { text: [spoken, formsSaid, ...lines, ...(holds ? [] : more.lines), ...sealed].filter(Boolean).join("\n\n"), usd: 0, timing: { tools: [] } };
  };
  // 没答成也交一个字，免得 talk 再走一遍它的老循环。
  const safe = (a: Engine) => engine(a).catch((e) => { console.warn("chat road failed", e instanceof Error ? e.message.slice(0, 200) : "unknown"); return { text: "-", usd: 0, timing: { tools: [] } }; });
  const reply: BrainReply | null = await run(before, said, { ...options, attached: "", natural: true, desk: true, known, heard: heardFrom(before, came, options.channel === "email"), engine: safe as never }).catch(() => null);
  const again = retried ? { retried: ["work" as const] } : {};
  if (!reply || !answered) {
    const waited = hand.lines({ zh, letter: false }).at(1);
    return { usd, ...again, failed: "work", keptChat: { ...(hand.got.court ? { court: hand.got.court } : {}), ...(before?.chat?.asked ? { asked: true as const } : {}), messages: [...past, { role: "user", content: came }], seen: (before?.messages.length ?? 0) + 1 }, ...(waited ? { line: waited } : {}) };
  }
  const text = hand.withPapers(reply), { forms, papers } = hand.got;
  const carted = addCards(reply, cards, hand.reached().used);
  const court = hand.got.court;
  return { usd, ...again, ...(basis ? { basis } : {}), spoken: spokenNow, asIs: [...papers.values(), ...letters].join("\n\n"), final: true, reply: { ...carted, text, ...(send && letters.length ? { send } : {}), ...(forms.length ? { forms } : {}), ...(asks.length ? { asks } : {}), usd: reply.usd + usd, steps: [...reply.steps, "case-file", "chat-road", ...steps, ...(papers.size ? ["papers"] : [])], timing: { ...reply.timing, tools: reply.timing?.tools ?? [], ms }, state: { ...carted.state, point, matter: undefined, chat: cleanChat({ ...(court ? { court } : {}), ...(asked ? { asked } : {}), messages: chat, seen: reply.state.messages.length }) } } };
}
