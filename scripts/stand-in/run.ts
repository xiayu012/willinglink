// 用真的网站代码跑一回合，问模型那一下不花网关的钱。用法见 README.md。
//   npx tsx scripts/stand-in/run.ts --text-file case.txt --out /tmp/run1 [--answer mail|cli] [--state prev/state.json] [--region IA] [--levers true] [--law law.json] [--freeze steps.json]
import { ANSWER_THEM, CARRY_OUT, BELOW_WORDS, DOOR_ASK, ONE_POINT, SETTLE_IT, WHAT_NEXT, WHAT_NOW } from "../../lib/fretgone/brain/own-words";
import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { byCli, byMail, byTalk, endTalk, requestPage, searchCli, standIn, type Answer, type Asked } from "./model";

const require_ = createRequire(__filename);
const gate = require_("./gate.cjs") as { refuse: (what: string) => void; refused: string[]; allow: (host: string) => void; gateSockets: () => void; pageUrl: (url: string) => URL | undefined; carriesKey: (h?: HeadersInit) => boolean; onRefuse: (f: (x: string) => void) => void };
const arg = (name: string) => { const at = process.argv.indexOf(`--${name}`); return at >= 0 ? process.argv[at + 1] : undefined; };

/** 发信、短信、付款、连库这些一律不许出去：相关钥匙从环境里拿掉（真拦的是 gate.cjs，这是第二道）。 */
export function disarm(env: NodeJS.ProcessEnv) {
  for (const k of Object.keys(env)) if (/GOOGLE|GMAIL|TWILIO|TELNYX|LOB_|STRIPE|BLOB|RESEND|AGENTMAIL|TELEGRAM|POSTGRES|DATABASE|POSTS_DB|^PG|NEON|VERCEL|CRON_SECRET|AUTH_SECRET|FEATURE_PIPELINE|GITHUB|FRETGONE_(?:ENGINE|BRAIN|CHAT)_MODEL/.test(k)) delete env[k];
}

/** 没钥匙这几只手会当场说“发不出去”，跟线上不一样。给假的：走到闸前拦下，回它一个“办成了”。 */
export const PRETEND = { GOOGLE_GMAIL_CLIENT_ID: "stand-in", GOOGLE_GMAIL_CLIENT_SECRET: "stand-in", GOOGLE_GMAIL_REFRESH_TOKEN: "stand-in", FRETGONE_MATTER_SECRET: "stand-in", FEATURE_PIPELINE_SECRET: "stand-in" };

/** 访客号跟真的一样：一段对话一个，跟着 state.json 走（旁边的 visitor.txt）。 */
export function visitorFor(state?: string): string {
  const kept = state && join(dirname(resolve(state)), "visitor.txt");
  return kept && existsSync(kept) ? readFileSync(kept, "utf8").trim() : randomUUID();
}

