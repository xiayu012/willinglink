// 网页上的主路（jimmy 2026-12-28）：一个 AI，整段来往每回都带给它（他说的、它说的、查到的、信最后改定的样子），跟 app/(chat)/api/chat/route.ts 同一套做法，AI SDK 一轮轮叫工具。
// 原来那条路（case-file.ts）每回都换一个新的 AI，只递给它一份卷宗，它自己说过什么都不在里面，不算对话。
// 出口（把关、信框、替他寄、存底稿）照旧在 app/api/open/brain/route.ts；这里只管想、查、说、把信改定。
// 网页和邮件都走这里，记录是同一种（chat-state.ts）。短信不走。FRETGONE_CHAT_ROAD=0：两样都退回卷宗那条老路，只留这一条退路；退回去、再回来都接得上。
import { generateText, jsonSchema, type ModelMessage, stepCountIs, type StepResult, tool, type ToolSet } from "ai";
import type { BrainReply, BrainState, talk } from "./brain";
import { beyondLetter, beyondOn, HANDS } from "./beyond-letter";
import { asOf, type CaseTurn, corrected, fileOf, hearHands, LOOKUPS, type Ms, guessedFrom, proofread, quoted, timed, today, unheard, withGuessBox } from "./case-file";
import { noteTool } from "./call-log";
import { chatModel } from "./chat-model";
import { chatOf, cleanChat, earlierLetters, shownCall } from "./chat-state";
import { deskTool, pageDesk } from "./desk";
import { ENGINE_MODEL, notAgain, plain } from "./engine";
import { fit } from "./fit";
import { gateway } from "./gateway";
import { LETTER_TOOL } from "./hand-in";
import { missingLetter } from "./letter-watch";
import type { SendAsk } from "./hands/connect";
import { stateCode } from "./law-search";
import type { Guess } from "./levers/clues";
import { ownLetter, sealLetter } from "./own-letter";
import { ANSWERED, GOAL, ONE_POINT, ownCameIn } from "./own-words";
import { pageParts } from "./page-parts";
import type { Settle, Settled } from "./settle-letter";
import { heardFrom, removedNote, saidWhen } from "./web-path";
import { LOOK, photosFor } from "@/lib/fretgone/violation/photo-look";
import { scrub } from "@/workers/gmail/brain.mjs";
import { talkIn } from "@/workers/gmail/talk-language.mjs";

export const chatRoadOn = () => process.env.FRETGONE_CHAT_ROAD !== "0";
const STEPS = 10;
/** 查到这么久就只许写信和说话；过了这么久没答上就不再问第二次。整个请求只有 300 秒。 */
const STOP_LOOKING_MS = 110_000, RETRY_BY_MS = 150_000, SPOKEN_BY_MS = 200_000;

type Options = NonNullable<Parameters<typeof talk>[2]> & { settle?: Settle; guess?: Guess; /** 此刻是不是在出事（urgent.ts）：是，就不等关键点那一问，马上开口。 */ urgent?: unknown; happening?: Promise<boolean> };
type Spec = { type: "function"; function: { name: string; description: string; parameters: unknown } };
type Engine = { tools: Spec[]; use: (name: string, args: Record<string, unknown>) => Promise<unknown>; onText?: (piece: string) => void; original?: () => string };
/** 换得掉的几处，考试时用。 */
type Deps = { pages?: typeof pageParts; look?: typeof photosFor; now?: () => number };

