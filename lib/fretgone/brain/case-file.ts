import { isChinese } from "@/workers/gmail/talk-language.mjs";
import type { BrainReply, BrainState, talk } from "./brain";
import type { CourtForm } from "@/lib/fretgone/features/types";
import { beyondLetter, beyondOn, NEEDS } from "./beyond-letter";
import { beforeLetter, formsOf, photoLine, type SendAsk } from "./hands/connect";
import { shownText } from "./hands/court-packet";
import { courtBook, type Court } from "./hands/photo-record";
import { bareKey, filledLine, paperLine } from "./hands/fact-names";
import { type Facts, factsIn, instead, together } from "./hands/fill-form";
import { outsideKey } from "./hands/form-guide";
import { meetingLine } from "./hands/call-board-meeting";
import { phoneLine } from "./hands/phone-call";
import { claimLine } from "./hands/open-claim";
import { sentences } from "./cited";
import { lastLetter } from "./due-step";
import { ANSWERED, CAME, ownCameIn, WHOLE_MATTER, workSystem } from "./own-words";
import type { Guess } from "./levers/clues";
import { FIND_LEVER, leverHand, type Levers } from "./levers/connect";
import { LOOK, photosFor } from "@/lib/fretgone/violation/photo-look";
import { ENGINE_MODEL, plain } from "./engine";
import { gateway, type GatewayMessage } from "./gateway";
import { LETTER_STARTS, letterSpan, ownLetter, sealLetter } from "./own-letter";
import { pageParts } from "./page-parts";
import { fit } from "./fit";
import { citations, unreadRefs } from "./cited";
import { originalEntries } from "./letter-law";
import { renumber } from "./letter-gate";
import { stateCode } from "./law-search";
import { stateZh } from "./case-law";
import { toldBefore } from "./same-tongue";
import { mentions, stateNamed } from "./states";
import { type Chat, earlierLetters, fileFromChat } from "./chat-state";
import { saidWhen } from "./web-path";
import type { Settle, Settled } from "./settle-letter";
import { scrub } from "@/workers/gmail/brain.mjs";

// 老路：围着卷宗转，每回换一个新的 AI，只递给它卷宗加上刚来的话 → 想、自己去翻、做 → 放回卷宗 → 转过身告诉他。聊天记录不给它看。
// 网页和邮件 2026-12-28 起走 chat-road.ts。这里只为两样留着：FRETGONE_CHAT_ROAD=0 时的退路（只有这一条），和还没开的短信卷宗（sms-case.ts）。
// 卷宗本身不再另存：有整段来往的，要看时从来往里算（chat-state.ts fileFromChat）。
/** 答之前它先对自己说一句：整件事的扭转点在哪（jimmy 2026-12-26：“不是去问用户，而是一个提醒 AI 的动作”）。只有方向，不教规矩。 */
export const FIND_POINT = "What is the turning point of this whole matter: the one point that, if it flipped, the way one fact proven the other way can flip a court case, would change everything?";
// 从他现在该做什么讲起，不从内部的关键点讲起，也不叫他自己去查。
export const SAY_WHY = "In a few sentences, tell them what to do now and, in one sentence, what this letter is for.";
/** 他用中文写的点明用中文；别的语言跟着点走（点是用他的语言写的）。 */
export const sayWhy = (post: string) => (isChinese(post) ? SAY_WHY.replace("In a few sentences,", "In a few sentences, in Chinese,") : SAY_WHY);
/** 只留信本身：主题行（或称呼）之前的话、分隔线之后的交代、落款之后的交代都不要。
 *  2026-12-26 线上：“Notes before sending:” 前面没有分隔线，跟着信一起交出去了。 */
export function onlyTheLetter(text: string): string {
  const t = plain(text), from = t.search(LETTER_STARTS);
  if (from < 0) return "";
  const body = t.slice(from).split(/^[ \t]*-{3,}[ \t]*$/m)[0], at = letterSpan(body);
  return (at ? body.slice(0, at.end) : body).trim();
}
export const NEXT_WORK = "Do the next piece of work on this matter, built around that point.";
const SLOTS = {
  who: { type: "string", description: "Who this person is, and who signs the letter." },
  point: { type: "string", description: "The turning point as it stands now." },
  facts: { type: "array", maxItems: 8, items: { type: "string", maxLength: 400 }, description: "What was found, one fact each, first what answers what they asked. For law: the section and its conditions." },
  letter: { type: "string", description: "The full letter to send, in English. If no letter is needed now, write NONE: and the reason." },
};
const DONE = { type: "function" as const, function: { name: "put_in_file", description: "Put the finished work in the file.", parameters: { type: "object", properties: SLOTS, required: ["who", "point", "facts", "letter"] } } };
/** 能替他寄的时候多出来的几格。寄信做成格子、不做成工具：交卷那一步一做就收工，“寄卷宗里那封”排不到它后面
 *  （2026-12-27 线上：他明说“寄给他们”，寄信工具就在手边，它也没拿）。 */
const SEND_SLOTS = {
  send_to: { type: "array", maxItems: 5, items: { type: "string" }, description: "If this person asked us to send the letter for them, the email addresses it goes to. Otherwise empty." },
  their_name: { type: "string" },
  their_email: { type: "string" },
};
const DONE_SEND = { type: "function" as const, function: { ...DONE.function, parameters: { type: "object", properties: { ...SLOTS, ...SEND_SLOTS }, required: ["who", "point", "facts", "letter", "send_to"] } } };

export type CaseFile = { point: string; entries: string[]; /** 这件事走哪种法院证据册（hands/photo-record.ts）。 */ court?: Court };
const MOST = 24_000, STEPS = 8, STOP_LOOKING_MS = 110_000;
/** 过了这么久还没成就不重跑了，直接回答：整个请求只有 300 秒。 */
const RETRY_BY_MS = 150_000;
export const quoted = (t: string) => `"""\n${t.trim()}\n"""`;
/** 想和说两步的用户消息第一行：卷宗这条路上说明里的日期带不过来。 */
export const today = (at = Date.now()) => `Today: ${new Date(at).toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" })}.\n\n`;
/** jimmy 2026-12-27 批准的原文，不改：线上第二回合把自己信里“挂号寄”的建议当成真寄了，还告诉了用户。 */
export const LETTER = "Letter written for them. Whether and how it was sent is only what they say.\n";
const OLD_LETTER = "Letter written for them:\n";