export function fakeFetch({ real, answer, key, log }: { real: typeof fetch; answer: (q: Asked, kind: "chat" | "decide") => Promise<Answer>; key?: string; log: (x: string) => void }): typeof fetch {
  const json = (x: unknown, status = 200) => new Response(JSON.stringify(x), { status, headers: { "content-type": "application/json" } });
  return (async (input: Parameters<typeof fetch>[0], init?: RequestInit) => {
    const url = String(input instanceof Request ? input.url : input);
    const method = init?.method ?? (input instanceof Request ? input.method : "GET");
    if (url.startsWith("https://ai-gateway.vercel.sh/")) {
      const body = JSON.parse(String(init?.body ?? "{}")) as Asked & { stream?: boolean; input?: unknown };
      if (url.endsWith("/embeddings")) {
        // 一分钱不花（jimmy 2026-12-28）：不碰网关，查法条、查样本改按词查。
        if (!key && process.env.STAND_IN_NO_GATEWAY === "1") return json({ error: "no embeddings in the stand-in" }, 503);
        // 本机那份库没有向量：查法条、查样本的向量当场失败，网站自己改按词查（law-search.ts wordsOnly）。别处的向量照旧按词面算。
        if (!key && process.env.STAND_IN_PG && /law-search/.test(new Error().stack ?? "")) return json({ error: "no embeddings in the stand-in" }, 503);
        const texts = ([] as string[]).concat(body.input as never);
        if (key) log(`gateway embeddings ${texts.length}`);
        if (key) return real(url, { ...init, headers: { ...(init?.headers as Record<string, string>), authorization: `Bearer ${key}` } });
        return json({ data: texts.map((t) => ({ embedding: require_("./words.cjs").vector(t) })) });
      }
      if (url.endsWith("/decisions")) {
        const got = await answer(body, "decide");
        return json({ answers: (got.decisions ?? []).map((p, i) => ({ name: `s${i}`, probability: p })), provider_metadata: { gateway: { cost: "0" } } });
      }
      if (url.endsWith("/chat/completions")) {
        // 联网搜索也由答题的 Claude 去搜（命令行那种开着它自己的 WebSearch，model.ts），不花网关的钱；关着（STAND_IN_NO_WEB）就照实说搜不了。
        if (process.env.STAND_IN_NO_WEB && /sonar|perplexity/.test(body.model)) return json({ error: "no web search in the stand-in" }, 503);
        const got = await answer(body, "chat");
        const calls = (got.tool_calls ?? []).map((c, i) => ({ index: i, id: `call_${Math.random().toString(36).slice(2, 10)}`, type: "function", function: { name: c.name, arguments: typeof c.arguments === "string" ? c.arguments : JSON.stringify(c.arguments ?? {}) } }));
        const finish = calls.length ? "tool_calls" : "stop", usage = { cost: 0, prompt_tokens: 0, completion_tokens: 0 };
        if (!body.stream) return json({ choices: [{ message: { role: "assistant", content: got.content ?? null, ...(calls.length ? { tool_calls: calls } : {}) }, finish_reason: finish }], usage });
        const chunk = (x: unknown) => `data: ${JSON.stringify(x)}\n\n`;
        return new Response(chunk({ choices: [{ delta: { content: got.content ?? "", ...(calls.length ? { tool_calls: calls } : {}) }, finish_reason: finish }] }) + chunk({ choices: [], usage }) + "data: [DONE]\n\n", { headers: { "content-type": "text/event-stream" } });
      }
      gate.refuse(`${method} ai-gateway.vercel.sh`);
      return json({ error: "not in the stand-in" }, 503);
    }
    const host = URL.canParse(url) ? new URL(url).hostname : "bad address";
    // 给人发信：不发，回一个跟 Gmail 一样的“收下了”，AI 看到的就和线上一样。
    if (method === "POST" && url === "https://gmail.googleapis.com/gmail/v1/users/me/messages/send") { gate.refuse(`send ${host}`); return json({ id: `standin${randomUUID()}`, threadId: `standin${randomUUID()}` }); }
    // 读网页（open_page，lib/fretgone/brain/pages.ts）是唯一放行的，只许 GET、不带钥匙、不是我们自己的或别家办事的主机。
    const page = method === "GET" && !gate.carriesKey(init?.headers) && /brain[\\/]pages\.ts/.test(new Error().stack ?? "") ? gate.pageUrl(url) : undefined;
    if (!page) { gate.refuse(`${method} ${host}`); return json({ error: "blocked by the stand-in" }, 503); }
    gate.allow(page.hostname);
    // 没打开的也记一笔：网站代码只等 4 秒，慢的网页时好时坏，不记就分不清是网页慢还是被闸拦了。
    return real(input, { ...init, redirect: "manual" }).catch((e) => { log(`page did not open ${host}`); throw e; });
  }) as typeof fetch;
}

/** 谁来答。STAND_IN_HAIKU=1：本该 Sonnet 答的也换 Haiku，只有看关键点那一问仍用 Sonnet。 */
export const answeredBy = (model: string, env: NodeJS.ProcessEnv = process.env, messages?: unknown) => { const as = standIn(model); return as === "sonnet" && env.STAND_IN_HAIKU === "1" && !JSON.stringify(messages ?? "").includes("the one point it all turns on") ? "haiku" : as; };

/** 聊天那条路上的几步：看它这一问末尾那句话认；头一回的说话那一步没有问句，看记录里那个标题认。往后的回合问法不同（WHAT_NEXT、ANSWER_THEM），算同一步。 */
const STEP_ASKS = [["point", ONE_POINT], ["settle", SETTLE_IT], ["decide", WHAT_NOW], ["decide", WHAT_NEXT], ["do", CARRY_OUT], ["tell", ANSWER_THEM]] as const;
export function stepOf(messages: Asked["messages"]): string {
  const last = messages.findLast((m) => m.role === "user")?.content;
  if (typeof last !== "string" && !Array.isArray(last)) return "";
  const text = typeof last === "string" ? last : last.map((p) => String((p as { text?: unknown }).text ?? "")).join("");
  return STEP_ASKS.find(([, ask]) => text.endsWith(ask))?.[0] ?? (text.includes(BELOW_WORDS) ? "tell" : "");
}

