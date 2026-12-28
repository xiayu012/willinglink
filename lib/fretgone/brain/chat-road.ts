// 网页上的主路（jimmy 2026-12-28）：一个 AI，整段来往每回都带给它（他说的、它说的、查到的、信最后改定的样子），跟 app/(chat)/api/chat/route.ts 同一套做法，AI SDK 一轮轮叫工具。
// 原来那条路（case-file.ts）每回都换一个新的 AI，只递给它一份卷宗，它自己说过什么都不在里面，不算对话。
// 说完、写完以后代码只看不改（doubts.ts）：可疑的交回给同一个 AI 自己改一次，还可疑的列出来请他核对。后面没有别的步骤再动它的字。
// 信框、替他寄、存底稿照旧在 app/api/open/brain/route.ts。
// 网页和邮件都走这里，记录是同一种（chat-state.ts）。短信不走。FRETGONE_CHAT_ROAD=0：两样都退回卷宗那条老路，只留这一条退路；退回去、再回来都接得上。
import { generateText, jsonSchema, type ModelMessage, stepCountIs, type StepResult, tool, type ToolSet } from "ai";
import type { BrainReply, BrainState, talk } from "./brain";
import { beyondLetter, beyondOn, HANDS } from "./beyond-letter";
import { asOf, type CaseTurn, fileOf, guessedFrom, hearHands, LETTER, LOOKUPS, type Ms, quoted, timed, today, withGuessBox } from "./case-file";
import { noteTool } from "./call-log";
import { chatModel } from "./chat-model";
import { chatOf, cleanChat, exchange, isShown, shownCall, shownWith } from "./chat-state";
import { deskTool, pageDesk } from "./desk";
import { correction, inWords, look as lookOver, type Look, plainly, swapIn, whole } from "./doubts";
import { ENGINE_MODEL, plain } from "./engine";
import { fit } from "./fit";
import { gateway } from "./gateway";
import { LETTER_TOOL } from "./hand-in";
import { dated } from "./letter-blanks";
import type { SendAsk } from "./hands/connect";
import { sending } from "./hands/which-letter";
import { stateCode } from "./law-search";
import { latest, type Letter, lettersWritten } from "./letter-boxes";
import type { Guess } from "./levers/clues";
import { sealLetter } from "./own-letter";
import { ANSWERED, GOAL, isNotice, ONE_POINT, ownCameIn } from "./own-words";
import { pageParts } from "./page-parts";
import { heardFrom, hisWords, ownFacts, UNCHECKED, wroteThemselves } from "./web-path";
import { LOOK, photosFor } from "@/lib/fretgone/violation/photo-look";
import { scrub } from "@/workers/gmail/brain.mjs";
import { talkIn } from "@/workers/gmail/talk-language.mjs";

export const chatRoadOn = () => process.env.FRETGONE_CHAT_ROAD !== "0";
const STEPS = 10;
/** 查到这么久就只许写信和说话；过了这么久没答上就不再问第二次。整个请求只有 300 秒。 */
const STOP_LOOKING_MS = 110_000, RETRY_BY_MS = 150_000, SPOKEN_BY_MS = 200_000;
/** 查一样东西最多等这么久：数据库或网页卡住时照实说没查到，不让整个回合陪着等（2026-12-28 查法条卡过五分钟）。办事的不掐，免得办成了却以为没办。 */
const LOOK_MOST_MS = 75_000;
/** 自己改那一次：过了这么久就不开始，到这个点一定收手；最多几轮（中间还能再查）。 */
const CORRECT_FROM_MS = 215_000, CORRECT_BY_MS = 265_000, CORRECT_LOOK_MS = 190_000, CORRECT_STEPS = 5;

type Options = NonNullable<Parameters<typeof talk>[2]> & { guess?: Guess; /** 此刻是不是在出事（urgent.ts）：是，就不等关键点那一问，马上开口。 */ happening?: Promise<boolean> };
type Spec = { type: "function"; function: { name: string; description: string; parameters: unknown } };
type Engine = { tools: Spec[]; use: (name: string, args: Record<string, unknown>) => Promise<unknown>; onText?: (piece: string) => void; original?: () => string };
/** 换得掉的几处，考试时用。 */
type Deps = { pages?: typeof pageParts; look?: typeof photosFor; now?: () => number };