export function cleanCaseFile(raw: unknown): CaseFile | undefined {
  const r = raw as Partial<CaseFile> | null;
  // 第一回合就没做成的，只记下了他的话，还没有点。
  if (!r || typeof r.point !== "string" || !Array.isArray(r.entries) || !(r.point || r.entries.length)) return undefined;
  const c = r.court;
  const court: Court | undefined = c?.book === "harassment" || c?.book === "urgent-stop" ? { book: c.book, ...(typeof c.other === "string" && c.other ? { other: c.other.slice(0, 100) } : {}) } : undefined;
  return trimmed({ ...(court ? { court } : {}), point: r.point.slice(0, 3000), entries: r.entries.filter((x): x is string => typeof x === "string").map((x) => (x.startsWith(OLD_LETTER) ? LETTER + x.slice(OLD_LETTER.length) : x)) });
}
/** 这一回合记进卷宗：他的话、查到的、写的信。 */
export const fileTurn = (file: CaseFile | undefined, { point, came, facts, letters = [], court }: { point: string; came: string; facts: string[]; letters?: string[]; court?: Court }): CaseFile =>
  trimmed({ ...(court ? { court } : {}), point, entries: [...(file?.entries ?? []), `${CAME}${quoted(came.slice(0, 8000))}`, ...found(facts), ...letters.map((x) => `${LETTER}${quoted(x)}`)] });
/** 太长时先丢最早的信和查到的事实，他自己说的话最后才丢，原帖永远留着。
 *  2026-12-27 北卡案：第四回合存完，最先被丢掉的正是原帖，再聊下去就真的忘了。 */
export function trimmed(f: CaseFile): CaseFile {
  const entries = f.entries.slice(0, 1).concat(f.entries.slice(1).slice(-59));
  const long = () => entries.length > 1 && entries.join("").length > MOST;
  // 最近这一回合的（最后三条）不丢。
  while (long()) {
    const at = entries.findIndex((e, i) => i > 0 && i < entries.length - 3 && !e.startsWith(CAME));
    if (at < 0) break;
    entries.splice(at, 1);
  }
  while (long()) entries.splice(1, 1);
  return { ...f, entries };
}
/** 这件事的卷宗。记录是整段来往的，从来往里算；以前的对话还没有卷宗的，有点、有信就从那里立一份。 */
export function fileOf(state: BrainState | undefined): CaseFile | undefined {
  if (!state) return undefined;
  if (state.chat) return fileFromChat(state);
  if (state.matter) return state.matter;
  const letter = lastLetter(state.messages);
  return state.point ? { point: state.point, entries: letter ? [`${LETTER}${quoted(letter)}`] : [] } : undefined;
}

type Tool = { function: { name: string } };
/** 只查不改的那几样：同一次要了好几样就一起查，别一样等一样。 */
export const LOOKUPS = /^(read_|search_|open_|recall_|state_)/;
export type Ms = Record<string, number>;
/** 记这一步花了多久（同名的累加）。 */
export async function timed<T>(ms: Ms, step: string, work: Promise<T>): Promise<T> {
  const from = Date.now();
  try { return await work; } finally { ms[step] = (ms[step] ?? 0) + Date.now() - from; }
}
type Work = { who?: string; point: string; facts: string[]; letter: string; /** 他要我们寄的：收信地址、他的名字和邮箱，照格子里写的，还没核。 */ send?: Record<string, unknown> };
export const WORTH = "What is worth the most here: how communities' own documents read (read_sample_documents), then the law of their state (read_law), then what has worked before (find_lever). The web comes last.\n\n";
// 听来的法条（“据说”“没核实”“网页摘要”“二手来源”）不当法条交：先退回去读，还在就由代码删掉那一句。老实写的未知（“Unknown: whether …”）留着。
const HEARD = /\breportedly\b|\bunverified\b|\bweb summar(?:y|ies)\b|\bsecondary sources?\b/i;
const OF_LAW = /§|\b(?:laws?|statutes?|acts?|code|section|chapter|requires?|required|must|shall|deadline|legal(?:ly)?)\b/i;
const hearsay = (s: string) => HEARD.test(s) && (OF_LAW.test(s) || citations(s).length > 0) && !/^\W*unknown\b/i.test(s);
export const unheard = (text: string) => !text.split("\n").some((l) => sentences(l).some(hearsay)) ? text
  : text.split("\n").flatMap((l) => { const all = sentences(l), kept = all.filter((s) => !hearsay(s)); return kept.length === all.length ? [l] : /^\s*(?:[-•]|\d+[.)])?\s*$/.test(kept.join("")) ? [] : [kept.join("").trimEnd()]; }).join("\n").replace(/\n{3,}/g, "\n\n").trim();