/** 来往里查到过的东西和写过的信：核信时认得“以前查到过”。 */
const resultsIn = (list: ModelMessage[]) => list.flatMap((m) => (m.role === "tool" ? m.content : [])).flatMap((p) => (p.type === "tool-result" && p.output.type === "text" && p.output.value !== shownCall ? [p.output.value] : []));
const written = (list: ModelMessage[]) => list.flatMap((m) => (m.role === "assistant" && typeof m.content !== "string" ? m.content : [])).flatMap((p) => (p.type === "tool-call" && p.toolName === "write_letter" ? [{ id: p.toolCallId, ...(p.input as { to?: string; subject?: string; text?: string }) }] : []));
const whole = (x: { subject?: string; text?: string }) => `Subject: ${String(x.subject ?? "").replace(/\s+/g, " ").trim().slice(0, 200)}\n\n${String(x.text ?? "").trim().replace(/^\s*subject:[^\n]*\n+/i, "").slice(0, 8000)}`;
/** 判断模型爱把请求和称呼也当成“他没说过”：这几种开头的不删。 */
const ASKS = /^\W*(?:please|dear|to the|thank)\b/i;
/** 一封信最多删这么多句。校信的已经整封看过、没说有错，判断模型却说一大片都是编的，多半是它看错了（2026-12-28 斧头案：他用中文说过的六句全被删掉，
 *  只剩一个没有下文的“请停止以下行为：”）：一句不删，照旧列出来请他核对。 */
const MOST_CUT = 2;

const lead = (l: string) => /[:：]\s*$/.test(l);
/** 原来底下有东西、现在什么都没了的领头（“…the following:”），整行去掉。 */
function noBareLead(before: string, after: string): string {
  const under = (list: string[], i: number) => list.slice(i + 1).find((l) => l.trim()) ?? "", was = before.split("\n"), now = after.split("\n");
  return now.filter((l, i) => { const at = lead(l) ? was.indexOf(l) : -1; return at < 0 || !/^[ \t]*(?:[-•*]|\d{1,2}[.)])/.test(under(was, at)) || /^[ \t]*(?:[-•*]|\d{1,2}[.)])/.test(under(now, i)); }).join("\n").replace(/\n{3,}/g, "\n\n");
}

/** 一封信改定：校一遍，过把关、填空，他没说过的句子拿掉（拿掉了什么告诉他）。开口之前就做完，来往里存的也是这一封。 */
async function settled(letter: string, { facts, own, earlier, call, settle, original, zh }: { facts: string[]; own: string; /** 以前写过的信。 */ earlier: string; call: typeof gateway; settle?: Settle; original?: () => string; zh: boolean }): Promise<Settled> {
  const p = await proofread(letter, facts, own, call, earlier), clean = unheard(p.letter) || p.letter;
  const s = settle ? await settle(clean, original) : { letter: clean, note: "", usd: 0 };
  // 把关拿掉的（没读过的条文、他没有的证据）不放回去；底下全拿光了的那句领头也跟着去掉。
  const got: Settled = { check: [], removed: [], unchecked: false, steps: [], ...s, letter: noBareLead(clean, s.letter), usd: p.usd + s.usd };
  if (p.letter !== letter) got.steps = [...got.steps, "letter-fixed"];
  const lies = got.check.filter((x) => !ASKS.test(x));
  if (!lies.length || lies.length > MOST_CUT) return got;
  const had = new Set(got.letter.split("\n"));
  // 段首那句拿掉以后，后面那句不留半个空格。
  const without = corrected(got.letter, lies.map((sentence) => ({ sentence, instead: "" })), own).split("\n").map((l) => (had.has(l) ? l : l.trimStart())).join("\n");
  // 删完认不出是一封信的，宁可留着原句、列出来请他核对。
  if (without === got.letter || !ownLetter(sealLetter(without))) return got;
  const gone = lies.filter((x) => !without.includes(x));
  return { ...got, letter: without, check: got.check.filter((x) => !gone.includes(x)), removed: [...got.removed, ...gone], note: [got.note, removedNote(gone, zh)].filter(Boolean).join("\n\n"), steps: [...got.steps, `letter-honest:${gone.length}`] };
}

