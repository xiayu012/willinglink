import type { BrainReply, BrainState, talk } from "./brain";
import type { CourtForm } from "@/lib/fretgone/features/types";
import { beyondLetter, beyondOn, NEEDS } from "./beyond-letter";
import { beforeLetter, formsOf, photoLine, type SendAsk } from "./hands/connect";
import { shownText } from "./hands/court-packet";
import { courtBook, type Court } from "./hands/photo-record";
import { meetingLine } from "./hands/call-board-meeting";
import { phoneLine } from "./hands/phone-call";
import { claimLine } from "./hands/open-claim";
import { sentences } from "./cited";
import { lastLetter } from "./due-step";
import { stateNamed } from "./states";
import { ANSWERED, CAME, ownCameIn, WHOLE_MATTER } from "./own-words";
import { unsaidEvidence } from "./letter-promises";
import { FIND_LEVER, leverHand, type Levers } from "./levers/connect";
import { LOOK, photosFor } from "@/lib/fretgone/violation/photo-look";
import { ENGINE_MODEL, plain } from "./engine";
import { gateway, type GatewayMessage } from "./gateway";
import { LETTER_STARTS, letterSpan, ownLetter, sealLetter } from "./own-letter";
import { pageParts } from "./page-parts";
import type { Settle } from "./settle-letter";
import { scrub } from "@/workers/gmail/brain.mjs";

// 网页只有一条路：围着卷宗转，不围着聊天转（jimmy 2026-12-26 同意：“让网站每一回合都走这条路”）。
// 不管来的是第一次说事、对方的回信、随口追问还是新出的事，都一样：卷宗加上刚来的话 → 想、自己去翻、做 → 放回卷宗 → 转过身告诉他。
// 聊天记录不给它看：一聊起来它就跟着最吓人的那件事走，连自己找对的点都推翻（同一天线上试过）。
// 斧头案本机走了四回合到了结，没有跑偏。FRETGONE_CASE_FILE=0 可关，每一轮都用短说明直接回答。
/** 答之前它先对自己说一句：整件事的扭转点在哪（jimmy 2026-12-26：“不是去问用户，而是一个提醒 AI 的动作”）。只有方向，不教规矩。 */
export const FIND_POINT = "What is the turning point of this whole matter: the one point that, if it flipped, the way one fact proven the other way can flip a court case, would change everything?";
// 2026-12-27：原来叫它讲“这事取决于什么、为什么”，三个没见过的帖子回话都从内部的关键点讲起。
export const SAY_WHY = "In a few sentences, tell them what they can do or check themselves now and, in one sentence, what this letter is for.";
/** 他用中文写的点明用中文；别的语言跟着点走（点是用他的语言写的）。 */
export const sayWhy = (post: string) => (/[\u4e00-\u9fff]/.test(post) ? SAY_WHY.replace("In a few sentences,", "In a few sentences, in Chinese,") : SAY_WHY);
/** 只留信本身：主题行（或称呼）之前的话、分隔线之后的交代、落款之后的交代都不要。
 *  2026-12-26 线上：“Notes before sending:” 前面没有分隔线，跟着信一起交出去了。 */