/** 想、翻、做，直到把三格交回来。没交成返回空，由外面退回原来的走法。 */
export async function doWork(file: CaseFile | undefined, came: string, { tools, use, known, about, call = gateway, pages = pageParts, now = Date.now, look = photosFor, step, patience = STOP_LOOKING_MS, past, levers, steps = [] }: { /** 招的药房（levers/connect.ts）。 */ levers?: Levers; /** 药房记的账：要了什么、翻回哪几招、信里用了哪个。 */ steps?: string[]; /** 查到这么久就只许交回来。 */ patience?: number; /** 页面上“正在做什么”那一行（brain-chat.tsx DOING）。 */ step?: (name: string) => void; /** 这件事以外我们手里已有的（邮件的往来、在办的事），不进卷宗。 */ about?: string; /** 这个人以前别的对话里说过的、替他开发的东西到哪了。不是这一件事，也不进卷宗。 */ past?: string; tools: Tool[]; use: (name: string, args: Record<string, unknown>) => Promise<unknown>; known: string[]; call?: typeof gateway; pages?: typeof pageParts; now?: () => number; /** 来的是照片通知时取照片。 */ look?: typeof photosFor }): Promise<{ work?: Work; usd: number }> {
  const began = now();
  // 提醒放在写完信以后那一步设（beyond-letter.ts），免得两处各设一次。
  const hands = tools.filter((t) => t.function.name !== "write_letter" && t.function.name !== "send_letter" && !(beyondOn() && t.function.name === "set_reminder"));
  // 招的工具摆在 read_law 旁边，别的顺序不动。
  const own = [...ownCameIn(file), ...(came.startsWith(ANSWERED) ? [] : [came]), past ?? ""].join("\n");
  const lever = levers?.find && leverHand(levers.find, [...ownCameIn(file), ...(came.startsWith(ANSWERED) ? [] : [came])].join("\n"), known, steps);
  if (lever) hands.splice(hands.findIndex((t) => t.function.name === "read_law") + 1 || hands.length, 0, FIND_LEVER);
  if (levers?.clues.length) about = [about, ...levers.clues].filter(Boolean).join("\n");
  // 有招可找时才说哪样知识最有价值（只团队测试）。
  const worth = lever ? WORTH : "";
  const finish = tools.some((t) => t.function.name === "send_letter") ? DONE_SEND : DONE;
  const images = await look(came);
  // 先想定关键点，再去查（2026-12-27 斧头案：手边有了州，边查边想，查到跟踪禁制令就跟着跑，“他凭什么管孩子”丢了）。
  const opening = `${today(began)}${worth}${file ? `The file on this matter.\n\n${file.point ? `The turning point: ${file.point}\n\n` : ""}${file.entries.join("\n\n")}\n\n` : ""}${past ? `From before, not part of this matter:\n${quoted(past)}\n\n` : ""}${about ? `What we already had about them:\n${quoted(about)}\n\n` : ""}What just came in:\n${quoted(came)}\n\n${images.length ? `${LOOK}\n\n` : ""}`, ask = (end: string): GatewayMessage => ({ role: "user", ...(images.length ? { images } : {}), content: `${opening}${end}` });
  const thought = await call({ why: "point", system: WHOLE_MATTER, note: "", messages: [ask(FIND_POINT)], tools: [], model: ENGINE_MODEL, effort: "high", timeout: 60_000, maxTokens: 8000 }).catch(() => null);
  const turning = String(thought?.message.content ?? "").trim();
  // 想定的点放进同一段话里，不当成它答过的一句：放成对话时，它对用户说“更正一下之前的回答”，用户从没见过（2026-12-27 缅因空调帖）。
  // 这时还什么都没查，里面的法条是凭记忆写的。没想成的，照旧和下一步一起问。
  const messages: GatewayMessage[] = [ask(turning ? `The turning point, before anything was looked up:\n${quoted(turning)}\n\n${NEXT_WORK}` : `${FIND_POINT}\n\n${NEXT_WORK}`)];
  // “交卷”那一格从头就摆着。2026-12-27 试过第一句先收起来（省得一边查一边先把信写完）：它改用一句话回答，代码接着说“Put it in the file.”，
  // 等于催它没查就交，特区公寓帖一条法都没查。别再收。
  const system = workSystem(hands.map((t) => t.function.name));
  let usd = thought?.usd ?? 0, sentBack = false, held = false, asked: string[] = [];
  // 这一步里查工具读到的原文（整份，不是截过给模型的）。
  const results: string[] = [];
  // 考的人核对两边：这一轮模型真正收到的工具名单（只开了试验开关才记，回给团队测试）。
  if (levers) steps.push(`lever:tools:${[...hands, finish].map((t) => t.function.name).join("+")}`);
  for (let i = 0; i < STEPS; i++) {
    // 查得太久就只留“交回来”这一样。
    const last = i >= STEPS - 2 || now() - began > patience;
    const r = await call({ why: "work", system, note: "", messages, tools: (last ? [finish] : [...hands, finish]) as never, model: ENGINE_MODEL, effort: "high", timeout: 90_000, maxTokens: 20_000 }).catch(() => null);
    if (!r) return { usd };
    usd += r.usd;
    messages.push(r.message);
    if (!r.message.tool_calls?.length) { steps.push(`work:words:${i}`); messages.push({ role: "user", content: "Put it in the file." }); continue; }
    let work: Work | undefined;
    const calls = r.message.tool_calls.map((c) => {
      let args: Record<string, unknown> = {}, cut = r.finish === "length" && (c.function.arguments || "{}") === "{}";
      // 断在半截的参数原样带回去，下一次请求会被接口拒收：换成空的。
      try { args = JSON.parse(c.function.arguments || "{}"); } catch { cut = true; c.function.arguments = "{}"; }
      return { c, args, cut };
    });
    const run = async ({ c, args }: (typeof calls)[number]): Promise<unknown> => {
      if (c.function.name === "open_page") {
        step?.("open_page");
        const url = String(args.url ?? "").replace(/\s+/g, " ").trim();
        // 个人信息不许塞进网址里带出去。
        const page = scrub(url) === url ? await pages(url, [...asked, came]).catch(() => undefined) : undefined;
        if (page) known.push(`${url}\n${page.whole}`);
        return page?.parts || { error: "could not open that page" };
      }
      if (lever && c.function.name === "find_lever") {
        step?.("read_law");
        const got = await lever.use(args).catch(() => ({ out: { error: "that did not work" }, usd: 0 }));
        usd += got.usd;
        return got.out;
      }
      asked = [...asked, ...[args.question, args.legal_wording, args.query].filter((x): x is string => typeof x === "string" && x.length > 0)].slice(-3);
      return use(c.function.name, args).catch(() => ({ error: "that did not work" }));
    };
    const early = calls.map((x) => (LOOKUPS.test(x.c.function.name) ? run(x) : undefined));
    // 同一句里又查又交：查到的它还没看过。还能查就先把结果给它、让它再交，只这一回。
    const unseen = !held && i + 1 < STEPS - 2 && now() - began <= patience && calls.some((x) => LOOKUPS.test(x.c.function.name) || x.c.function.name === "find_lever");
    for (const [n, one] of calls.entries()) {
      const { c, args, cut } = one;
      let out: unknown;
      if (c.function.name === "put_in_file" && cut) out = { error: "the hand-in was cut off before it ended. Send it again, shorter" };
      else if (c.function.name === "put_in_file" && unseen) { held = true; out = { error: "not filed yet: read what you just looked up, then put the file in again" }; }
      else if (c.function.name === "put_in_file") {
        const facts = (Array.isArray(args.facts) ? args.facts : []).map((x) => String(x).trim()).filter(Boolean), letter = String(args.letter ?? "").trim(), point = String(args.point ?? "").trim();
        // 格子没填好就退回去，只退一次；第二次多的条不要，太长的截短。
        const choice = /\[(?=[^\[\]\n]*(?:\s\/\s|\bconfirm before\b))[^\[\]\n]{8,}\]/i.exec(letter)?.[0];
        const badLaw = lever?.wrong(letter);
        const faults = [!point ? "point is empty" : "", !letter ? "letter is empty: put the letter in, or NONE: and the reason" : "", choice ? `letter: it leaves a choice in brackets: ${choice.slice(0, 160)}. Settle it from what they said, or leave that sentence out` : "", facts.some((x) => x.length > 400) ? "facts: at most 8, each under 400 characters" : "", badLaw ? `letter: it relies on ${badLaw}, which we have not read for their state. Read it with read_law, or leave that sentence out` : ""].filter(Boolean);
        // 引了条号、这一步手里没有它原文的，也退回去叫它读（还能查的时候；总共仍只退一次）。
        const canRead = !sentBack && i + 1 < STEPS - 2 && now() - began <= patience && hands.some((t) => t.function.name === "read_law");
        // 手里的原文只认打开过的网页、写过的信、别人发来的话，AI 自己记的“Found:”不算。
        const read = canRead ? [...originalEntries(known), own, about ?? "", ...results].join("\n") : "";
        const unread = canRead ? [...new Map([letter, ...facts, point].flatMap((x) => x.split("\n")).flatMap((l) => sentences(l)).flatMap((x) => unreadRefs(x, read)).map((r) => [r.num, r])).values()].slice(0, 4) : [];
        const heard = !sentBack && i + 1 < STEPS ? [letter, ...facts].flatMap((x) => x.split("\n")).flatMap((l) => sentences(l)).find(hearsay) : undefined;
        if (heard) faults.push(`it states a law at second hand (${heard.trim().slice(0, 160)}): open the page and read it, or leave it out`);
        const wrong = unread.length || heard ? [...faults, ...(unread.length ? [`it cites ${unread.map((r) => r.said).join(", ")}, which you have not read. Read it with read_law, naming the sections, then put the file in again; leave out what the text does not support`] : [])].join(". Also: ") : faults[0] ?? "";
        if (wrong && !(sentBack && point)) { sentBack = true; if (unread.length) steps.push(`work:unread-law:${unread.map((r) => r.num).join("+")}`); out = { error: wrong }; }
        else { work = { who: (String(args.who ?? "").trim() || "").slice(0, 300), point: unheard(point) || point, facts: facts.map(unheard).filter(Boolean).slice(0, 8).map((x) => x.slice(0, 400)), letter: unheard(letter) || "NONE: it rested on law we have not read", ...(Array.isArray(args.send_to) && args.send_to.length ? { send: { to: args.send_to, their_name: args.their_name, their_email: args.their_email } } : {}) }; out = "ok"; }
      } else {
        out = await (early[n] ?? run(one));
        results.push(typeof out === "string" ? out : (JSON.stringify(out) ?? "").replace(/\\[nrt]/g, " "));
      }
      messages.push({ role: "tool", tool_call_id: c.id, content: fit(out, stateCode(String(args.state ?? ""))) });
    }
    if (work) { lever?.record(work.letter); return { work, usd }; }
    // 查完了，接下来是想和写信，最久的一段。
    step?.("writing");
  }
  return { usd };
}

