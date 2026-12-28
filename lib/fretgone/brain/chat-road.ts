// 网页上的主路（jimmy 2026-12-28）：一个 AI，整段来往每回都带给它（他说的、它说的、查到的、信最后改定的样子），跟 app/(chat)/api/chat/route.ts 同一套做法，AI SDK 一轮轮叫工具。
// 原来那条路（case-file.ts）每回都换一个新的 AI，只递给它一份卷宗，它自己说过什么都不在里面，不算对话。
// 它说的话、写的信原样给他（jimmy 2026-12-28：挑可疑、交回去改那一步整个拿掉）：后面没有别的步骤再看、再动它的字。
// 信框、替他寄、存底稿照旧在 app/api/open/brain/route.ts。
// 网页和邮件都走这里，记录是同一种（chat-state.ts）。短信不走。FRETGONE_CHAT_ROAD=0：两样都退回卷宗那条老路，只留这一条退路；退回去、再回来都接得上。
import { generateText, jsonSchema, type ModelMessage, stepCountIs, type StepResult, tool, type ToolSet } from "ai";
import type { BrainReply, BrainState, talk } from "./brain";
import { beyondLetter, beyondOn, HANDS } from "./beyond-letter";
import { type CaseTurn, fileOf, guessedFrom, hearHands, LETTER, LOOKUPS, type Ms, quoted, timed, today, withGuessBox } from "./case-file";
import { noteTool } from "./call-log";
import { chatModel } from "./chat-model";
import { chatOf, cleanChat, isShown, shownCall } from "./chat-state";
import { deskTool, pageDesk } from "./desk";
import { ENGINE_MODEL, plain } from "./engine";
import { fit } from "./fit";
import { gateway } from "./gateway";
import { LETTER_TOOL } from "./hand-in";
import { dated } from "./letter-blanks";
import type { SendAsk } from "./hands/connect";
import { sending } from "./hands/which-letter";
import { stateCode } from "./law-search";
import { whole } from "./letter-boxes";
import type { Guess } from "./levers/clues";
import { sealLetter } from "./own-letter";
import { ANSWERED, GOAL, ONE_POINT, ownCameIn } from "./own-words";
import { pageParts } from "./page-parts";
import { heardFrom } from "./web-path";
import { LOOK, photosFor } from "@/lib/fretgone/violation/photo-look";
import { scrub } from "@/workers/gmail/brain.mjs";
import { talkIn } from "@/workers/gmail/talk-language.mjs";

export const chatRoadOn = () => process.env.FRETGONE_CHAT_ROAD !== "0";
const STEPS = 20;
/** 查到这么久就只许写信和说话；过了这么久没答上就不再问第二次。整个请求只有 300 秒。 */
const STOP_LOOKING_MS = 150_000, RETRY_BY_MS = 150_000, SPOKEN_BY_MS = 230_000;
/** 查一样东西最多等这么久：数据库或网页卡住时照实说没查到，不让整个回合陪着等（2026-12-28 查法条卡过五分钟）。办事的不掐，免得办成了却以为没办。 */
const LOOK_MOST_MS = 75_000;

type Options = NonNullable<Parameters<typeof talk>[2]> & { guess?: Guess; /** 此刻是不是在出事（urgent.ts）：是，就不等关键点那一问，马上开口。 */ happening?: Promise<boolean> };
type Spec = { type: "function"; function: { name: string; description: string; parameters: unknown } };
type Engine = { tools: Spec[]; use: (name: string, args: Record<string, unknown>) => Promise<unknown>; onText?: (piece: string) => void };
/** 换得掉的几处，考试时用。 */
type Deps = { pages?: typeof pageParts; look?: typeof photosFor; now?: () => number };