export function onlyTheLetter(text: string): string {
  const t = plain(text), from = t.search(LETTER_STARTS);
  if (from < 0) return "";
  const body = t.slice(from).split(/^[ \t]*-{3,}[ \t]*$/m)[0], at = letterSpan(body);
  return (at ? body.slice(0, at.end) : body).trim();
}
/** 下面四句是他批准的原文，不改。 */
export const NEXT_WORK = "Do the next piece of work on this matter, built around that point.";
const SLOTS = {
  who: { type: "string", description: "Who this person is, and who signs the letter." },
  point: { type: "string", description: "The turning point as it stands now." },
  facts: { type: "array", maxItems: 6, items: { type: "string", maxLength: 260 }, description: "What was found, one fact each." },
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

/** 考试的“先想后给”（levers/connect.ts after）：第一步只有这两格，字照抄上面的，没有别的工具。 */
const POINT_ONLY = { type: "function" as const, function: { ...DONE.function, parameters: { type: "object", properties: { who: SLOTS.who, point: SLOTS.point }, required: ["who", "point"] } } };

export type CaseFile = { point: string; entries: string[]; /** 这件事走哪种法院证据册（hands/photo-record.ts）。 */ court?: Court };
export const caseFileOn = () => process.env.FRETGONE_CASE_FILE !== "0";
const MOST = 24_000, STEPS = 8, STOP_LOOKING_MS = 110_000;
/** 过了这么久还没成就不重跑了，直接回答：整个请求只有 300 秒。 */
const RETRY_BY_MS = 150_000;
const quoted = (t: string) => `"""\n${t.trim()}\n"""`;
/** jimmy 2026-12-27 批准的原文，不改：线上第二回合把自己信里“挂号寄”的建议当成真寄了，还告诉了用户。 */
const LETTER = "Letter written for them. Whether and how it was sent is only what they say.\n";
const OLD_LETTER = "Letter written for them:\n";

export function cleanCaseFile(raw: unknown): CaseFile | undefined {
  const r = raw as Partial<CaseFile> | null;
  // 第一回合就没做成的，只记下了他的话，还没有点。
  if (!r || typeof r.point !== "string" || !Array.isArray(r.entries) || !(r.point || r.entries.length)) return undefined;
  const c = r.court;
  const court: Court | undefined = c?.book === "harassment" || c?.book === "urgent-stop" ? { book: c.book, ...(typeof c.other === "string" && c.other ? { other: c.other.slice(0, 100) } : {}) } : undefined;
  return trimmed({ ...(court ? { court } : {}), point: r.point.slice(0, 3000), entries: r.entries.filter((x): x is string => typeof x === "string").map((x) => (x.startsWith(OLD_LETTER) ? LETTER + x.slice(OLD_LETTER.length) : x)) });
}
/** 太长时先丢最早的信和查到的事实，他自己说的话最后才丢，原帖永远留着。
 *  2026-12-27 北卡案：第四回合存完，最先被丢掉的正是原帖，再聊下去就真的忘了。 */
function trimmed(f: CaseFile): CaseFile {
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
/** 以前的对话还没有卷宗的：有点、有信就从那里立一份。 */
export function fileOf(state: BrainState | undefined): CaseFile | undefined {
  if (!state) return undefined;
  if (state.matter) return state.matter;
  const letter = lastLetter(state.messages);
  return state.point ? { point: state.point, entries: letter ? [`${LETTER}${quoted(letter)}`] : [] } : undefined;
}

type Tool = { function: { name: string } };
/** 只查不改的那几样：同一次要了好几样就一起查，别一样等一样。 */
const LOOKUPS = /^(read_|search_|open_|recall_|state_)/;
export type Ms = Record<string, number>;
/** 记这一步花了多久（同名的累加）。 */
export async function timed<T>(ms: Ms, step: string, work: Promise<T>): Promise<T> {
  const from = Date.now();
  try { return await work; } finally { ms[step] = (ms[step] ?? 0) + Date.now() - from; }
}
type Work = { who?: string; point: string; facts: string[]; letter: string; /** 递过哪个功能的做法。 */ flow?: string; /** 他要我们寄的：收信地址、他的名字和邮箱，照格子里写的，还没核。 */ send?: Record<string, unknown> };
export const FLOW_NEXT = "This is how we handle this kind of matter, worked out and read against the law. Where it fits this person, follow it rather than working it out again, and put the file in again. Where it does not fit, answer KEEP. Do not change who the letter goes to or the point.";
export const WORTH = "What is worth the most here: how communities' own documents read (read_sample_documents), then the law of their state (read_law), then what has worked before (find_lever). The web comes last.\n\n";
/** 想、翻、做，直到把三格交回来。没交成返回空，由外面退回原来的走法。 */
export async function doWork(file: CaseFile | undefined, came: string, { tools, use, known, about, call = gateway, pages = pageParts, now = Date.now, look = photosFor, step, patience = STOP_LOOKING_MS, past, levers, steps = [] }: { /** 招的药房（levers/connect.ts）。 */ levers?: Levers; /** 药房记的账：要了什么、翻回哪几招、信里用了哪个。 */ steps?: string[]; /** 查到这么久就只许交回来。 */ patience?: number; /** 页面上“正在做什么”那一行（brain-chat.tsx DOING）。 */ step?: (name: string) => void; /** 这件事以外我们手里已有的（邮件的往来、在办的事），不进卷宗。 */ about?: string; /** 这个人以前别的对话里说过的、替他开发的东西到哪了。不是这一件事，也不进卷宗。 */ past?: string; tools: Tool[]; use: (name: string, args: Record<string, unknown>) => Promise<unknown>; known: string[]; call?: typeof gateway; pages?: typeof pageParts; now?: () => number; /** 来的是照片通知时取照片。 */ look?: typeof photosFor }): Promise<{ work?: Work; usd: number }> {
  const began = now();
  // 提醒放在写完信以后那一步设（beyond-letter.ts），免得两处各设一次。
  const hands = tools.filter((t) => t.function.name !== "write_letter" && t.function.name !== "send_letter" && !(beyondOn() && t.function.name === "set_reminder"));
  // 招的工具摆在 read_law 旁边，别的顺序不动。
  const said = [...ownCameIn(file), ...(came.startsWith(ANSWERED) ? [] : [came])].join("\n");
  const own = [...ownCameIn(file), ...(came.startsWith(ANSWERED) ? [] : [came]), past ?? ""].join("\n");
  const lever = levers?.find && leverHand(levers.find, [...ownCameIn(file), ...(came.startsWith(ANSWERED) ? [] : [came])].join("\n"), known, steps);
  if (lever) hands.splice(hands.findIndex((t) => t.function.name === "read_law") + 1 || hands.length, 0, FIND_LEVER);
  if (levers?.clues.length) about = [about, ...levers.clues].filter(Boolean).join("\n");
  // 知识排个先后，一句大白话（jimmy 2026-12-27：“某某部分东西很有价值”）。同题比过：给工具贴标签排队，斧头案跑偏；这一句两案都对。
  const worth = lever ? WORTH : "";
  const finish = tools.some((t) => t.function.name === "send_letter") ? DONE_SEND : DONE;
  const images = await look(came);
  const messages: GatewayMessage[] = [{ role: "user", ...(images.length ? { images } : {}), content: `${worth}${file ? `The file on this matter.\n\n${file.point ? `The turning point: ${file.point}\n\n` : ""}${file.entries.join("\n\n")}\n\n` : ""}${past ? `From before, not part of this matter:\n${quoted(past)}\n\n` : ""}${about ? `What we already had about them:\n${quoted(about)}\n\n` : ""}What just came in:\n${quoted(came)}\n\n${images.length ? `${LOOK}\n\n` : ""}${FIND_POINT}\n\n${NEXT_WORK}` }];
  let usd = 0, sentBack = false, asked: string[] = [];
  let ready: Work | undefined, handed = ""; // 信写完、做法已经递过去的那一份：它说不用改，或者没答上来，就用这份。
  const settled = (w: Work | undefined) => {
    if (!w || !handed) return { work: w, usd };
    steps.push(w.letter === ready?.letter ? "flow:kept" : "flow:changed");
    return { work: { ...w, flow: handed }, usd };
  };
  // 先想后给（只团队测试、只在还没有关键点的第一回合）：先不给工具让它写关键点，再把工具推过来，这一回合关键点不许改。
  let fixed: { who: string; point: string } | undefined;
  if (levers?.after && !file?.point) {
    const first = String(messages[0].content), ask: GatewayMessage[] = [{ ...messages[0], content: first.replace(`\n\n${NEXT_WORK}`, "") }];
    steps.push(`lever:tools-1:${POINT_ONLY.function.name}`);
    for (let i = 0; i < 2 && !fixed; i++) {
      const r = await call({ system: WHOLE_MATTER, note: "", messages: ask, tools: [POINT_ONLY] as never, model: ENGINE_MODEL, effort: "high", timeout: 90_000, maxTokens: 20_000 }).catch(() => null);
      if (!r) return { usd };
      usd += r.usd;
      let args: Record<string, unknown> = {};
      try { args = JSON.parse(r.message.tool_calls?.[0]?.function.arguments || "{}"); } catch {}
      const point = String(args.point ?? "").trim();
      if (point) fixed = { who: String(args.who ?? "").trim().slice(0, 300), point };
      else ask.push(r.message, ...(r.message.tool_calls ?? []).map((c) => ({ role: "tool" as const, tool_call_id: c.id, content: "point is empty" })), { role: "user", content: "Put it in the file." });
    }
    if (!fixed) return { usd };
    steps.push(`lever:point:${fixed.point}`);
    messages[0] = { ...messages[0], content: `The turning point: ${fixed.point}\n\n${first}` };
  }
  // 考的人核对两边：这一轮模型真正收到的工具名单（只开了试验开关才记，回给团队测试）。
  if (levers) steps.push(`lever:tools:${[...hands, finish].map((t) => t.function.name).join("+")}`);
  for (let i = 0; i < STEPS; i++) {
    // 查得太久就只留“交回来”这一样。
    const last = i >= STEPS - 2 || now() - began > patience;
    const r = await call({ system: WHOLE_MATTER, note: "", messages, tools: (last ? [finish] : [...hands, finish]) as never, model: ENGINE_MODEL, effort: "high", timeout: 90_000, maxTokens: 20_000 }).catch(() => null);
    if (!r) return settled(ready);
    usd += r.usd;
    messages.push(r.message);
    if (ready && !r.message.tool_calls?.length) return settled(ready);
    if (!r.message.tool_calls?.length) { messages.push({ role: "user", content: "Put it in the file." }); continue; }
    let work: Work | undefined;
    const calls = r.message.tool_calls.map((c) => {
      let args: Record<string, unknown> = {};
      try { args = JSON.parse(c.function.arguments || "{}"); } catch {}
      return { c, args };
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
    for (const [n, one] of calls.entries()) {
      const { c, args } = one;
      let out: unknown;
      if (c.function.name === "put_in_file") {
        const facts = (Array.isArray(args.facts) ? args.facts : []).map((x) => String(x).trim()).filter(Boolean), letter = String(args.letter ?? "").trim(), point = fixed?.point ?? String(args.point ?? "").trim();
        // 格子没填好就退回去，只退一次；第二次多的条不要，太长的截短。
        const choice = /\[(?=[^\[\]\n]*(?:\s\/\s|\bconfirm before\b))[^\[\]\n]{8,}\]/i.exec(letter)?.[0];
        // 说他手里有某样证据、他没提过的，退回去改一次；改过还在的，出口把关整句删掉（letter-gate.ts）。
        const badLaw = lever?.wrong(letter);
        const proof = letter.split("\n").flatMap((l) => sentences(l)).find((x) => unsaidEvidence(x, own));
        const wrong = !point ? "point is empty" : !letter ? "letter is empty: put the letter in, or NONE: and the reason" : choice ? `letter: it leaves a choice in brackets: ${choice.slice(0, 160)}. Settle it from what they said, or leave that sentence out` : facts.some((x) => x.length > 400) ? "facts: at most 6, each under 260 characters" : proof ? `letter: it says they have something they never said they have: ${proof.trim().slice(0, 160)}. Say they will gather it, or leave that out` : badLaw ? `letter: it relies on ${badLaw}, which we have not read for their state. Read it with read_law, or leave that sentence out` : "";
        if (wrong && !(sentBack && point)) { sentBack = true; out = { error: wrong }; }
        else { work = { who: (String(args.who ?? "").trim() || fixed?.who || "").slice(0, 300), point, facts: facts.slice(0, 6).map((x) => x.slice(0, 600)), letter, ...(Array.isArray(args.send_to) && args.send_to.length ? { send: { to: args.send_to, their_name: args.their_name, their_email: args.their_email } } : {}) }; out = "ok";
          if (levers?.flow && !ready && !last && !/^NONE\b/i.test(letter)) {
            const named = stateNamed(said), state = named.length === 1 ? named[0].replace(/\b[a-z]/g, (c) => c.toUpperCase()).replace(/\bOf\b/, "of") : "";
            // 他自己的话在前（问的那句最先），再是信的题目和开头几行。
            for (const { id, score } of await levers.flow([(came.match(/[^.!?。！？\n]*[?？]/g) ?? []).join(" ").slice(0, 500), came.slice(0, 600), letter.slice(0, 300)].filter(Boolean).join("\n")).catch(() => [])) {
              const whole = ((await use("read_feature", { ids: [id], state }).catch(() => undefined)) as { error?: unknown }[] | undefined)?.[0];
              // 州不对的那边会挡下来，换下一个。
              if (!whole || whole.error) continue;
              ready = work; fixed = { who: work.who ?? "", point }; work = undefined; handed = id;
              steps.push(`flow:${id}@${score}`);
              out = { ok: true, next: FLOW_NEXT, how_we_handle_it: whole };
              break;
            }
          }
        }
      } else out = await (early[n] ?? run(one));
      messages.push({ role: "tool", tool_call_id: c.id, content: (typeof out === "string" ? out : JSON.stringify(out) ?? "").slice(0, 12_000) });
    }
    if (work && ready) return settled(/^NONE\b/i.test(work.letter) ? ready : { ...work, send: ready.send });
    if (work) { lever?.record(work.letter); return { work, usd }; }
    // 查完了，接下来是想和写信，最久的一段。
    step?.("writing");
  }
  return settled(ready);
}

/** 他以前说过的话，说话那一步也看得到，原帖在内。太长时先丢中间最早的，原帖留着。
 *  2026-12-27 北卡案第三回合：他上一回合说过“41 天”，回话却说“您没跟我说过”。 */
export function saidBefore(file: CaseFile | undefined): string {
  const [post = "", ...later] = (file?.entries ?? []).filter((e) => e.startsWith(CAME));
  while (later.length > 1 && later.join("").length > 8000) later.shift();
  return [post.slice(0, 8000), later.join("\n\n").slice(-8000)].filter(Boolean).join("\n\n");
}
/** 转过身告诉他。他的原话整段摆着：2026-12-27 之前故意遮住（怕它跟着最吓人的那件事走），结果 12 个帖子有 7 个没答他真正想知道的。 */
export async function tell(work: Work, letter: string, came: string, first: boolean, earlier: string, lang: string, call: typeof gateway, forms: CourtForm[] = [], onText?: (piece: string) => void, sms = false) {
  const names = filledNames(forms);
  const done = [...(names ? [`- Court forms ${names} are already filled in and handed to them. Say how to file them first; do not push them to send another demand letter.`] : []), ...work.facts.map((x) => `- ${x}`), ...(letter ? [`\n${letter}`] : [])].join("\n");
  // 后面几句是 2026-12-27 加的：线上两回，回话把帮忙的业主当成董事、对着本人说“Olivia 和 Ned”；查到的要紧话（通知要提前几天、只有业主能罢免他）留在笔记里没告诉他。
  // 短信：只说得下一两句；整封信另走邮件（sms-case.ts）。
  const short = `This reaches them as a text message: one or two plain sentences, under 300 characters, ${/[\u4e00-\u9fff]/.test(lang) ? "in Chinese" : "in their language"}, no lists. Say the one thing that matters for them now and what to do next.${letter ? " A letter is written for them: say what it is for, not its words." : ""} Talk to them as "you".`;
  // 2026-12-27：想的那一步原样不动（线上版斧头案 7 次对 6 次，动过的 9 次对 3 次），只改说话：先答他问的，短到手机上一眼看完。
  const why = sms ? short : `Answer what they want to know first, in a sentence or two. Then: ${letter ? sayWhy(lang) : sayWhy(lang).replace("what this letter is for", "what this work is for")}${first ? "" : " Begin with what the thing that just came in means for them."} Pass on any finding that changes what they should do next. Short enough to read on a phone in one go. Talk to them as "you".`;
  const r = await call({ system: WHOLE_MATTER, note: "", messages: [{ role: "user", content: `${work.who ? `Who you are talking to: ${work.who}\n\n` : ""}Someone's matter turns on this:\n\n${work.point}\n\n${earlier ? `${earlier}\n\n` : ""}${first ? "What they wrote" : "What just came in"}:\n\n${quoted(came.slice(0, 8000))}\n\nThis was done for them:\n\n${quoted(done)}\n\n${why}` }], tools: [], model: ENGINE_MODEL, effort: "high", timeout: 60_000, maxTokens: 8000, onText }).catch(() => null);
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
/** 表填好了这句由代码写，放在回话最前：2026-12-27 线上，表框在下面，回话只讲那封信，没提表。 */
export function formsLine(forms: CourtForm[], zh: boolean, mail: boolean): string {
  const names = filledNames(forms);
  if (!names) return "";
  if (zh) return `法院的表已经替您填好（${names}），${mail ? "在这封邮件的附件里" : "就在下面"}。请逐张核对、签字，自己递交。`;
  return `We filled in your court forms (${names}); they are ${mail ? "attached to this email" : "right below"}. Check every box, sign, and file them yourself.`;
}

type Options = NonNullable<Parameters<typeof talk>[2]>;
export type Step = "work" | "tell";
export type CaseTurn = { reply?: BrainReply; usd: number; /** 失败过、重跑了的步骤。 */ retried?: Step[]; /** 重跑也没成的那一步；这一轮由外面直接回答。 */ failed?: Step; /** 没成时他说的话照样记进卷宗（keepInFile）。 */ kept?: CaseFile; /** 没成时仍要告诉他的那句（发给大家的那一份正等他点头）。 */ line?: string };
const found = (facts: string[] = []) => (facts.length ? [`Found:\n${facts.map((x) => `- ${x}`).join("\n")}`] : []);

/** 直接回答的那一轮：他的话（和查到的）照样进卷宗，回话里的信也记上，下一轮接得上。 */
export function keepInFile(reply: BrainReply, kept: CaseFile): BrainReply {
  const own = ownLetter(reply.text);
  const entries = [...kept.entries, ...(own ? [`${LETTER}${quoted(`Subject: ${own.subject}\n\n${own.body}`)}`] : [])];
  return { ...reply, steps: [...reply.steps, "case-file:kept"], state: { ...reply.state, matter: trimmed({ ...kept, entries }) } };
}

/** 一个回合。工具、改信、核条号都借 talk 的，不重写；说明书和聊天记录不带。
 *  哪一步没成就把那一步再跑一次；再不成返回空回话，带上要记进卷宗的东西。 */
export async function caseTurn(run: typeof talk, before: BrainState | undefined, said: string, came: string, options: Options & { levers?: Levers; settle?: Settle }, call: typeof gateway = gateway, about = options.background): Promise<CaseTurn> {
  const file = fileOf(before), known: string[] = file ? [file.point, ...file.entries] : [];
  let work: Work | undefined, usd = 0, told = "", asks: string[] = [], letter = "", send: SendAsk | undefined, forms: CourtForm[] = [];
  const ms: Ms = {};
  // 材料包由代码原样放到回话里，不靠模型照抄（hands/court-packet.ts）。给董事会和拖车公司的那封是正文信，直接进信那一格。
  const papers = new Map<string, string>();
  let court = file?.court;
  let ready = "", waited = "", facts: string[] = [], point = "";
  const began = Date.now(), retried: Step[] = [], leverSteps: string[] = [];
  const engine = async (a: { tools: Tool[]; use: (name: string, args: Record<string, unknown>) => Promise<unknown>; onText?: (piece: string) => void }) => {
    const waiting: Record<string, unknown>[] = [], photos: Record<string, unknown>[] = [], meetings: Record<string, unknown>[] = [], calls: Record<string, unknown>[] = [], claims: Record<string, unknown>[] = [];
    const handle: typeof a.use = async (name, args) => {
      if (name === "fill_form") court = courtBook(args.form, args.facts, court);
      const out = await a.use(name, args);
      if (!out || typeof out !== "object") return out;
      const got = out as Record<string, unknown>;
      if (name === "ask_people") waiting.push(got);
      if (name === "phone_call") calls.push(got);
      if (name === "photo_record") photos.push(got);
      if (name === "call_board_meeting") meetings.push(got);
      if (name === "open_claim") claims.push(got);
      if (name === "fill_form") { const f = formsOf(got); if (f.forms.length) forms = f.forms;
        if (typeof got.document !== "string" && !got.court) return f.told;
        if (args.form === "tow_letter" || args.form === "adr_request") { ready = String(got.document); return { ...got, note: "Code puts this in the letter box word for word." }; }
        papers.set(String(args.form), shownText(got));
        return { ...got, note: "Shown to them word for word below your words. Do not copy it." };
      }
      return out;
    };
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
      letter = ready || (/^\W*NONE\b/i.test(got.work.letter) ? "" : onlyTheLetter(got.work.letter) || plain(got.work.letter).trim());
      // 先改定信，再开口（settle-letter.ts）。
      let cut = "";
      if (letter && !ready && options.settle) { const done = await timed(ms, "settle", options.settle(letter)); letter = done.letter; cut = done.note; usd += done.usd; }
      if (got.work.send && letter) send = ((await a.use("send_letter", got.work.send).catch(() => null)) as { ready?: SendAsk } | null)?.ready;
      // 上几回合已经问过要不要用这只手的，不再问。
      const askedFor = (id: keyof typeof NEEDS) => (before?.messages ?? []).some((m) => m.role === "assistant" && Object.values(NEEDS[id]).some((x) => String(m.content ?? "").includes(x)));
      const lang = `${before?.messages.find((m) => m.role === "user")?.content ?? ""}\n${came}`;
      const zh = /[\u4e00-\u9fff]/.test(lang);
      const parts = (said: string) => [formsLine(forms, zh, options.channel === "email"), said, waitingLine(waiting, zh, Boolean(letter)), photoLine(photos, zh), meetingLine(meetings, zh), phoneLine(calls, zh), claimLine(claims, zh)];
      // 说话和挑功能同时做。话边生成边给他看（过同一道条号核对），信、挑功能、把关在后面接着做。
      const early = (line: string) => { if (line) a.onText?.(`${line}\n\n`); };
      early(parts("")[0]);
      waited = waitingLine(waiting, zh, false);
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
      const [t, more] = await Promise.all([
        timed(ms, "tell", sayTwice()).then((t) => {
          // 换行让扣着的最后一句也出来，再接代码写的那几句。
          if (t.said) { a.onText?.("\n\n"); parts("").slice(2).forEach(early); }
          return t;
        }),
        beyondOn() && !options.notice && !options.inbound && options.channel !== "sms" ? timed(ms, "beyond", beyondLetter({ ...got.work, letter, zh, had: [...(before?.cart ?? []), ...(waiting.some((x) => x.sent_to) || askedFor("ask_people") ? ["ask_people"] : []), ...(photos.some((x) => x.sent_to) || askedFor("photo_record") ? ["photo_record"] : []), ...(meetings.some((x) => x.sent_to) || askedFor("call_board_meeting") ? ["call_board_meeting"] : []), ...(claims.some((x) => x.sent_to) || askedFor("open_claim") ? ["open_claim"] : []), ...(got.work.flow ? [got.work.flow] : []), ...(forms.length ? ["harassment-order", "court-records"] : []), ...[...papers.keys()].map((k) => k.replace("_", "-"))], canRemind: (!letter || Boolean(send)) && a.tools.some((x) => x.function.name === "set_reminder"), today: new Date().toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" }), use: a.use, call }).catch(() => ({ lines: [], asks: [], usd: 0 }))) : { lines: [] as string[], asks: [] as string[], usd: 0 },
      ]);
      usd += t.usd + more.usd;
      asks = more.asks ?? [];
      told = t.said && [...parts(t.said), ...more.lines, cut].filter(Boolean).join("\n\n");
      if (told) work = got.work;
    }
    // 没成也交一个字，免得 talk 再走一遍它的老循环。
    return { text: work ? [told, letter ? sealLetter(letter) : ""].filter(Boolean).join("\n\n") : "-", usd: 0, timing: { tools: [] } };
  };
  const reply = await run(before, said, { ...options, attached: "", natural: true, ...(options.levers && !options.levers.find && !options.levers.flow ? { shelf: true } : {}), known, engine: engine as never }).catch(() => null);
  const more = retried.length ? { retried } : {};
  if (!reply || !work) {
    const kept = trimmed({ ...(court ? { court } : {}), point: point || (file?.point ?? ""), entries: [...(file?.entries ?? []), `${CAME}${quoted(came.slice(0, 8000))}`, ...found(facts)] });
    return { usd, ...more, failed: point ? "tell" : "work", kept, ...(waited ? { line: waited } : {}) };
  }
  const w = work as Work;
  // 材料放在 talk 之后：它会把“I emailed the board”这类话当成谎报改掉，材料原文一个字都不能动。
  const text = papers.size ? beforeLetter(reply.text, [...papers.values()].join("\n\n")) : reply.text;
  const last = reply.state.messages.at(-1);
  if (papers.size && last?.role === "assistant") reply.state.messages[reply.state.messages.length - 1] = { ...last, content: beforeLetter(String(last.content ?? ""), [...papers.values()].join("\n\n")) };
  const matter = trimmed({ ...(court ? { court } : {}), point: w.point, entries: [...(file?.entries ?? []), `${CAME}${quoted(came.slice(0, 8000))}`, ...found(w.facts), ...(letter ? [`${LETTER}${quoted(letter)}`] : [])] });
  return { usd, ...more, reply: { ...reply, text, ...(send && letter ? { send } : {}), ...(forms.length ? { forms } : {}), ...(asks.length ? { asks } : {}), usd: reply.usd + usd, steps: [...reply.steps, "case-file", ...leverSteps, ...(papers.size ? ["papers"] : [])], timing: { ...reply.timing, tools: reply.timing?.tools ?? [], ms }, state: { ...reply.state, point: w.point.slice(0, 1500), matter } } };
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