/** 他以前说过的话，说话那一步也看得到，原帖在内。太长时先丢中间最早的，原帖留着。
 *  2026-12-27 北卡案第三回合：他上一回合说过“41 天”，回话却说“您没跟我说过”。 */
export function saidBefore(file: CaseFile | undefined): string {
  const [post = "", ...later] = (file?.entries ?? []).filter((e) => e.startsWith(CAME));
  while (later.length > 1 && later.join("").length > 8000) later.shift();
  return [post.slice(0, 8000), later.join("\n\n").slice(-8000)].filter(Boolean).join("\n\n");
}
/** 校信：和说话同时做，不多等。判断模型一句一句看，会漏（2026-12-27 特区公寓帖：信里写“以前的律师只被问了个笼统的问题”，他没说过；
 *  回话叫他签字前自己改）。这支笔不给说话那一步：给过一次，它开口就成了校对员，“信可以直接寄，我没有改动”。 */
const FIX = { type: "function" as const, function: { name: "correct_letter", description: "Give each sentence to correct exactly as written and what it should say instead, or an empty string to take it out.", parameters: { type: "object", properties: { changes: { type: "array", maxItems: 6, items: { type: "object", properties: { sentence: { type: "string" }, instead: { type: "string" } }, required: ["sentence", "instead"] } } }, required: ["changes"] } } };
export const PROOF = "Does this letter say anything that they did not say and that was not found? Correct only that. If there is nothing, answer NOTHING.";
/** words：他说的话，标着哪天说的（web-path.ts saidWhen）；earlier：以前写过的信（chat-state.ts earlierLetters）。 */
export async function proofread(letter: string, facts: string[], words: string, call: typeof gateway, earlier = ""): Promise<{ letter: string; usd: number }> {
  const found = facts.map((x) => `- ${x}`).join("\n");
  const r = await call({ why: "proofread", system: WHOLE_MATTER, note: "", messages: [{ role: "user", content: `${today()}What they wrote:\n\n${quoted(words)}\n\n${found ? `What was found:\n\n${found}\n\n` : ""}${earlier && `${earlier}\n\n`}The letter written for them:\n\n${quoted(letter)}\n\n${PROOF}` }], tools: [FIX] as never, model: ENGINE_MODEL, effort: "medium", timeout: 60_000, maxTokens: 5000 }).catch(() => null);
  let out = letter;
  for (const f of r?.message.tool_calls ?? []) { try { out = corrected(out, JSON.parse(f.function.arguments || "{}").changes, `${words}\n${facts.join("\n")}`); } catch {} }
  return { letter: out, usd: r?.usd ?? 0 };
}
const ITEM = /^[ \t]*(?:[-•*]|\d{1,2}[.)]|\([a-h]\))[ \t]+/;
/** 这一句占着整条，而且往上是一行冒号结尾的领头（“I request that the Board:”）：删了它，清单就缺一条，全删了就剩一个没下文的领头。 */
function ledItem(letter: string, sentence: string): boolean {
  const lines = letter.split("\n"), at = lines.findIndex((l) => l.replace(ITEM, "").trim() === sentence);
  if (at < 0) return false;
  let up = at - 1;
  while (up >= 0 && (!lines[up].trim() || ITEM.test(lines[up]))) up--;
  return up >= 0 && /[:：]\s*$/.test(lines[up]);
}
/** 照它说的改。领头底下的整条不删（2026-12-28 斧头案：校信的把“请书面答复”“请书面确认”两条请求当成编的删掉，只剩第 1 条）。只换信里真有的那句；换上的话里有谁都没说过的数字、条号的不换。source：他的话和查到的事实。 */
export function corrected(letter: string, changes: unknown, source: string): string {
  const numbers = (t: string) => t.match(/\d[\d.,:\-]*\d|\d/g) ?? [], known = new Set(numbers(`${letter}\n${source}`));
  let out = letter;
  for (const x of (Array.isArray(changes) ? changes : []).slice(0, 6) as { sentence?: unknown; instead?: unknown }[]) {
    const old = String(x?.sentence ?? "").trim(), next = String(x?.instead ?? "").trim();
    if (old.length < 12 || !out.includes(old) || numbers(next).some((n) => !known.has(n)) || (!next && ledItem(out, old))) continue;
    out = out.replace(old, () => next);
  }
  if (out === letter) return letter;
  const lines = out.split("\n").filter((l) => !/^[ \t]*(?:[-•]|\d{1,2}[.)]|\([a-h]\))[ \t]*$/.test(l)).map((l) => l.replace(/(?<=\S) {2,}/g, " ").trimEnd());
  return renumber(lines.join("\n").replace(/\n{3,}/g, "\n\n"));
}
/** 转过身告诉他。他的原话整段摆着：2026-12-27 之前故意遮住（怕它跟着最吓人的那件事走），结果 12 个帖子有 7 个没答他真正想知道的。 */
export async function tell(work: Work, letter: string, came: string, first: boolean, earlier: string, lang: string, call: typeof gateway, forms: CourtForm[] = [], onText?: (piece: string) => void, sms = false) {
  const names = filledNames(forms);
  const done = [...(names ? [`- Court forms ${names} are handed to them with what they told us, blanks marked. Never call them finished. Say how to file them first; do not push them to send another demand letter.`] : []), ...work.facts.map((x) => `- ${x}`), ...(letter ? [`\n${letter}`] : [])].join("\n");
  // 后面几句是 2026-12-27 加的：线上两回，回话把帮忙的业主当成董事、对着本人说“Olivia 和 Ned”；查到的要紧话（通知要提前几天、只有业主能罢免他）留在笔记里没告诉他。
  // 短信：只说得下一两句；整封信另走邮件（sms-case.ts）。
  const short = `This reaches them as a text message: one or two plain sentences, under 300 characters, ${isChinese(lang) ? "in Chinese" : "in their language"}, no lists. Say the one thing that matters for them now and what to do next.${letter ? " A letter is written for them: say what it is for, not its words." : ""} Talk to them as "you".`;
  // 先答他问的，短到手机上一眼看完。
  // 有人身危险的先说一句，只一句：这一步看到的点、事实、信都是要记录的事，斧头被排到了寄信后面（2026-12-27）；说多了又会盖过整件事。
  const why = sms ? short : `If someone is in danger, say what to do about that first, in one sentence. If they asked something, start with the answer itself: yes, no, probably, or what it depends on, in the first sentence. If they did not, start with what matters most for them now. Then: ${letter ? sayWhy(lang) : sayWhy(lang).replace("what this letter is for", "what this work is for")}${first ? "" : " Begin with what the thing that just came in means for them."} Pass on any finding that changes what they should do next. ${letter ? "The letter is proofread separately. " : ""}Short enough to read on a phone in one go. Talk to them as "you".`;
  const messages: GatewayMessage[] = [{ role: "user", content: `${today()}${work.who ? `Who you are talking to: ${work.who}\n\n` : ""}Someone's matter turns on this:\n\n${work.point}\n\n${earlier ? `${earlier}\n\n` : ""}${first ? "What they wrote" : "What just came in"}:\n\n${quoted(came.slice(0, 8000))}\n\nThis was done for them:\n\n${quoted(done)}\n\n${why}` }];
  const r = await call({ why: "tell", system: WHOLE_MATTER, note: "", messages, tools: [], model: ENGINE_MODEL, effort: "high", timeout: 60_000, maxTokens: 8000, onText }).catch(() => null);
  return { said: plain(String(r?.message.content ?? "")).trim(), usd: r?.usd ?? 0 };
}