/** 照抄：写在里面的那几步不问模型，按它这一步已经答过几次给第几份。照抄任何一步都顺带放过门口（它排在最前面）。 */
export function frozenAnswer(frozen: Record<string, Answer[]> | undefined, q: Asked): Answer | undefined {
  if (!frozen || !q.messages) return undefined;
  if (JSON.stringify(q.messages).includes(JSON.stringify(DOOR_ASK).slice(1, -1))) return { content: '{"ours":true}' };
  const list = frozen[stepOf(q.messages)];
  if (!list?.length) return undefined;
  const after = q.messages.slice(q.messages.findLastIndex((m) => m.role === "user") + 1);
  return list[Math.min(after.filter((m) => m.role === "assistant").length, list.length - 1)];
}

/** 这几类错再跑下去也一样：停，别把排着的活一条条烧掉。 */
export const fatal = (message: string) => /authenticat|not logged in|\/login|api key|oauth|usage limit|rate limit|limit reached|credit balance|余额/i.test(message);

/** 等回答的时间不算进网站代码看的钟，免得它以为查太久了提前收工。 */
function stoppedClock() {
  const real = Date.now.bind(Date);
  let waiting = 0, since = 0, waited = 0;
  Date.now = () => real() - waited - (waiting ? real() - since : 0);
  return async <T>(work: Promise<T>): Promise<T> => {
    if (!waiting++) since = real();
    try { return await work; } finally { if (!--waiting) waited += real() - since; }
  };
}