/** 来往里查到过的东西。 */
const resultsIn = (list: ModelMessage[]) => list.flatMap((m) => (m.role === "tool" ? m.content : [])).flatMap((p) => (p.type === "tool-result" && p.output.type === "text" && !isShown(p.output.value) ? [p.output.value] : []));
/** 真去办事的那几样（open_claim 名字像查东西，也是办事）。 */
const acts = (name: string) => name !== "write_letter" && (!LOOKUPS.test(name) || name === "open_claim");
/** 查东西的，到点就不等了。 */
export const inTime = <T>(name: string, work: Promise<T>, most = LOOK_MOST_MS): Promise<T | { error: string }> => {
  if (acts(name)) return work;
  let timer: ReturnType<typeof setTimeout> | undefined;
  return Promise.race([work, new Promise<{ error: string }>((go) => { timer = setTimeout(() => go({ error: "that took too long, nothing came back" }), most); })]).finally(() => clearTimeout(timer));
};
/** 网页或邮件的一回合：以前的来往加上这一句 → 回话（信标好头尾）和新的来往。没答成返回空回话，由外面照旧直接回答。 */
export async function chatTurn(run: typeof talk, before: BrainState | undefined, said: string, came: string, options: Options, call: typeof gateway = gateway, about = options.background, { pages = pageParts, look = photosFor, now = Date.now }: Deps = {}): Promise<CaseTurn> {
  const began = now(), ms: Ms = {}, steps: string[] = [];
  const file = fileOf(before), past = chatOf(before), first = !past.length, own = [...ownCameIn(file), ...(came.startsWith(ANSWERED) ? [] : [came])].join("\n\n");
  const mail = sending(past), hand = hearHands(file?.court, options.guess, own), zh = talkIn([...ownCameIn(file), ...(came.startsWith(ANSWERED) ? [] : [came])]) === "zh";
  // 以前跟他说过什么从来往里看：邮件每封单独来，会话是空的，只看会话会把问过的又问一遍。
  const shown: BrainState = { ...(before ?? { drafts: [] }), messages: past.flatMap((m) => (m.role === "tool" || m.role === "system" ? [] : [{ role: m.role, content: typeof m.content === "string" ? m.content : m.content.flatMap((p) => (p.type === "text" ? [p.text] : [])).join("\n") }])) };
  // 以前查到的、卷宗。以前写的信不算。
  const known = [...(file ? [file.point, ...file.entries.filter((e) => !e.startsWith(LETTER))] : []), ...resultsIn(past)];
  let usd = 0, asks: string[] = [], send: SendAsk | undefined, chat = past, facts: string[] = [], letters: string[] = [], retried = false, answered = false;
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

    const list = [...a.tools.filter((t) => t.function.name !== "write_letter"), deskTool(LETTER_TOOL), deskTool({ type: "function", function: { name: "change_letter", description: "", parameters: {} } })].map((t) => withGuessBox(t, options.guess));
    const tools: ToolSet = Object.fromEntries(list.map(({ function: f }) => [f.name, tool({
      description: f.description, inputSchema: jsonSchema<Record<string, unknown>>(f.parameters as object),
      execute: (args, { toolCallId }) => noteTool(f.name, args, async () => {
        // 漏填了必填的格子：照实告诉它，让它自己补上再叫。
        const empty = ((f.parameters as { required?: string[] }).required ?? []).filter((k) => args[k] === undefined || args[k] === null || !String(args[k]).trim());
        if (empty.length) return JSON.stringify({ error: `not run: ${empty.join(", ")} was empty` });
        if (f.name === "write_letter") { options.onStep?.("writing"); return mail.wrote(toolCallId, args); }
        if (f.name === "change_letter") { options.onStep?.("writing"); return mail.changed(toolCallId, args); }
        const out = await timed(ms, `tool:${f.name}`, inTime(f.name, f.name === "open_page" ? openPage(args) : use(f.name, args))).catch(() => ({ error: "that did not work" }));
        const got = f.name === "send_letter" ? await mail.send(args, out, hand.got.ready) : out;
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
      const got = await pageDesk(call, page, url, wanted, own);
      usd += got.usd;
      steps.push(got.step);
      return got.out;
    };

    // 每一轮说的话都边写边给他看，中间空一行；答完页面换成定稿（brain-chat.tsx）。
    let heard = false, fresh = false;
    const since = () => now() - began;
    const model = chatModel({ call, images, spent: (x) => { usd += x; }, timeout: () => Math.min(90_000, Math.max(15_000, SPOKEN_BY_MS - since())), again: () => { if (since() > RETRY_BY_MS) return false; retried = true; return true; }, onText: a.onText && ((piece) => { if (fresh && heard) a.onText?.("\n\n"); fresh = false; heard = true; a.onText?.(piece); }) });
    const finished: StepResult<ToolSet>[] = [];
    await timed(ms, "chat", generateText({
      model, system: GOAL, messages: [...past, say(aside)], tools, maxRetries: 0,
      // 它不再动工具、开口说完了才算完。到点了桌上的信就照当时的样子给他。
      stopWhen: [stepCountIs(STEPS), () => since() > SPOKEN_BY_MS],
      // 时间或次数快到头：只留写信这一样。工具单不能空着，来往里有工具记录时接口会拒收。
      prepareStep: ({ stepNumber }) => { fresh = true; return stepNumber >= STEPS - 2 || since() > STOP_LOOKING_MS ? { activeTools: ["write_letter", "change_letter"] } : {}; },
      onStepFinish: (s) => { finished.push(s); if (s.toolCalls.some((c) => LOOKUPS.test(c.toolName))) options.onStep?.("writing"); },
    })).catch((e) => {
      // 信已经写好、后面那一问才断的：用已经有的，不整回合重来。
      if (!finished.length || !mail.drafts().length) throw e;
      console.warn("chat road cut short", e instanceof Error ? e.message.slice(0, 200) : "unknown");
    });
    // 收下的信：同一封写了两遍的只留后写的，写信的日子填上，别的一个字不动。
    const back = finished.at(-1)!.response.messages as ModelMessage[], results = finished.flatMap((s) => s.toolResults), day = new Date(began);
    const mine = mail.drafts().map((x) => ({ ...x, text: dated(x.text, day), subject: dated(x.subject, day) }));
    // 每一轮说的都算：边查边说的那句常常就是回答，丢了他就看着字没了。
    const spoken = finished.map((s) => plain(s.text).trim()).filter(Boolean).join("\n\n");
    send = mail.asks();
    a.onText?.("\n\n");

    if (!spoken && !mine.length && !hand.got.ready && !send) throw new Error("the turn ended without a word");

    facts = resultsIn(back).map((x) => x.slice(0, 400));
    // 这几只手它自己都有：要不要用由它定，不再另找一个知道得更少的来推（2026-12-28：只说几位证人，却问每一户的门牌）。
    const holds = HANDS.every((h) => a.tools.some((t) => t.function.name === h.id));
    const more = beyondOn() && !holds && !options.notice && !options.inbound ? await timed(ms, "beyond", beyondLetter({ point, facts, letter: mine.map(whole).join("\n\n"), zh, wrote: said, earlier: ownCameIn(file), byMail: options.channel === "email", had: hand.had(shown), canRemind: (!mine.length || Boolean(send)) && a.tools.some((x) => x.function.name === "set_reminder") && !results.some((x) => x.toolName === "set_reminder"), today: new Date(began).toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" }), use: a.use, call }).catch(() => ({ lines: [], asks: [], usd: 0 }))) : { lines: [] as string[], asks: [] as string[], usd: 0 };
    usd += more.usd;
    asks = more.asks ?? [];
    // 每轮说的话合在最后那一条里；被后写的顶掉的信不留：下一回它看到的就是他看到的。
    const kept = back.flatMap((m): ModelMessage[] => {
      const inPlay = (x: { toolName: string }) => x.toolName === "write_letter" || x.toolName === "change_letter";
      if (m.role === "tool") { const content = m.content.filter((p) => p.type !== "tool-result" || !inPlay(p)); return content.length ? [{ ...m, content }] : []; }
      const calls = m.role !== "assistant" || typeof m.content === "string" ? [] : m.content.filter((p) => p.type === "tool-call" && !inPlay(p));
      return calls.length ? [{ role: "assistant", content: calls }] : [];
    });
    if (mine.length) kept.push(
      { role: "assistant", content: mine.map((x) => ({ type: "tool-call" as const, toolCallId: x.id, toolName: "write_letter", input: { to: x.to, subject: x.subject, text: x.text } })) },
      { role: "tool", content: mine.map((x) => ({ type: "tool-result" as const, toolCallId: x.id, toolName: "write_letter", output: { type: "text" as const, value: shownCall } })) },
    );

    letters = mine.map(whole);
    const sealed = letters.map((x) => sealLetter(x));
    // 照表出的信一个字不动，自己占信框。
    if (hand.got.ready) { letters.push(hand.got.ready); sealed.push(sealLetter(hand.got.ready)); }
    // 他叫我们寄的是以前写的：原样摆回信框，放在这一回的信后面。他在框里改过的就是他改的那封。
    for (const x of mail.again()) { letters.push(whole(x)); sealed.push(sealLetter(whole(x))); }

    spokenNow = spoken;
    const [formsSaid, ...lines] = hand.lines({ zh, letter: sealed.length > 0, before: shown, channel: options.channel });
    chat = [...past, say([]), ...kept, ...(spoken ? [{ role: "assistant" as const, content: [{ type: "text" as const, text: spoken }] }] : [])];
    answered = true;
    return { text: [formsSaid, spoken, ...lines, ...more.lines, ...sealed].filter(Boolean).join("\n\n"), usd: 0, timing: { tools: [] } };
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
  return { usd, ...again, spoken: spokenNow, asIs: [...papers.values(), ...letters].join("\n\n"), final: true, reply: { ...reply, text, ...(send && letters.length ? { send } : {}), ...(forms.length ? { forms } : {}), ...(asks.length ? { asks } : {}), usd: reply.usd + usd, steps: [...reply.steps, "case-file", "chat-road", ...steps, ...(papers.size ? ["papers"] : [])], timing: { ...reply.timing, tools: reply.timing?.tools ?? [], ms }, state: { ...reply.state, point, matter: undefined, chat: cleanChat({ ...(court ? { court } : {}), messages: chat, seen: reply.state.messages.length }) } } };
}