/** 它替他起好了一份要发给大家的东西，等他点头：这句由代码写，每次都说。
 *  2026-12-27 线上第一次用这只手：信已经在他邮箱里等一句 YES，回话却一个字没提。 */
export function waitingLine(got: Record<string, unknown>[], zh: boolean, letter: boolean): string {
  const w = got.find((x) => typeof x.sent_to === "string");
  if (!w) return "";
  const n = Number(w.people ?? w.homes) || 0;
  if (zh) return `我们已经把要发给大家的那一份发到 ${w.sent_to}。您回那封邮件一个词 YES，它就发给 ${n} ${w.people ? "个人" : "户"}；您点头之前，不会联系任何人。${w.signing && letter ? "下面这封信先别寄，等签名收齐了再寄，结果会回到这里。" : w.notice ? "没有人需要回复；到期我们告诉您有几户打开过。" : "结果会回到这里。"}`;
  return `We emailed what they will get to ${w.sent_to}, for you to check. Reply to that email with the single word YES and it goes to ${n} ${w.people ? (n === 1 ? "person" : "people") : n === 1 ? "home" : "homes"}. Nobody is contacted before that. ${w.signing && letter ? "Hold the letter below until the signatures are in; they come back here." : w.notice ? "Nobody is asked to answer; we tell you how many opened it." : "The answers come back here."}`;
}

/** 表名只取逗号前那截（“CH-100, your request to the court”→CH-100）；空白的豁免表不算“填好了”。 */
const filledNames = (forms: CourtForm[]) => [...new Set(forms.filter((f) => Object.keys(f.values).length).map((f) => f.title.split(",")[0]))].join(", ");
/** 表旁边那句由代码写，放在回话最前：2026-12-27 线上，表框在下面，回话只讲那封信，没提表。
 *  2026-12-28 起表可以有空：空着几处、哪几处在这里说，从来不说“填好了”（hands/fact-names.ts）。 */
export function formsLine(forms: CourtForm[], zh: boolean, mail: boolean, ticked: string[] = []): string {
  const names = filledNames(forms);
  return names ? filledLine(names, [...new Set(forms.flatMap((f) => f.left ?? []))], ticked, zh, mail) : "";
}

/** 按猜的州查了法：由代码照实说一次。 */
export function guessLine({ state, by }: Guess, zh: boolean, before?: BrainState, short = false): string {
  const from = { connection: ["您上网的位置", "where you are connecting from"], signature: ["您邮件签名里的地址", "the address in your email signature"], "area code": ["您号码的区号", "your phone's area code"] }[by];
  const line = short ? (zh ? `我按${from[0]}照${stateZh(state)}的法律查的，不对请告诉我。` : `I went by ${state} law from ${from[1]}. Tell me if the home is elsewhere.`)
    : zh ? `您没说在哪个州，我是按${from[0]}，照${stateZh(state)}的法律查的。房子要是在别的州，请先告诉我，再寄信或照着做。` : `You did not say which state, so I looked up ${state} law, going by ${from[1]}. If the home is in another state, tell me before you send or act on anything here.`;
  return toldBefore(before, line) ? "" : line;
}