/** 来往里查到过的东西和写过的信：核信时认得“以前查到过”。 */
const resultsIn = (list: ModelMessage[]) => list.flatMap((m) => (m.role === "tool" ? m.content : [])).flatMap((p) => (p.type === "tool-result" && p.output.type === "text" && !isShown(p.output.value) ? [{ name: p.toolName, value: p.output.value }] : []));
/** 以前读过原文的：查法条、查样本、打开过的网页。 */
const READ = /^(?:read_law|read_sample_documents|open_page)$/;
/** 够长、算得上一篇回话的（中文一个字顶三个字母）。两篇接在一起，同一件事多半说了两遍。 */
const long = (t: string) => t.length + 2 * (t.match(/[\u3040-\u9fff]/g) ?? []).length >= 120;
/** 真去办事的那几样（open_claim 名字像查东西，也是办事）。 */
const acts = (name: string) => name !== "write_letter" && (!LOOKUPS.test(name) || name === "open_claim");
/** 查东西的，到点就不等了。 */
export const inTime = <T>(name: string, work: Promise<T>, most = LOOK_MOST_MS): Promise<T | { error: string }> => {
  if (acts(name)) return work;
  let timer: ReturnType<typeof setTimeout> | undefined;
  return Promise.race([work, new Promise<{ error: string }>((go) => { timer = setTimeout(() => go({ error: "that took too long, nothing came back" }), most); })]).finally(() => clearTimeout(timer));
};
/** 没办成：报了错、缺了东西，或者只说没寄出、又没说在等什么。 */
const refused = (out: unknown) => { const x = (out ?? {}) as Record<string, unknown>; return Boolean(x.error || (Array.isArray(x.missing) && x.missing.length) || (x.sent === false && !x.ready && !x.waiting_for && !x.sent_to)); };