/** 网页或邮件的一回合：以前的来往加上这一句 → 回话（信标好头尾）和新的来往。没答成返回空回话，由外面照旧直接回答。 */
export async function chatTurn(run: typeof talk, before: BrainState | undefined, said: string, came: string, options: Options, call: typeof gateway = gateway, about = options.background, { pages = pageParts, look = photosFor, now = Date.now }: Deps = {}): Promise<CaseTurn> {
  const began = now(), ms: Ms = {}, steps: string[] = [];
  const file = fileOf(before), past = chatOf(before), first = !past.length, own = [...ownCameIn(file), ...(came.startsWith(ANSWERED) ? [] : [came])].join("\n\n");
  const hand = hearHands(file?.court, options.guess, own), zh = talkIn([...ownCameIn(file), ...(came.startsWith(ANSWERED) ? [] : [came])]) === "zh";
  // 以前跟他说过什么从来往里看：邮件每封单独来，会话是空的，只看会话会把问过的又问一遍。
  const shown: BrainState = { ...(before ?? { drafts: [] }), messages: past.flatMap((m) => (m.role === "tool" || m.role === "system" ? [] : [{ role: m.role, content: typeof m.content === "string" ? m.content : m.content.flatMap((p) => (p.type === "text" ? [p.text] : [])).join("\n") }])) };
  // 核条号、核信时算读过的：以前查到的、写过的信、卷宗。
  const known = [...(file ? [file.point, ...file.entries] : []), ...resultsIn(past), ...written(past).map((x) => `Letter written for them\n${whole(x)}`)];
  let usd = 0, asks: string[] = [], send: SendAsk | undefined, last: Settled | undefined, chat = past, facts: string[] = [], letters: string[] = [], retried = false, answered = false;
  let point = before?.point ?? file?.point ?? "", spokenNow = "";
  const engine = async (a: Engine) => {
    const use = hand.through(a.use);
    const images = await look(came).catch((): string[] => []);
    // 头一句先让一个一次性的小 AI 看关键点，只有用户原话和一句问话。往后都在来往里，不再问。没看成就不带那一行。
    if (first) {
      const ask = timed(ms, "point", call({ why: "point", system: "", note: "", messages: [{ role: "user", content: `${quoted(came)}\n\n${ONE_POINT}` }], tools: [], model: ENGINE_MODEL, effort: "high", timeout: 60_000, maxTokens: 4000 }).catch(() => null)).then((seen) => {
        usd += seen?.usd ?? 0;
        point = String(seen?.message.content ?? "").trim().slice(0, 1500);
      });
      await (options.happening ? Promise.race([ask, options.happening.then((now) => (now ? undefined : ask))]) : ask);
    }
    // 这件事以外我们手里已有的（他在别处说过的、在办的事、邮件往来）：每回现给，只给这一回看，不记进来往，免得越滚越长。
    const aside = ([["From before, not part of this matter:", options.status], ["What we already had about them:", about]] as const).flatMap(([label, text]) => (text ? [`${label}\n${quoted(text)}`] : []));
    const where = guessedFrom(options.guess);
    const facts0 = [today(began).trim(), ...(first && where ? [where] : [])].join("\n");
    const say = (extra: string[]): ModelMessage => ({ role: "user", content: [facts0, ...extra, came, ...(images.length ? [LOOK] : []), ...(first && point ? [`What it turns on: ${point}`] : [])].join("\n\n") });

    const list = [...a.tools.filter((t) => t.function.name !== "write_letter"), deskTool(LETTER_TOOL)].map((t) => withGuessBox(t, options.guess));
    const tools: ToolSet = Object.fromEntries(list.map(({ function: f }) => [f.name, tool({
      description: f.description, inputSchema: jsonSchema<Record<string, unknown>>(f.parameters as object),
      execute: (args) => noteTool(f.name, args, async () => {
        // 漏填了必填的格子：照实告诉它，让它自己补上再叫。
        const empty = ((f.parameters as { required?: string[] }).required ?? []).filter((k) => args[k] === undefined || args[k] === null || !String(args[k]).trim());
        if (empty.length) return JSON.stringify({ error: `not run: ${empty.join(", ")} was empty` });
        if (f.name === "write_letter") { options.onStep?.("writing"); return shownCall; }
        const out = await timed(ms, `tool:${f.name}`, f.name === "open_page" ? openPage(args) : use(f.name, args)).catch(() => ({ error: "that did not work" }));
        if (f.name === "send_letter") send = (out as { ready?: SendAsk } | undefined)?.ready ?? send;
        return fit(out, stateCode(String(args.state ?? "")));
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

    // 每一轮说的话都边写边给他看，中间空一行；答完页面换成定稿（brain-chat.tsx）。
    let heard = false, fresh = false;
    const asking = { call, images, spent: (x: number) => { usd += x; }, timeout: () => Math.min(90_000, Math.max(15_000, SPOKEN_BY_MS - (now() - began))) };
    const model = chatModel({ ...asking, again: () => { if (now() - began > RETRY_BY_MS) return false; retried = true; return true; }, onText: a.onText && ((piece) => { if (fresh && heard) a.onText?.("\n\n"); fresh = false; heard = true; a.onText?.(piece); }) });
    const finished: StepResult<ToolSet>[] = [];
    await timed(ms, "chat", generateText({
      model, system: GOAL, messages: [...past, say(aside)], tools, maxRetries: 0,
      // 话说了、信也写好了就停：再叫它开一次口，它会把说过的又说一遍（2026-12-28 斧头案）。
      stopWhen: [stepCountIs(STEPS), ({ steps: all }) => { const s = all.at(-1); return Boolean(s?.text.trim() && s.toolCalls.length && s.toolCalls.every((c) => c.toolName === "write_letter") && s.toolResults.every((x) => x.output === shownCall)); }],
      // 时间或次数快到头：只留写信这一样。工具单不能空着，来往里有工具记录时接口会拒收。
      prepareStep: ({ stepNumber }) => { fresh = true; return stepNumber >= STEPS - 2 || now() - began > STOP_LOOKING_MS ? { activeTools: ["write_letter"] } : {}; },
      onStepFinish: (s) => { finished.push(s); if (s.toolCalls.some((c) => LOOKUPS.test(c.toolName))) options.onStep?.("writing"); },
    })).catch((e) => {
      // 信已经写好、后面那一问才断的：用已经有的，不整回合重来。
      if (!finished.some((s) => s.toolResults.some((x) => x.output === shownCall))) throw e;
      console.warn("chat road cut short", e instanceof Error ? e.message.slice(0, 200) : "unknown");
    });
    // 同一个主题写了两遍的，只留后写的那封。
    const back = finished.at(-1)!.response.messages as ModelMessage[], done = new Set(finished.flatMap((s) => s.toolResults).filter((x) => x.toolName === "write_letter" && x.output === shownCall).map((x) => x.toolCallId));
    const mine = written(back).filter((x) => done.has(x.id)), keep = mine.filter((x, i) => !mine.slice(i + 1).some((y) => y.subject === x.subject && y.to === x.to));
    const dropped = new Set(mine.filter((x) => !keep.includes(x)).map((x) => x.id));
    const kept = back.map((m) => (m.role === "assistant" && typeof m.content !== "string" ? { ...m, content: m.content.filter((p) => p.type !== "tool-call" || !dropped.has(p.toolCallId)) } : m)) as ModelMessage[];
    // 还在查的时候说的不算回答（“我再查一下”“先把文件发我”）：只要没去查东西的那几轮说的；一轮都没有，就用最后说的那句。换几个词又说一遍的整段只留头一遍。
    const answers = finished.filter((s) => !s.toolCalls.some((c) => LOOKUPS.test(c.toolName)) && s.text.trim()), heardLast = finished.findLast((s) => s.text.trim());
    const spoken = (answers.length ? answers : heardLast ? [heardLast] : []).map((s) => plain(s.text).trim()).filter(Boolean).reduce((all, x) => [all, notAgain(x, all)].filter(Boolean).join("\n\n"), "");
    spokenNow = spoken;
    // 话里叫他去寄一封、信却没交出来：补写一封，往下和别的信一样改定。太晚了就不补。
    if (!keep.length && !hand.got.ready && !send && now() - began < RETRY_BY_MS) {
      const earlier = [about, ...shown.messages.map((m) => m.content), ...written(past).map((x) => `Letter to ${x.to}\n${whole(x)}`), ...hand.got.papers.values(), came.slice(0, 6000)].filter(Boolean).join("\n\n");
      const got = await timed(ms, "letter-watch", missingLetter({ reply: spoken, earlier, messages: [...past, say(aside), ...kept], system: GOAL, model: chatModel({ ...asking, why: "letter-watch", again: () => false }), tool: tools.write_letter, ok: shownCall }));
      usd += got.usd;
      kept.push(...got.messages);
      keep.push(...written(got.messages));
      if (got.messages.length) steps.push("letter-watch");
    }
    facts = resultsIn(kept).map((x) => x.slice(0, 400));
    a.onText?.("\n\n");

    // 信先改定，回话才算数。几封同时改；手不在时挑功能也同时做，不多等。
    const evidence = [...resultsIn(past), ...resultsIn(kept)].slice(-20).map((x) => x.slice(0, 2000));
    const so = asOf(before, said), words = saidWhen(so, [came], new Date(began)).slice(-16_000), earlier = earlierLetters(so);
    // 这几只手它自己都有：要不要用由它定，不再另找一个知道得更少的来推（2026-12-28：只说几位证人，却问每一户的门牌）。
    const holds = HANDS.every((h) => a.tools.some((t) => t.function.name === h.id));
    const [fixed, more] = await Promise.all([
      timed(ms, "settle", Promise.all(keep.map((x) => settled(whole(x), { facts: evidence, own: words, earlier, call, settle: options.settle, original: a.original, zh })))),
      beyondOn() && !holds && !options.notice && !options.inbound ? timed(ms, "beyond", beyondLetter({ point, facts, letter: keep.map(whole).join("\n\n"), zh, wrote: said, earlier: ownCameIn(file), byMail: options.channel === "email", had: hand.had(shown), canRemind: (!keep.length || Boolean(send)) && a.tools.some((x) => x.function.name === "set_reminder") && !finished.some((s) => s.toolCalls.some((c) => c.toolName === "set_reminder")), today: new Date(began).toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" }), use: a.use, call }).catch(() => ({ lines: [], asks: [], usd: 0 }))) : { lines: [] as string[], asks: [] as string[], usd: 0 },
    ]);
    usd += more.usd + fixed.reduce((n, x) => n + x.usd, 0);
    asks = more.asks ?? [];
    letters = fixed.map((x) => x.letter);
    const sealed = fixed.map((x, i) => sealLetter(x.letter, String(keep[i].to ?? "")));
    // 照表出的信一个字不动，自己占信框。
    if (hand.got.ready) { letters.push(hand.got.ready); sealed.push(sealLetter(hand.got.ready)); }
    // 他叫我们寄，这一回又没另写信：寄的是来往里最后那封，原样摆回信框。
    const old = written(past).at(-1);
    if (send && !sealed.length && old) { letters.push(whole(old)); sealed.push(sealLetter(whole(old), old.to)); }
    if (fixed.length && !hand.got.ready) last = { ...fixed.at(-1)!, usd: 0, check: fixed.flatMap((x) => x.check), removed: fixed.flatMap((x) => x.removed), unchecked: fixed.some((x) => x.unchecked), steps: fixed.flatMap((x) => x.steps) };

    if (!spoken && !sealed.length) throw new Error("the turn ended without a word");
    const [formsSaid, ...lines] = hand.lines({ zh, letter: sealed.length > 0, before: shown, channel: options.channel });
    chat = [...past, say([]), ...kept];
    answered = true;
    return { text: [formsSaid, spoken, ...lines, ...more.lines, ...fixed.map((x) => x.note), ...sealed].filter(Boolean).join("\n\n"), usd: 0, timing: { tools: [] } };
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
  return { usd, ...again, spoken: spokenNow, asIs: [...papers.values(), ...letters].join("\n\n"), ...(last ? { settled: last } : {}), reply: { ...reply, text, ...(send && letters.length ? { send } : {}), ...(forms.length ? { forms } : {}), ...(asks.length ? { asks } : {}), usd: reply.usd + usd, steps: [...reply.steps, "case-file", "chat-road", ...steps, ...(papers.size ? ["papers"] : [])], timing: { ...reply.timing, tools: reply.timing?.tools ?? [], ms }, state: { ...reply.state, point, matter: undefined, chat: cleanChat({ ...(court ? { court } : {}), messages: chat, seen: reply.state.messages.length }) } } };
}