type Use = (name: string, args: Record<string, unknown>) => Promise<unknown>;
/** 几只手交回来的东西：代码要照着说的话、要放进信框和信前面的原文，都从 got 里拿。卷宗和聊天两条路共用。 */
export function hearHands(court: Court | undefined, guess?: Guess, /** 他自己的话：AI 没说这个州是不是猜的时，看话里有没有。 */ said = "") {
  const none = (): Record<string, unknown>[] => [];
  const got = { waiting: none(), photos: none(), meetings: none(), calls: none(), claims: none(), court, forms: [] as CourtForm[], /** 照表出的信，原样进信框。 */ ready: "", /** 每张表空着哪几处、替他勾了什么。 */ made: new Map<string, { left: string[]; ticked: string[] }>(), /** 这一回读到的法条，填表时核条号用。 */ read: "", /** 材料包由代码原样放到回话里，不靠模型照抄（hands/court-packet.ts）。 */ papers: new Map<string, string>(), /** 这一回它给每张表的事实。 */ given: new Map<string, Facts>(), byGuess: false };
  const through = (use: Use): Use => async (name, args) => {
    if (guess && /^(?:read_law|state_office)$/.test(name) && stateCode(String(args.state ?? "")) === stateCode(guess.state) && (typeof args.state_is_a_guess === "boolean" ? args.state_is_a_guess : !mentions(said, guess.state))) got.byGuess = true;
    if (name === "fill_form") got.court = courtBook(args.form, args.facts, got.court);
    const out = await use(name, name === "fill_form" ? { ...args, read: got.read } : args);
    if (name === "read_law") got.read += `\n${JSON.stringify(out) ?? ""}`;
    if (!out || typeof out !== "object") return out;
    const back = out as Record<string, unknown>;
    if (name === "ask_people") got.waiting.push(back);
    if (name === "phone_call") got.calls.push(back);
    if (name === "photo_record") got.photos.push(back);
    if (name === "call_board_meeting") got.meetings.push(back);
    if (name === "open_claim") got.claims.push(back);
    // 紧急维修给董事会的那封：和拖车那封一样由代码放进信框（2026-12-28：说“信在下面”，下面没有）。
    if (name === "repair_board_letter" && back.letter) { got.ready = `Subject: ${back.subject}\n\n${back.letter}`; return { ...back, note: `Code puts this in the letter box word for word. ${back.note}` }; }
    if (name === "fill_form") {
      const form = String(args.form), { forms } = formsOf(back), strings = (x: unknown) => (Array.isArray(x) ? x.map(String) : []);
      if (typeof back.error === "string") return back;
      if (guess && back.guessed) got.byGuess = true;
      got.given.set(form, args.instead ? instead(got.given.get(form), args) : together(got.given.get(form), factsIn(args)));
      const left = strings(back.left);
      got.made.set(form, { left, ticked: strings(back.ticked) });
      if (forms.length) got.forms = [...got.forms.filter((x) => !forms.some((y) => y.file === x.file && y.name === x.name)), ...forms];
      const document = typeof back.document === "string" ? back.document : "";
      // 给董事会和拖车公司的那封是正文信，直接进信那一格。
      const letter = document && (form === "tow_letter" || form === "adr_request");
      if (letter) got.ready = document;
      else if (document || back.court) got.papers.set(form, shownText(back));
      // 给 AI 的结果要短：写了什么、空着什么、他自己看得到。不是叫它去追问。
      return {
        written: forms.length ? forms.map((x) => x.title) : form,
        ...(left.length ? { left_blank: left.map((k) => outsideKey(bareKey(k))) } : {}),
        ...(strings(back.asks).length ? { court_is_asked_to: back.asks } : {}),
        ...(back.not_used ? { not_used: back.not_used } : {}),
        ...(letter ? { letter: document } : {}), ...(form === "court_window" ? { court: back.court } : {}), ...(back.filing ? { filing: back.filing } : {}),
        ...(back.other_signatures ? { other_signatures: back.other_signatures, about_other_signatures: back.about_other_signatures } : {}),
        ...(back.also ? { also: back.also } : {}),
        note: `${letter ? "It is in their letter box word for word." : "They see it with your reply."} The blanks are marked, and listed to them beside it: do not list them, do not ask for them, and do not call it finished. If they already told you one of them, call again with just that: everything you gave before is kept, and a new incident is added to the earlier ones. Now go on with the rest of their matter, including any letter it needs.`,
      };
    }
    return out;
  };
  /** 回话前后由代码说的几句：第一句（表填好了）放在话前面，其余接在话后面。 */
  const lines = ({ zh, letter, before, channel }: { zh: boolean; letter: boolean; before?: BrainState; channel?: string }) => [[formsLine(got.forms, zh, channel === "email", got.made.get("protection_order")?.ticked), ...[...got.made].filter(([form]) => got.papers.has(form) || (got.ready && (form === "tow_letter" || form === "adr_request"))).map(([form, x]) => paperLine(form, x.left, x.ticked, zh, !got.papers.has(form)))].filter(Boolean).join("\n\n"), waitingLine(got.waiting, zh, letter), photoLine(got.photos, zh), meetingLine(got.meetings, zh), phoneLine(got.calls, zh), claimLine(got.claims, zh), got.byGuess && guess ? guessLine(guess, zh, before, channel === "sms") : ""];
  /** 写上表、写进材料的那些话里，由它写的那几句（表自己印的字不算）：本人要签字担保的，和信一样要核（doubts.ts）。 */
  const sworn = (): string[] => {
    const flat = (t: string) => ` ${t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `, seen = flat([...got.forms.flatMap((f) => Object.values(f.values)), ...got.papers.values()].filter((v) => typeof v === "string").join("\n"));
    const lines = [...got.given.values()].flatMap((facts) => Object.values(facts).flat()).flatMap((v) => (typeof v === "string" ? v.split("\n") : [])).flatMap((l) => sentences(l)).map((s) => s.trim());
    // 日子、数字被换成空的也认：连着五个词在表上就算写上了。
    return [...new Set(lines)].filter((s) => { const w = flat(s).trim().split(" "); return w.length >= 4 && w.some((_, i) => i + Math.min(5, w.length) <= w.length && seen.includes(` ${w.slice(i, i + 5).join(" ")} `)); });
  };
  /** 回话旁边他已经看得到的，说给 AI 听，免得它再讲一遍。 */
  const beside = () => [...(got.forms.length ? [`the court forms ${filledNames(got.forms)} and a list of their blanks`] : []), ...[...got.papers.keys()].map((form) => `the ${form.replace(/_/g, " ")} papers word for word, how to file them, and a list of their blanks`)];
  /** 已经用上、问过的几样，不再递（beyond-letter.ts）。 */
  const had = (before?: BrainState) => {
    const askedFor = (id: keyof typeof NEEDS) => (before?.messages ?? []).some((m) => m.role === "assistant" && Object.values(NEEDS[id]).some((x) => String(m.content ?? "").replace(/您/g, "你").includes(x.replace(/您/g, "你"))));
    const used = (list: Record<string, unknown>[], id: keyof typeof NEEDS) => (list.some((x) => x.sent_to) || askedFor(id) ? [id] : []);
    return [...(before?.cart ?? []), ...used(got.waiting, "ask_people"), ...used(got.photos, "photo_record"), ...used(got.meetings, "call_board_meeting"), ...used(got.claims, "open_claim"), ...(got.forms.length ? ["harassment-order", "court-records"] : []), ...[...got.papers.keys()].map((k) => k.replace("_", "-"))];
  };
  /** 材料放在 talk 之后：它会把“I emailed the board”这类话当成谎报改掉，材料原文一个字都不能动。 */
  const withPapers = (reply: BrainReply): string => {
    if (!got.papers.size) return reply.text;
    const add = [...got.papers.values()].join("\n\n"), last = reply.state.messages.at(-1);
    if (last?.role === "assistant") reply.state.messages[reply.state.messages.length - 1] = { ...last, content: beforeLetter(String(last.content ?? ""), add) };
    return beforeLetter(reply.text, add);
  };
  return { got, through, lines, had, withPapers, sworn, beside };
}
/** 他在哪个州，说给 AI 听的那一句：他说过的，或者猜的和凭什么猜的。 */
const BY = { connection: "They are connecting from", signature: "Their email signature says", "area code": "Their phone number is from" };
export function stateLine(said: string, guess?: Guess): { line: string; /** 只是猜的。 */ guessed: boolean } {
  const named = stateNamed(said);
  if (named.length === 1 && guess?.by !== "signature") return { line: `The state they named: ${named[0].replace(/\b[a-z]/g, (x) => x.toUpperCase()).replace(" Of ", " of ")}.`, guessed: false };
  return guess ? { line: `They did not say which state. ${BY[guess.by]} ${guess.state}`, guessed: true } : { line: "", guessed: false };
}

