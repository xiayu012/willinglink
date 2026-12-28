// 用真的网站代码跑一回合，问模型那一下不花网关的钱。用法见 README.md。
//   npx tsx scripts/stand-in/run.ts --text-file case.txt --out /tmp/run1 [--answer mail|cli] [--state prev/state.json] [--region IA] [--levers true] [--law law.json]
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { byCli, byMail, requestPage, searchCli, standIn, type Answer, type Asked } from "./model";

const require_ = createRequire(__filename);
const arg = (name: string) => { const at = process.argv.indexOf(`--${name}`); return at >= 0 ? process.argv[at + 1] : undefined; };

/** 发信、短信、付款这些一律不许出去：相关钥匙从环境里拿掉。 */
export function disarm(env: NodeJS.ProcessEnv) {
  for (const k of Object.keys(env)) if (/GOOGLE|GMAIL|TWILIO|TELNYX|LOB_|STRIPE|BLOB|RESEND|FRETGONE_(?:ENGINE|BRAIN|CHAT)_MODEL/.test(k)) delete env[k];
}

export function fakeFetch({ real, answer, key, log }: { real: typeof fetch; answer: (q: Asked, kind: "chat" | "decide") => Promise<Answer>; key?: string; log: (x: string) => void }): typeof fetch {
  const json = (x: unknown, status = 200) => new Response(JSON.stringify(x), { status, headers: { "content-type": "application/json" } });
  return (async (input: Parameters<typeof fetch>[0], init?: RequestInit) => {
    const url = String(input instanceof Request ? input.url : input);
    const method = init?.method ?? (input instanceof Request ? input.method : "GET");
    if (url.startsWith("https://ai-gateway.vercel.sh/")) {
      const body = JSON.parse(String(init?.body ?? "{}")) as Asked & { stream?: boolean; input?: unknown };
      if (url.endsWith("/embeddings")) {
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
      log(`blocked gateway ${url}`);
      return json({ error: "not in the stand-in" }, 503);
    }
    // 读网页照常；往外写的一律拦。
    if (method !== "GET" && method !== "HEAD") { log(`blocked ${method} ${url}`); return json({ error: "blocked by the stand-in" }, 503); }
    return real(input, init);
  }) as typeof fetch;
}

/** 谁来答。STAND_IN_HAIKU=1：本该 Sonnet 答的也换 Haiku，只有看关键点那一问仍用 Sonnet。 */
export const answeredBy = (model: string, env: NodeJS.ProcessEnv = process.env, messages?: unknown) => { const as = standIn(model); return as === "sonnet" && env.STAND_IN_HAIKU === "1" && !JSON.stringify(messages ?? "").includes("the one point it all turns on") ? "haiku" : as; };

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
  const how = arg("answer") ?? "mail", began = performance.now(), asked: { model: string; as: string }[] = [], notes: string[] = [], errors: string[] = [], calls: { name: string; arguments: unknown }[] = [];
  disarm(process.env);
  const key = process.env.AI_GATEWAY_API_KEY?.trim();
  if (key) {
    const left = await fetch("https://ai-gateway.vercel.sh/v1/credits", { headers: { authorization: `Bearer ${key}` } }).then((r) => r.json() as Promise<{ balance?: string }>);
    if (Number(left.balance ?? 0) < 0.2) throw new Error(`网关余额 ${left.balance}，低于 0.20，不跑`);
  }
  process.env.AI_GATEWAY_API_KEY = "stand-in";
  if (!process.env.POSTGRES_URL) process.env.POSTGRES_URL = "stand-in:";
  if (arg("law")) process.env.STAND_IN_LAW = resolve(arg("law") as string);
  // 装过本机法条库（law-db.mjs）的就用它。
  if (process.env.POSTGRES_URL === "stand-in:" && !process.env.STAND_IN_PG && existsSync("/tmp/stand-in-pg.url")) process.env.STAND_IN_PG = readFileSync("/tmp/stand-in-pg.url", "utf8").trim();
  require_("./hooks.cjs");
  const paused = stoppedClock();
  globalThis.fetch = fakeFetch({ real: globalThis.fetch, key, log: (x) => notes.push(x), answer: (q, kind) => {
    const model = answeredBy(q.model, process.env, q.messages), page = requestPage(q, kind);
    asked.push({ model: q.model, as: model });
    return paused(how === "cli" ? (model === "websearch" ? searchCli(q) : byCli(page, model)) : byMail(out, page, model)).then((got) => { calls.push(...(got.tool_calls ?? [])); return got; }, (e: Error) => { errors.push(e.message); throw e; });
  } });
  const { POST } = require_("../../app/api/open/brain/route") as { POST: (r: Request) => Promise<Response> };
  const state = arg("state") ? JSON.parse(readFileSync(arg("state") as string, "utf8")) : undefined;
  const levers = arg("levers") ?? "true";
  const headers: Record<string, string> = { "content-type": "application/json", cookie: "fg_team=1", "x-forwarded-for": "203.0.113.7", "user-agent": "Mozilla/5.0 (Macintosh) stand-in" };
  if (arg("region")) Object.assign(headers, { "x-vercel-ip-country": "US", "x-vercel-ip-country-region": arg("region") });
  const response = await POST(new Request("https://fretgone.com/api/open/brain", { method: "POST", headers, body: JSON.stringify({ text, channel: "web", test: true, more: true, ...(levers === "none" ? { levers: false } : levers === "false" ? {} : { levers: levers === "true" ? true : levers }), ...(state ? { state } : {}) }) }));
  const lines = (await response.text()).split("\n").filter(Boolean).map((l) => JSON.parse(l));
  const done = [...lines].reverse().find((x) => x.t === "done");
  writeFileSync(`${out}/result.json`, JSON.stringify({ status: response.status, seconds: Math.round((performance.now() - began) / 1000), asked, notes, errors, calls, lines: lines.filter((x) => x.t !== "text") }, null, 1));
  if (done?.state) writeFileSync(`${out}/state.json`, JSON.stringify(done.state));
  writeFileSync(`${out}/reply.txt`, done?.text ?? "");
  // 有一次没答上，这回合就不算数（网站代码会自己吞掉错误、照样给出一个回复）。
  const ok = !!done && !errors.length;
  writeFileSync(`${out}/finished`, ok ? "ok" : `failed ${errors[0] ?? ""}`);
  console.log(ok ? `ok, ${asked.length} model requests, ${out}/reply.txt` : `failed: ${errors[0] ?? JSON.stringify(lines.slice(-3))}`);
  process.exit(ok ? 0 : errors.some(fatal) ? 3 : 1);
}
if (process.argv[1]?.endsWith("run.ts")) void main().catch((e) => { console.error(e); const out = arg("out") ?? "/tmp/stand-in", why = e instanceof Error ? e.message : String(e); try { writeFileSync(`${out}/finished`, `failed: ${why}`); } catch {} process.exit(fatal(why) ? 3 : 1); });