async function main() {
  const out = resolve(arg("out") ?? "/tmp/stand-in");
  const text = arg("text") ?? (arg("text-file") ? readFileSync(arg("text-file") as string, "utf8") : "");
  if (!text.trim()) throw new Error("need --text or --text-file");
  mkdirSync(out, { recursive: true });
  const how = arg("answer") ?? "mail", began = performance.now(), asked: { model: string; as: string; /** 这一问一共多少字，估花费用。 */ size: number; tools?: string[] }[] = [], notes: string[] = [], errors: string[] = [], calls: { name: string; arguments: unknown }[] = [];
  // 再想一下那一问它原话说了什么（没给访客看的也留着）。
  let second = "";
  // 每一步模型原样答的，存进 steps.json：以后照抄它，或拿来并排看。
  const kept: Record<string, Answer[]> = {};
  const frozen = arg("freeze") ? (JSON.parse(readFileSync(arg("freeze") as string, "utf8")) as Record<string, Answer[]>) : undefined;
  const key = process.env.AI_GATEWAY_API_KEY?.trim();
  // 装过本机法条库（law-db.mjs）的就用它。
  const local = process.env.STAND_IN_PG || (existsSync("/tmp/stand-in-pg.url") ? readFileSync("/tmp/stand-in-pg.url", "utf8").trim() : "");
  const given = process.env.POSTGRES_URL?.trim() ?? "", library = given && !given.startsWith("stand-in:") ? given : local;
  if (library === local && local) process.env.STAND_IN_PG = local;
  disarm(process.env);
  // 先装闸，后面什么都在闸里跑：真连接串只交给闸，环境里换成假的。
  gate.onRefuse((x) => notes.push(x));
  gate.gateSockets();
  gate.allow("ai-gateway.vercel.sh");
  if (process.env.NODE_USE_ENV_PROXY === "1" && process.env.HTTPS_PROXY) gate.allow(new URL(process.env.HTTPS_PROXY).hostname);
  if (library) (require_("./db.cjs") as { connect: (url: string) => void }).connect(library);
  Object.assign(process.env, PRETEND, { POSTGRES_URL: "stand-in:" });
  if (key) {
    const left = await fetch("https://ai-gateway.vercel.sh/v1/credits", { headers: { authorization: `Bearer ${key}` } }).then((r) => r.json() as Promise<{ balance?: string }>);
    if (Number(left.balance ?? 0) < 0.2) throw new Error(`网关余额 ${left.balance}，低于 0.20，不跑`);
  }
  process.env.AI_GATEWAY_API_KEY = "stand-in";
  // 分身上网查一趟常常过 75 秒（2026-12-29 留底，21 个帖子里 8 个白白超时）：替身给足时间，线上不变。
  process.env.FRETGONE_LOOK_MOST_MS ||= "900000";
  if (arg("law")) process.env.STAND_IN_LAW = resolve(arg("law") as string);
  require_("./hooks.cjs");
  const paused = stoppedClock();
  globalThis.fetch = fakeFetch({ real: globalThis.fetch, key, log: (x) => notes.push(x), answer: (q, kind) => {
    const step = kind === "chat" && q.messages ? stepOf(q.messages) : "";
    const keep = (got: Answer) => { if (step) { (kept[step] ??= []).push(got); writeFileSync(`${out}/steps.json`, JSON.stringify(kept, null, 1)); } };
    const copied = frozenAnswer(frozen, q);
    if (copied) { keep(copied); calls.push(...(copied.tool_calls ?? [])); return Promise.resolve(copied); }
    const model = answeredBy(q.model, process.env, q.messages), page = requestPage(q, kind);
    const tools = ((q.tools ?? []) as { function?: { name?: string } }[]).map((t) => String(t.function?.name));
    asked.push({ model: q.model, as: model, size: JSON.stringify([q.messages, q.tools ?? []]).length, ...(tools.length ? { tools } : {}) });
    // --answer tools：不问任何模型，只看它手里有哪些工具。
    if (how === "tools") return Promise.resolve<Answer>(kind === "decide" ? { decisions: (q.questions ?? []).map(() => 0) } : { content: tools.length ? "Noted." : "NOTHING" });
    return paused(how === "cli" ? (model === "websearch" ? searchCli(q) : kind === "chat" && (tools.includes("read_law") || tools.includes("write_letter")) ? byTalk(q, model) : byCli(page, model)) : byMail(out, page, model)).then((got) => { keep(got); calls.push(...(got.tool_calls ?? [])); if (page.includes("You have just sent the reply above.")) second = String(got.content ?? ""); return got; }, (e: Error) => { errors.push(e.message); throw e; });
  } });
  const { POST } = require_("../../app/api/open/brain/route") as { POST: (r: Request) => Promise<Response> };
  const state = arg("state") ? JSON.parse(readFileSync(arg("state") as string, "utf8")) : undefined;
  const levers = arg("levers") ?? "true";
  const visitor = visitorFor(arg("state"));
  writeFileSync(`${out}/visitor.txt`, visitor);
  // 默认跟线上访客一模一样。--team 带上自己人的标记：看得到步骤和花费、开得了 levers，但 AI 手里少一样 hand_to_dev。
  const headers: Record<string, string> = { "content-type": "application/json", cookie: `${process.argv.includes("--team") ? "fg_team=1; " : ""}fg_vid=${visitor}`, "x-forwarded-for": "203.0.113.7", "user-agent": "Mozilla/5.0 (Macintosh) stand-in" };
  if (arg("region")) Object.assign(headers, { "x-vercel-ip-country": "US", "x-vercel-ip-country-region": arg("region") });
  const response = await POST(new Request("https://fretgone.com/api/open/brain", { method: "POST", headers, body: JSON.stringify({ text, channel: "web", test: true, more: true, ...(levers === "none" ? { levers: false } : levers === "false" ? {} : { levers: levers === "true" ? true : levers }), ...(state ? { state } : {}) }) }));
  const body = await response.text();
  endTalk();
  const lines = body.split("\n").filter(Boolean).map((l) => JSON.parse(l));
  const done = [...lines].reverse().find((x) => x.t === "done");
  writeFileSync(`${out}/result.json`, JSON.stringify({ status: response.status, seconds: Math.round((performance.now() - began) / 1000), asked, notes, errors, calls, second, lines: lines.filter((x) => x.t !== "text") }, null, 1));
  const state1 = lines.findLast((x) => x.state)?.state;
  if (state1) writeFileSync(`${out}/state.json`, JSON.stringify(state1));
  writeFileSync(`${out}/reply.txt`, done?.text ?? "");
  // 回话之后补的那一句（second-thought.ts），访客看得到。它之后的 state 才是最新的。
  const more = lines.findLast((x) => x.t === "more");
  writeFileSync(`${out}/more.txt`, more?.text ?? "");
  if (how === "tools") console.log(JSON.stringify(asked.filter((x) => x.tools).map((x) => x.tools), null, 1));
  // 有一次没答上，这回合就不算数（网站代码会自己吞掉错误、照样给出一个回复）。
  const ok = !!done && !errors.length;
  writeFileSync(`${out}/finished`, ok ? "ok" : `failed ${errors[0] ?? ""}`);
  console.log(ok ? `ok, ${asked.length} model requests, ${out}/reply.txt` : `failed: ${errors[0] ?? JSON.stringify(lines.slice(-3))}`);
  process.exit(ok ? 0 : errors.some(fatal) ? 3 : 1);
}
if (process.argv[1]?.endsWith("run.ts")) void main().catch((e) => { console.error(e); const out = arg("out") ?? "/tmp/stand-in", why = e instanceof Error ? e.message : String(e); try { writeFileSync(`${out}/finished`, `failed: ${why}`); } catch {} process.exit(fatal(why) ? 3 : 1); });