/** 聊天那条路：州由 AI 自己从他话里读，代码只给猜的那个和凭什么猜的。 */
export const guessedFrom = (guess?: Guess) => (guess ? `${BY[guess.by]} ${guess.state}, which is only a guess at where the home is.` : "");
/** 有猜的州时，查法条的两样多一格：这个州是他说的还是猜的，只有它读过全部的话才答得准。 */
export function withGuessBox<T extends { function: { name: string; parameters: unknown } }>(t: T, guess?: Guess): T {
  if (!guess || !/^(?:read_law|state_office)$/.test(t.function.name)) return t;
  const p = t.function.parameters as { properties: object };
  return { ...t, function: { ...t.function, parameters: { ...p, properties: { ...p.properties, state_is_a_guess: { type: "boolean", description: "true if nothing this person wrote says which state the home is in, so this state is a guess" } } } } };
}

type Options = NonNullable<Parameters<typeof talk>[2]>;
export type Step = "work" | "tell";
export type CaseTurn = { reply?: BrainReply; usd: number; /** 失败过、重跑了的步骤。 */ retried?: Step[]; /** 重跑也没成的那一步；这一轮由外面直接回答。 */ failed?: Step; /** 没成时他说的话照样记进卷宗（keepInFile）。 */ kept?: CaseFile; /** 聊天那条路没成时，记进来往的样子。 */ keptChat?: Chat; /** 没成时仍要告诉他的那句（发给大家的那一份正等他点头）。 */ line?: string; /** 开口前核信的结果，出口接着用（settle-letter.ts）。 */ settled?: Settled; /** AI 自己说的话，和原样给他的材料：代码添的话跟着它的语言（same-tongue.ts）。 */ spoken?: string; asIs?: string; /** 聊天那条路：信里请他核对的句子，出口不再另看（doubts.ts）。 */ seen?: { check: string[]; unchecked: boolean } };
const found = (facts: string[] = []) => (facts.length ? [`Found:\n${facts.map((x) => `- ${x}`).join("\n")}`] : []);

/** 直接回答的那一轮：他的话（和查到的）照样进卷宗，回话里的信也记上，下一轮接得上。 */
export function keepInFile(reply: BrainReply, kept: CaseFile): BrainReply {
  const own = ownLetter(reply.text);
  const entries = [...kept.entries, ...(own ? [`${LETTER}${quoted(`Subject: ${own.subject}\n\n${own.body}`)}`] : [])];
  return { ...reply, steps: [...reply.steps, "case-file:kept"], state: { ...reply.state, matter: trimmed({ ...kept, entries }) } };
}

/** 这一回合开始时的对话，加上他刚说的这一句。 */
export const asOf = (before: BrainState | undefined, said: string): BrainState => ({ ...(before ?? { drafts: [] }), messages: [...(before?.messages ?? []), { role: "user", content: said }] });

/** 一个回合。工具、改信、核条号都借 talk 的，不重写；说明书和聊天记录不带。
 *  哪一步没成就把那一步再跑一次；再不成返回空回话，带上要记进卷宗的东西。 */