/** 网页或邮件的一回合：以前的来往加上这一句 → 回话（信标好头尾）和新的来往。没答成返回空回话，由外面照旧直接回答。 */
export async function chatTurn(run: typeof talk, before: BrainState | undefined, said: string, came: string, options: Options, call: typeof gateway = gateway, about = options.background, { pages = pageParts, look = photosFor, now = Date.now }: Deps = {}): Promise<CaseTurn> {
  const began = now(), ms: Ms = {}, steps: string[] = [];
  const file = fileOf(before), past = chatOf(before), first = !past.length, own = [...ownCameIn(file), ...(came.startsWith(ANSWERED) ? [] : [came])].join("\n\n");
  const mail = sending(past), hand = hearHands(file?.court, options.guess, own), zh = talkIn([...ownCameIn(file), ...(came.startsWith(ANSWERED) ? [] : [came])]) === "zh";
  // 以前跟他说过什么从来往里看：邮件每封单独来，会话是空的，只看会话会把问过的又问一遍。
  const shown: BrainState = { ...(before ?? { drafts: [] }), messages: past.flatMap((m) => (m.role === "tool" || m.role === "system" ? [] : [{ role: m.role, content: typeof m.content === "string" ? m.content : m.content.flatMap((p) => (p.type === "text" ? [p.text] : [])).join("\n") }])) };
  // 核条号时算读过的：以前查到的、卷宗。以前写的信不算：里面没读到原文的条号会拿自己当证据。
  const looked = resultsIn(past), known = [...(file ? [file.point, ...file.entries.filter((e) => !e.startsWith(LETTER))] : []), ...looked.map((x) => x.value)];
  let usd = 0, asks: string[] = [], send: SendAsk | undefined, seen: Look | undefined, chat = past, facts: string[] = [], letters: string[] = [], retried = false, answered = false;
  let point = before?.point ?? file?.point ?? "", spokenNow = "";
  const engine = async (a: Engine) => {
    const use = hand.through(a.use);
    const images = await look(came).catch((): string[] => []);
    // 头一句先让一个一次性的小 AI 看关键点，只有用户原话和一句问话。往后都在来往里，不再问。没看成就不带那一行。
    if (first) {
      const ask = timed(ms, "point", call({ why: "point", system: "", note: "", messages: [{ role: "user", content: `${quoted(came)}\n\n${ONE_POINT}` }], tools: [], model: ENGINE_MODEL, effort: "high", timeout: 60_000, maxTokens: 4000 }).catch(() => null)).then((got) => {
        usd += got?.usd ?? 0;
        point = String(got?.message.content ?? "").trim().slice(0, 1500);
      });
      await (options.happening ? Promise.race([ask, options.happening.then((x) => (x ? undefined : ask))]) : ask);
    }
    // 这件事以外我们手里已有的（他在别处说过的、在办的事、邮件往来）：每回现给，只给这一回看，不记进来往，免得越滚越长。
    const aside = ([["From before, not part of this matter:", options.status], ["What we already had about them:", about]] as const).flatMap(([label, text]) => (text ? [`${label}\n${quoted(text)}`] : []));
    const where = guessedFrom(options.guess);
    const facts0 = [today(began).trim(), ...(first && where ? [where] : [])].join("\n");
    const say = (extra: string[]): ModelMessage => ({ role: "user", content: [facts0, ...extra, came, ...(images.length ? [LOOK] : []), ...(first && point ? [`What it turns on: ${point}`] : [])].join("\n\n") });

    const list = [...a.tools.filter((t) => t.function.name !== "write_letter"), deskTool(LETTER_TOOL)].map((t) => withGuessBox(t, options.guess));
    // 自己改的那一次里，已经办成的事不再办第二遍。failed：没办成、后来也没补上的，原话是什么。
    let again = false;
    const did = new Map<string, string>(), failed = new Map<string, string>();
    const tools: ToolSet = Object.fromEntries(list.map(({ function: f }) => [f.name, tool({
      description: f.description, inputSchema: jsonSchema<Record<string, unknown>>(f.parameters as object),
      execute: (args, { toolCallId }) => noteTool(f.name, args, async () => {
        // 漏填了必填的格子：照实告诉它，让它自己补上再叫。
        const empty = ((f.parameters as { required?: string[] }).required ?? []).filter((k) => args[k] === undefined || args[k] === null || !String(args[k]).trim());
        const tell = (out: unknown, words: string) => { if (acts(f.name)) { if (refused(out)) failed.set(f.name, words); else { did.set(f.name, words); failed.delete(f.name); } } return words; };
        if (empty.length) { const out = { error: `not run: ${empty.join(", ")} was empty` }; return tell(out, JSON.stringify(out)); }
        if (f.name === "write_letter") { options.onStep?.("writing"); return mail.wrote(toolCallId, args, shownCall); }
        // 填表不是办事，改了可以重填。
        if (again && did.has(f.name) && f.name !== "fill_form") return did.get(f.name);
        const out = await timed(ms, `tool:${f.name}`, inTime(f.name, f.name === "open_page" ? openPage(args) : use(f.name, again ? { ...args, instead: true } : args))).catch(() => ({ error: "that did not work" }));
        const got = f.name === "send_letter" ? await mail.send(args, out, hand.got.ready) : out;
        return tell(got, fit(got, stateCode(String(args.state ?? ""))));
      }),
    })]));
    const openPage = async (args: Record<string, unknown>) => {
      options.onStep?.("open_page");
      const url = String(args.url ?? "").replace(/\s+/g, " ").trim(), wanted = String(args.looking_for ?? "");
      // 个人信息不许塞进网址里带出去。
      const page = scrub(url) === url ? await pages(url, [came, wanted]).catch(() => undefined) : undefined;
      if (!page) return { error: "could not open that page" };
      known.push(`${url}\n${page.whole}`);
      const got = await pageDesk(call, page, url, wanted, own);
      usd += got.usd;
      steps.push(got.step);
      return got.out;
    };

    // 每一轮说的话都边写边给他看，中间空一行；答完页面换成定稿（brain-chat.tsx）。自己改的那一次不往屏幕上写。
    let heard = false, fresh = false, by = SPOKEN_BY_MS;
    const since = () => now() - began;
    const model = chatModel({ call, images, spent: (x) => { usd += x; }, timeout: () => Math.min(90_000, Math.max(15_000, by - since())), again: () => { if (again || since() > RETRY_BY_MS) return false; retried = true; return true; }, onText: a.onText && ((piece) => { if (again) return; if (fresh && heard) a.onText?.("\n\n"); fresh = false; heard = true; a.onText?.(piece); }) });
    const loop = (messages: ModelMessage[], most: number, lookUntil: number, onStep: (s: StepResult<ToolSet>) => void) => generateText({
      model, system: GOAL, messages, tools, maxRetries: 0,
      // 话说了、信也写好了就停：再叫它开一次口，它会把说过的又说一遍（2026-12-28 斧头案）。
      stopWhen: [stepCountIs(most), ({ steps: all }) => { const s = all.at(-1); return Boolean(s?.text.trim() && s.toolCalls.length && s.toolCalls.every((c) => c.toolName === "write_letter") && s.toolResults.every((x) => x.output === shownCall)); }],
      // 时间或次数快到头：只留写信这一样。工具单不能空着，来往里有工具记录时接口会拒收。
      prepareStep: ({ stepNumber }) => { fresh = true; return stepNumber >= most - 2 || since() > lookUntil ? { activeTools: ["write_letter"] } : {}; },
      onStepFinish: onStep,
    });
    /** 走完的几轮里：来往、收下的信（同一个主题写了两遍的只留后写的）、每轮说的话。 */
    const read = (finished: StepResult<ToolSet>[]) => {
      const back = finished.at(-1)!.response.messages as ModelMessage[], done = new Set(finished.flatMap((s) => s.toolResults).filter((x) => x.toolName === "write_letter" && x.output === shownCall).map((x) => x.toolCallId));
      const day = new Date(began);
      return { back, letters: latest(lettersWritten(back).filter((x) => done.has(x.id))).map((x) => ({ ...x, text: dated(x.text, day), subject: dated(x.subject, day) })), said: finished.map((s) => ({ text: plain(s.text).trim(), looking: s.toolCalls.some((c) => LOOKUPS.test(c.toolName)) })).filter((x) => x.text) };
    };
    const finished: StepResult<ToolSet>[] = [];
    await timed(ms, "chat", loop([...past, say(aside)], STEPS, STOP_LOOKING_MS, (s) => { finished.push(s); if (s.toolCalls.some((c) => LOOKUPS.test(c.toolName))) options.onStep?.("writing"); })).catch((e) => {
      // 信已经写好、后面那一问才断的：用已经有的，不整回合重来。
      if (!finished.some((s) => s.toolResults.some((x) => x.output === shownCall))) throw e;
      console.warn("chat road cut short", e instanceof Error ? e.message.slice(0, 200) : "unknown");
    });
    // 每一轮说的都算：边查边说的那句常常就是回答，丢了他就看着字没了。
    const draft = read(finished), parts = draft.said.map((x) => x.text);
    let spoken = parts.join("\n\n"), kept = draft.back, mine: Letter[] = draft.letters, moved = new Map<string, string>();
    send = mail.asks();
    a.onText?.("\n\n");

    if (!spoken && !mine.length && !hand.got.ready && !send) throw new Error("the turn ended without a word");

    // 看一遍，不改。证据是他自己说过的话（来往里的、这次的、邮件里以前写的几封）。
    const byMail = options.background ? wroteThemselves(`${options.background}\nWhat they just wrote:\n`).trim() : "", his = [came, byMail].filter((x) => x && !x.startsWith(ANSWERED) && !isNotice(x)), so = asOf(before, said);
    const bothSides = [byMail && `They wrote before, by email:\n${byMail}`, exchange([...past, say([])])].filter(Boolean).join("\n\n");
    const over = (messages: ModelMessage[], was?: Look) => { if (process.env.TRIAL_NO_LOOK === "1") return Promise.resolve({ doubts: [], check: [], onPaper: [], law: [], blanks: [], unchecked: false, usd: 0, asked: new Set<string>(), verdict: {} as never } as Look);
      const got = [...looked, ...resultsIn(messages)], law = [a.original?.() ?? "", own, ...got.filter((x) => READ.test(x.name)).map((x) => x.value)].join("\n");
      return timed(ms, "look", lookOver({ reply: spoken, letters: mine, papers: hand.sworn(), talk: bothSides, words: hisWords(so, his), own: ownFacts(so, his), law, found: [law, ...known, ...got.map((x) => x.value), about ?? ""].join("\n"), mayMiss: !hand.got.ready && !send, now: new Date(began) }, was));
    };
    facts = resultsIn(draft.back).map((x) => x.value.slice(0, 400));
    // 这几只手它自己都有：要不要用由它定，不再另找一个知道得更少的来推（2026-12-28：只说几位证人，却问每一户的门牌）。
    const holds = HANDS.every((h) => a.tools.some((t) => t.function.name === h.id));
    const [first1, more] = await Promise.all([
      over(draft.back),
      beyondOn() && !holds && !options.notice && !options.inbound ? timed(ms, "beyond", beyondLetter({ point, facts, letter: mine.map(whole).join("\n\n"), zh, wrote: said, earlier: ownCameIn(file), byMail: options.channel === "email", had: hand.had(shown), canRemind: (!mine.length || Boolean(send)) && a.tools.some((x) => x.function.name === "set_reminder") && !did.has("set_reminder"), today: new Date(began).toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" }), use: a.use, call }).catch(() => ({ lines: [], asks: [], usd: 0 }))) : { lines: [] as string[], asks: [] as string[], usd: 0 },
    ]);
    seen = first1;
    usd += more.usd + seen.usd;
    asks = more.asks ?? [];
    const doubts = [
      ...[...failed].map(([name, words]) => `${name} did not go through. It answered: ${words.slice(0, 400)}`),
      ...(inWords(spoken) ? ["A letter is written inside your reply. Hand it in with write_letter and leave it out of the reply."] : []),
      ...(parts.filter(long).length > 1 ? ["You wrote this reply in separate rounds, before and after using tools. Make it one reply that says each thing once."] : []),
      ...seen.doubts,
    ];
    // 有可疑的：同样的说明、同一段来往，它自己改一次，只这一次。没改成、来不及，就用草稿，可疑的列给他看。
    if (process.env.TRIAL_NO_LOOK === "1") doubts.length = 0;
    if (doubts.length && since() < CORRECT_FROM_MS) {
      again = true;
      by = CORRECT_BY_MS;
      options.onStep?.("check_letter");
      const redone: StepResult<ToolSet>[] = [];
      const ok = await timed(ms, "correct", loop([...past, say(aside), ...draft.back, { role: "user", content: correction(doubts, [...hand.beside(), ...(mine.length ? ["each letter in its own box, with a field for every blank"] : [])]) }], CORRECT_STEPS, CORRECT_LOOK_MS, (s) => { redone.push(s); })).then(() => true, () => false);
      const next = redone.length ? read(redone) : undefined, final = next?.said.filter((x) => !x.looking) ?? [], words = (final.length ? final : next?.said.slice(-1) ?? []).map((x) => x.text).join("\n\n");
      if (ok && next && words) {
        spoken = words;
        ({ letters: mine, moved } = swapIn(mine, next.letters));
        kept = [...kept, ...next.back];
        steps.push(`corrected:${doubts.length}`);
      } else steps.push("correct:failed");
      // 表可能已经重填过，信也换了：再看一眼，只问新写的句子。
      seen = await over(kept, seen);
      usd += seen.usd;
    } else if (doubts.length) steps.push("correct:late");
    // 他要寄的那封也许刚换成改过的：寄改过的。
    const ask = mail.asks(), [go, ...also] = ask ? [...new Map([ask, ...(ask.also ?? [])].map(({ also: _, ...x }) => { const letter = moved.get(x.letter ?? "") ?? x.letter; return [letter, { ...x, letter }] as const; })).values()] : [];
    send = go && { ...go, ...(also.length ? { also } : {}) };
    if (seen.check.length) steps.push(`letter-check:${seen.check.length}`);
    if (seen.unchecked) steps.push("letter-unchecked");
    // 草稿里说的话、换掉的信都不进来往：下一回它看到的就是他看到的。请他核对的那几句跟着那封信记。
    const ids = new Set(mine.map((x) => x.id)), listed = new Map(mine.map((x) => [x.id, seen!.check.filter((l) => x.text.includes(l))]));
    // 重填过的表只记最后那一次、带着改定的事实：下一回照来往接着填，改掉的那句不会又回来。
    const bad = new Set(kept.flatMap((m) => (m.role === "tool" ? m.content : [])).flatMap((p) => (p.type === "tool-result" && p.output.type === "text" && /^\{"(?:sent":false|error")/.test(p.output.value) ? [p.toolCallId] : [])));
    const lastForm = new Map(kept.flatMap((m) => (m.role === "assistant" && typeof m.content !== "string" ? m.content : [])).flatMap((p) => (p.type === "tool-call" && p.toolName === "fill_form" && !bad.has(p.toolCallId) ? [[String((p.input as { form?: unknown }).form), p.toolCallId] as const] : [])));
    kept = kept.flatMap((m): ModelMessage[] => {
      if (m.role === "tool") return [{ ...m, content: m.content.map((p) => (p.type === "tool-result" && listed.has(p.toolCallId) ? { ...p, output: { type: "text" as const, value: shownWith(listed.get(p.toolCallId)!) } } : p)) }];
      if (m.role !== "assistant" || typeof m.content === "string") return [];
      const calls = m.content.filter((p) => p.type === "tool-call" && (p.toolName !== "write_letter" || ids.has(p.toolCallId))).flatMap((p) => {
        const form = p.type === "tool-call" && p.toolName === "fill_form" ? String((p.input as { form?: unknown }).form) : "", facts = hand.got.given.get(form);
        return !again || !facts || bad.has((p as { toolCallId: string }).toolCallId) ? [p] : lastForm.get(form) === (p as { toolCallId: string }).toolCallId ? [{ ...p, input: { form, facts } }] : [];
      });
      return calls.length ? [{ ...m, content: calls }] : [];
    });

    letters = mine.map(whole);
    const sealed = mine.map((x) => sealLetter(whole(x), x.to));
    // 照表出的信一个字不动，自己占信框。
    if (hand.got.ready) { letters.push(hand.got.ready); sealed.push(sealLetter(hand.got.ready)); }
    // 他叫我们寄的是以前写的：原样摆回信框，放在这一回的信后面。他在框里改过的就是他改的那封。
    for (const x of mail.again()) { letters.push(whole(x)); sealed.push(sealLetter(whole(x))); }

    spokenNow = spoken;
    const [formsSaid, ...lines] = hand.lines({ zh, letter: sealed.length > 0, before: shown, channel: options.channel });
    chat = [...past, say([]), ...kept, ...(spoken ? [{ role: "assistant" as const, content: [{ type: "text" as const, text: spoken }] }] : [])];
    answered = true;
    return { text: [formsSaid, spoken, ...lines, ...more.lines, ...plainly(seen, spoken, zh), seen.unchecked ? (zh ? UNCHECKED.zh : UNCHECKED.en) : "", ...sealed].filter(Boolean).join("\n\n"), usd: 0, timing: { tools: [] } };
  };
  // 没答成也交一个字，免得 talk 再走一遍它的老循环。
  const safe = (a: Engine) => engine(a).catch((e) => { console.warn("chat road failed", e instanceof Error ? e.message.slice(0, 200) : "unknown"); return { text: "-", usd: 0, timing: { tools: [] } }; });
  const reply: BrainReply | null = await run(before, said, { ...options, attached: "", natural: true, desk: true, known, heard: heardFrom(before, came, options.channel === "email"), engine: safe as never }).catch(() => null);
  const again = retried ? { retried: ["work" as const] } : {};
  if (!reply || !answered) {
    const waited = hand.lines({ zh, letter: false }).at(1);
    return { usd, ...again, failed: "work", keptChat: { ...(hand.got.court ? { court: hand.got.court } : {}), messages: [...past, { role: "user", content: came }], seen: (before?.messages.length ?? 0) + 1 }, ...(waited ? { line: waited } : {}) };
  }
  const text = hand.withPapers(reply), { forms, papers } = hand.got;
  const court = hand.got.court;
  return { usd, ...again, spoken: spokenNow, asIs: [...papers.values(), ...letters].join("\n\n"), ...(seen ? { seen: { check: seen.check, unchecked: seen.unchecked } } : {}), reply: { ...reply, text, ...(send && letters.length ? { send } : {}), ...(forms.length ? { forms } : {}), ...(asks.length ? { asks } : {}), usd: reply.usd + usd, steps: [...reply.steps, "case-file", "chat-road", ...steps, ...(papers.size ? ["papers"] : [])], timing: { ...reply.timing, tools: reply.timing?.tools ?? [], ms }, state: { ...reply.state, point, matter: undefined, chat: cleanChat({ ...(court ? { court } : {}), messages: chat, seen: reply.state.messages.length }) } } };
}