export async function caseTurn(run: typeof talk, before: BrainState | undefined, said: string, came: string, options: Options & { levers?: Levers; settle?: Settle; /** 他没说在哪个州，猜的州和凭什么猜的（levers/clues.ts）。 */ guess?: Guess }, call: typeof gateway = gateway, about = options.background): Promise<CaseTurn> {
  const file = fileOf(before), known: string[] = file ? [file.point, ...file.entries] : [];
  let work: Work | undefined, settled: Settled | undefined, usd = 0, told = "", asks: string[] = [], letter = "", send: SendAsk | undefined;
  const ms: Ms = {}, hand = hearHands(file?.court, options.guess);
  // 他写的州，代码认得出就告诉它：开头的“[ME]”它当成了别的意思，回话说“还不知道您在哪个州”（2026-12-27 缅因空调帖）。
  const where = stateLine([...ownCameIn(file), came.startsWith(ANSWERED) ? "" : came].join("\n"), options.guess);
  about = [about, where.guessed ? `${where.line}, so take the home to be in ${options.guess?.state}.` : where.line].filter(Boolean).join("\n") || about;
  let waited = "", facts: string[] = [], point = "";
  const began = Date.now(), retried: Step[] = [], leverSteps: string[] = [];
  const engine = async (a: { tools: Tool[]; use: (name: string, args: Record<string, unknown>) => Promise<unknown>; onText?: (piece: string) => void }) => {
    const handle = hand.through(a.use);
    // 重跑时，第一遍已经办成的手不再办一次（免得同一封确认信发两封）；查资料照查。
    const handed = new Map<string, unknown>();
    let again = false;
    const use: typeof a.use = async (name, args) => {
      const key = LOOKUPS.test(name) ? "" : `${name} ${args.form ?? ""}`;
      if (again && handed.has(key)) return handed.get(key);
      const out = await handle(name, args);
      if (key && !(out as { error?: unknown } | undefined)?.error) handed.set(key, out);
      return out;
    };
    const work1 = () => timed(ms, "work", doWork(file, came, { tools: a.tools, use: (name, args) => timed(ms, `tool:${name}`, use(name, args)), known, about: about || undefined, past: options.status || undefined, call, step: options.onStep, levers: options.levers, steps: leverSteps, patience: STOP_LOOKING_MS - (Date.now() - began) })).catch((): { work?: Work; usd: number } => ({ usd: 0 }));
    let got = await work1();
    usd += got.usd;
    if (!got.work && Date.now() - began < RETRY_BY_MS) {
      retried.push("work");
      again = true;
      got = await work1();
      usd += got.usd;
    }
    if (got.work) {
      facts = got.work.facts;
      point = got.work.point;
      letter = hand.got.ready || (/^\W*NONE\b/i.test(got.work.letter) ? "" : onlyTheLetter(got.work.letter) || plain(got.work.letter).trim());
      // 先改定信，再开口（settle-letter.ts）。
      let cut = "";
      if (letter && !hand.got.ready && options.settle) { const done = await timed(ms, "settle", options.settle(letter, (a as { original?: () => string }).original)); letter = done.letter; cut = done.note; usd += done.usd; if ("removed" in done) settled = done; }
      if (got.work.send && letter) send = ((await a.use("send_letter", got.work.send).catch(() => null)) as { ready?: SendAsk } | null)?.ready;
      const lang = `${before?.messages.find((m) => m.role === "user")?.content ?? ""}\n${came}`;
      const zh = isChinese(lang);
      const { forms, papers, ready } = hand.got;
      const parts = (said: string) => { const [first, ...rest] = hand.lines({ zh, letter: Boolean(letter), before, channel: options.channel }); return [first, said, ...rest]; };
      // 说话和挑功能同时做。话边生成边给他看（过同一道条号核对），信、挑功能、把关在后面接着做。
      const early = (line: string) => { if (line) a.onText?.(`${line}\n\n`); };
      early(parts("")[0]);
      waited = waitingLine(hand.got.waiting, zh, false);
      const papered = papers.size ? { ...got.work, facts: [...got.work.facts, "The papers they file are written out for them below your words."] } : got.work;
      const say = (onText?: (piece: string) => void) => tell(papered, letter, came, !file, saidBefore(file), lang, call, forms, onText, options.channel === "sms");
      const sayTwice = async () => {
        const t = await say(a.onText);
        if (t.said || Date.now() - began >= RETRY_BY_MS) return t;
        retried.push("tell");
        const u = await say();
        return { said: u.said, usd: t.usd + u.usd };
      };
      // 他不在场的那几种（对方回信、到期通知）不挑。
      const [t, more, proof] = await Promise.all([
        timed(ms, "tell", sayTwice()).then((t) => {
          // 换行让扣着的最后一句也出来，再接代码写的那几句。
          if (t.said) { a.onText?.("\n\n"); parts("").slice(2).forEach(early); }
          return t;
        }),
        beyondOn() && !options.notice && !options.inbound && options.channel !== "sms" ? timed(ms, "beyond", beyondLetter({ ...got.work, letter, zh, wrote: said, earlier: (before?.messages ?? []).filter((m) => m.role === "user").map((m) => String(m.content ?? "")), byMail: options.channel === "email", had: hand.had(before), canRemind: (!letter || Boolean(send)) && a.tools.some((x) => x.function.name === "set_reminder"), today: new Date().toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" }), use: a.use, call }).catch(() => ({ lines: [], asks: [], usd: 0 }))) : { lines: [] as string[], asks: [] as string[], usd: 0 },
        // 照表原样放的信一个字不动。
        letter && !ready ? timed(ms, "proof", proofread(letter, got.work.facts, saidWhen(asOf(before, said), [came]).slice(-16_000), call, earlierLetters(asOf(before, said)))).catch(() => ({ letter, usd: 0 })) : { letter, usd: 0 },
      ]);
      usd += t.usd + more.usd + proof.usd;
      // 校过、改了：用改过的那封，出口照常再核一遍（exitCheck 认得出信变了）。
      if (proof.letter !== letter) { leverSteps.push("letter-fixed"); letter = proof.letter; }
      asks = more.asks ?? [];
      told = t.said && [...parts(t.said), ...more.lines, cut].filter(Boolean).join("\n\n");
      if (told) work = got.work;
    }
    // 没成也交一个字，免得 talk 再走一遍它的老循环。
    return { text: work ? [told, letter ? sealLetter(letter) : ""].filter(Boolean).join("\n\n") : "-", usd: 0, timing: { tools: [] } };
  };
  const reply = await run(before, said, { ...options, attached: "", natural: true, ...(options.levers && !options.levers.find ? { shelf: true } : {}), known, engine: engine as never }).catch(() => null);
  const more = retried.length ? { retried } : {};
  if (!reply || !work) {
    const kept = fileTurn(file, { point: point || (file?.point ?? ""), came, facts, court: hand.got.court });
    return { usd, ...more, failed: point ? "tell" : "work", kept, ...(waited ? { line: waited } : {}) };
  }
  const w = work as Work;
  const text = hand.withPapers(reply), { forms, papers } = hand.got;
  const matter = fileTurn(file, { point: w.point, came, facts: w.facts, letters: letter ? [letter] : [], court: hand.got.court });
  return { usd, ...more, ...(settled ? { settled } : {}), reply: { ...reply, text, ...(send && letter ? { send } : {}), ...(forms.length ? { forms } : {}), ...(asks.length ? { asks } : {}), usd: reply.usd + usd, steps: [...reply.steps, "case-file", ...leverSteps, ...(papers.size ? ["papers"] : [])], timing: { ...reply.timing, tools: reply.timing?.tools ?? [], ms }, /* 一件事一份记录：老路走过的只留卷宗，下一回聊天那条路从卷宗和说过的话接上。 */ state: { ...reply.state, point: w.point.slice(0, 1500), matter, chat: undefined } } };
}

/** 卷宗里最近那封信（短信里要它寄到邮箱时用）。 */
export function filedLetter(file: CaseFile | undefined): string | undefined {
  const last = [...(file?.entries ?? [])].reverse().find((e) => e.startsWith(LETTER));
  return last?.slice(LETTER.length).replace(/^"""\n|\n"""$/g, "") || undefined;
}
/** 卷宗里他发来过的话，当作聊天里他说过的：核条号、核日期钱数时认。 */
export const cameIn = (file: CaseFile | undefined) => (file?.entries ?? []).filter((e) => e.startsWith(CAME)).map((e) => ({ role: "user" as const, content: e.slice(CAME.length).replace(/^"""\n|\n"""$/g, "") }));

/** 信过了把关、改定了：卷宗里存改定的那一封。 */
export function fileFinalLetter(reply: BrainReply): BrainReply {
  const m = reply.state.matter, own = ownLetter(reply.text);
  if (!m?.entries.at(-1)?.startsWith(LETTER) || !own) return reply;
  return { ...reply, state: { ...reply.state, matter: { ...m, entries: [...m.entries.slice(0, -1), `${LETTER}${quoted(`Subject: ${own.subject}\n\n${own.body}`)}`] } } };
}
