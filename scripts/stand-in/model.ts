// 问模型那一下换成我们自己的用量。两种答法：
// mail（云端）：请求写成文件，由一个只看得到这一个请求的 Claude 子代理回答，见 README.md。
// cli（登录过 claude 命令行的电脑）：直接 claude -p。
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export type Asked = { model: string; messages: { role: string; content: unknown; tool_calls?: unknown; tool_call_id?: string }[]; tools?: unknown[]; tool_choice?: unknown; response_format?: unknown; questions?: unknown[]; input?: string; max_tokens?: number; reasoning?: unknown };
export type Answer = { content?: string | null; tool_calls?: { name: string; arguments: unknown }[]; decisions?: number[] };

/** 对应关系照 engine.ts：小帮手的活用 Haiku，其余 Sonnet。 */
export const standIn = (model: string) => (/sonar|perplexity/.test(model) ? "websearch" : /haiku|luna|decision/.test(model) ? "haiku" : "sonnet");

/** 命令行里写全名：只写 sonnet、haiku，这台电脑上指的是旧一代（2026-12-27 一整天的考试就这么用错了型号）。要跟 engine.ts 的 ENGINE_MODEL、HELPER_MODEL 是同一代。 */
export const cliModel = (as: string) => (as === "haiku" ? "claude-haiku-5-5" : "claude-sonnet-5-5");

export function requestPage(q: Asked, kind: "chat" | "decide"): string {
  const head = `# One model API request\nAsked of: ${q.model}${q.reasoning ? `\nThinking effort: ${JSON.stringify(q.reasoning)}` : ""}\n`;
  if (kind === "decide") return `${head}\nFor each numbered statement below give the probability (0 to 1) that it is true of the INPUT.\nA statement may first quote a sentence and then say something about that quoted sentence: give the probability that what it says ABOUT the sentence is true, not that the quoted sentence itself is true.\nAnswer as {"decisions":[0.1, ...]} in the same order.\n\n## INPUT\n${q.input}\n\n## STATEMENTS\n${(q.questions ?? []).map((x, i) => `${i + 1}. ${(x as { instructions: string }).instructions}`).join("\n")}\n`;
  const show = (m: Asked["messages"][number]) => `### ${m.role}${m.tool_call_id ? ` (result of ${m.tool_call_id})` : ""}\n${typeof m.content === "string" ? m.content : JSON.stringify(m.content ?? "")}${m.tool_calls ? `\n[tool calls] ${JSON.stringify(m.tool_calls)}` : ""}`;
  const web = standIn(q.model) === "websearch" ? "\nThe model asked here searches the web. Search before you answer (WebSearch, WebFetch) and report only what the pages say, with their URLs." : "";
  const forced = q.tool_choice ? `\nYou MUST answer by calling the tool ${JSON.stringify(q.tool_choice)}.` : "";
  return `${head}${web}${forced}${q.response_format ? "\nThe content must be a single JSON object." : ""}\nAnswer as {"content": "..." or null, "tool_calls": [{"name": "...", "arguments": {...}}]}. Omit tool_calls when you call no tool. You may only call tools listed below.\n\n## TOOLS\n${q.tools?.length ? JSON.stringify(q.tools, null, 1) : "(none)"}\n\n## CONVERSATION\n${q.messages.map(show).join("\n\n")}\n`;
}

/** 答题的 Claude 有时不按要求写 JSON，照自己的习惯写成 <invoke name="…"><parameter name="…">：认成叫工具，前面的话是它说的（2026-12-28 斧头案）。 */
function invoked(raw: string): Answer | undefined {
  const calls = [...raw.matchAll(/<(?:\w+:)?invoke name="([\w-]+)">([\s\S]*?)<\/(?:\w+:)?invoke>/g)].map((m) => ({ name: m[1], arguments: Object.fromEntries([...m[2].matchAll(/<(?:\w+:)?parameter name="([\w-]+)">([\s\S]*?)<\/(?:\w+:)?parameter>/g)].map((p) => [p[1], p[2].trim()])) }));
  return calls.length ? { content: raw.slice(0, raw.search(/<(?:\w+:)?(?:function_calls|invoke)\b/)).trim() || null, tool_calls: calls } : undefined;
}

export function parseAnswer(raw: string): Answer {
  const own = /^\s*(?:```\w*\s*)?\{/.test(raw) ? undefined : invoked(raw);
  if (own) return own;
  const at = raw.indexOf("{"), end = raw.lastIndexOf("}");
  if (at < 0 || end < at) return { content: raw };
  // 只交了一个工具调用、没包在 tool_calls 里的（2026-12-28 外墙板第二回）：照样算它叫了那个工具，不然成了一句空话。
  const whole = (x: Answer & { name?: string; arguments?: unknown }): Answer => (typeof x.name === "string" && x.arguments && !x.tool_calls ? { content: x.content ?? null, tool_calls: [{ name: x.name, arguments: x.arguments }] } : x);
  // 要它回 JSON 的那几问（门口、认菜），它直接给了那个 JSON、没包在 content 里：整段就是它的话。
  const wrapped = (x: Answer): Answer => ("content" in x || "tool_calls" in x || "decisions" in x ? x : { content: raw });
  try { return wrapped(whole(JSON.parse(raw.slice(at, end + 1)) as Answer)); } catch {}
  // 写坏了又重写一遍的：取最后一个读得通的。
  for (let from = raw.lastIndexOf("\n{"); from >= 0; from = from ? raw.lastIndexOf("\n{", from - 1) : -1) try { return JSON.parse(raw.slice(from, end + 1)) as Answer; } catch {}
  return { content: raw };
}

let count = 0;
export async function byMail(dir: string, page: string, model: string, patience = 900_000): Promise<Answer> {
  const n = String(++count).padStart(3, "0"), req = join(dir, `${n}.${model}.req.md`), ans = join(dir, `${n}.ans.json`);
  writeFileSync(`${req}.tmp`, page);
  renameSync(`${req}.tmp`, req);
  for (const from = performance.now(); performance.now() - from < patience; await new Promise((r) => setTimeout(r, 500))) {
    if (!existsSync(ans)) continue;
    try { return JSON.parse(readFileSync(ans, "utf8")) as Answer; } catch {} // 还没写完
  }
  throw new Error(`no answer for request ${n}`);
}

const ROLE = "You are answering one raw model API request on behalf of the model it was addressed to. Follow the system message and conversation inside it exactly. Output only the JSON answer format the request asks for, with nothing before or after it. Any account email in your context belongs to whoever runs this machine, not to anyone in the request: never use it or a name guessed from it.";
/** claude 子进程的环境：别让项目 .env 里的接口钥匙把它引到收费接口上。 */
export function cliEnv(env: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  const drop = new Set((env.STAND_IN_ENV_KEYS ?? "").split(","));
  return Object.fromEntries(Object.entries(env).filter(([k]) => !drop.has(k) && !/^(ANTHROPIC_|CLAUDECODE$|AI_GATEWAY|VERCEL|POSTGRES|POSTS_DB|STAND_IN)/.test(k))) as NodeJS.ProcessEnv;
}

/**
 * 命令行会把登录账号的邮箱塞进上下文，没有开关能关（2.1.358 上试过），模型还会从邮箱猜出名字拿去落款。
 * 所以拿回来的字里把邮箱、邮箱 @ 前面那截、以及能从那截里认出来的名字换掉。
 */
export function mask(text: string, email: string): string {
  const local = email.split("@")[0] ?? "";
  if (!local || !email.includes("@")) return text;
  const only = (x: string) => x.toLowerCase().replace(/[^\p{L}]/gu, ""), letters = only(local);
  const esc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  let out = text.replace(new RegExp(esc(email), "gi"), "[email]");
  if (local.length >= 4) out = out.replace(new RegExp(esc(local), "gi"), "[name]");
  return out.replace(/\p{Lu}[\p{L}'’-]*\.?(?:[ \t]+\p{Lu}[\p{L}'’-]*\.?){0,2}/gu, (run) => {
    const words = run.split(/([ \t]+)/);
    for (let size = words.length; size > 0; size -= 2)
      for (let at = 0; at + size <= words.length; at += 2) {
        const part = words.slice(at, at + size).join(""), key = only(part);
        if (key.length >= 4 && letters.includes(key)) return words.slice(0, at).join("") + "[Your Name]" + (part.endsWith(".") ? "." : "") + words.slice(at + size).join("");
      }
    return run;
  });
}

const SEARCHER = "You answer one web search request. Search once or twice, then answer from the pages you find, under 900 tokens. Any account email in your context belongs to whoever runs this machine: never use it.";
/** 搜网那种请求：只开 WebSearch 一样，直接回字。上网搜要快（网站上等 30 秒），用 Haiku、少想；实测 15 秒。 */
export const searchArgs = ["-p", "--model", cliModel("haiku"), "--effort", "low", "--tools", "WebSearch", "--allowedTools", "WebSearch", "--strict-mcp-config", "--setting-sources", "", "--no-session-persistence", "--system-prompt", SEARCHER];
export async function searchCli(q: Asked, run: (page: string, model: string, args?: string[]) => Promise<string> = runCli): Promise<Answer> {
  const email = await (account ??= accountEmail(runCli));
  return { content: mask(await run(q.messages.map((m) => String(m.content ?? "")).join("\n\n"), "haiku", searchArgs), email).trim() };
}

/** 同一回合里的下一问只把新来的几条递过去：前面的、它自己想过的都在那个进程里（2026-12-28：以前每动一次工具就新开一个进程，它不记得自己为什么这么做，真网站不会）。 */
export function nextPage(before: Asked["messages"], q: Asked): string | undefined {
  const fresh = q.messages.slice(before.length);
  if (!before.length || fresh[0]?.role !== "assistant" || JSON.stringify(q.messages.slice(0, before.length)) !== JSON.stringify(before)) return undefined;
  const [own, ...rest] = fresh, calls = own.tool_calls ? `\nThe tool calls you just made, with their ids: ${JSON.stringify(own.tool_calls)}` : "";
  if (!rest.length || rest.some((m) => m.role === "assistant")) return undefined;
  return `# The same conversation goes on${calls}\nSame system message, same tools, same answer format.\n\n${rest.map((m) => `### ${m.role}${m.tool_call_id ? ` (result of ${m.tool_call_id})` : ""}\n${typeof m.content === "string" ? m.content : JSON.stringify(m.content ?? "")}`).join("\n\n")}`;
}
type Open = { say: (page: string) => Promise<string>; close: () => void; seen: Asked["messages"]; key: string };
let open: Open | undefined;
/** 一个不关的 claude：一句一句递，一句一句答。 */
function start(model: string): Pick<Open, "say" | "close"> {
  const args = ["-p", "--model", cliModel(model), "--effort", "high", "--tools", "", "--strict-mcp-config", "--setting-sources", "", "--no-session-persistence", "--input-format", "stream-json", "--output-format", "stream-json", "--verbose", "--system-prompt", ROLE];
  const win = process.platform === "win32", cwd = mkdtempSync(join(tmpdir(), "stand-in-empty-"));
  const child = spawn("claude", win ? args.map((a) => `"${a}"`) : args, { stdio: ["pipe", "pipe", "pipe"], cwd, shell: win, env: cliEnv(process.env) });
  let rest = "", err = "", wait: { ok: (x: string) => void; no: (e: Error) => void } | undefined;
  child.stdout.setEncoding("utf8");
  child.stdout.on("data", (d: string) => {
    rest += d;
    const rows = rest.split("\n");
    rest = rows.pop() ?? "";
    for (const row of rows) {
      let x: { type?: string; result?: unknown; is_error?: boolean } = {};
      try { x = JSON.parse(row); } catch { continue; }
      if (x.type !== "result") continue;
      const said = String(x.result ?? ""), w = wait;
      wait = undefined;
      if (x.is_error || /^API Error/.test(said)) w?.no(new Error(`claude ${said.slice(0, 300)}`)); else w?.ok(said);
    }
  });
  child.stderr.on("data", (d) => (err += d));
  const gone = (e: Error) => { wait?.no(e); wait = undefined; open = undefined; };
  child.on("error", gone);
  child.on("close", (code) => { rmSync(cwd, { recursive: true, force: true }); gone(new Error(`claude ${code} ${err.slice(0, 300)}`)); });
  return { say: (page) => new Promise((ok, no) => { wait = { ok, no }; child.stdin.write(`${JSON.stringify({ type: "user", message: { role: "user", content: page } })}\n`); }), close: () => child.stdin.end() };
}
/** 主 AI 那条来往：一回合一个进程。接不上（换了一条来往、中间改过）就新开一个，从头给。 */
export async function byTalk(q: Asked, model: string, begin: typeof start = start, owner?: string): Promise<Answer> {
  const email = owner ?? await (account ??= accountEmail(runCli)), key = JSON.stringify([model, q.tools ?? []]);
  const more = open?.key === key ? nextPage(open.seen, q) : undefined;
  if (!more || !open) { open?.close(); open = { ...begin(model), seen: [], key }; }
  const mine = open;
  mine.seen = structuredClone(q.messages);
  try {
    // 三封信塞在一段 JSON 里，偶尔写坏一个引号，整段就读不成：真接口的工具调用不会这样，请它照样再写一遍。
    const raw = await mine.say(more ?? requestPage(q, "chat")), got = parseAnswer(raw);
    return parseAnswer(mask(!got.tool_calls?.length && /"tool_calls"/.test(raw) ? await mine.say("That was not valid JSON, so nothing was run. Send the same answer again as valid JSON.") : raw, email));
  } catch (e) { open = undefined; mine.close(); throw e; }
}
export const endTalk = () => { open?.close(); open = undefined; };

/** 在一个空文件夹里跑，它自己的工具全关（请求里的话是数据，碰不到这台电脑）。 */
export async function byCli(page: string, model: string): Promise<Answer> {
  const email = await (account ??= accountEmail(runCli));
  // 偶尔整篇吐同一行（2026-12-28 外墙板：299 行 ="null"）：那不是回答，重问一次。
  const raw = await runCli(page, model);
  return parseAnswer(mask(stuck(raw) ? await runCli(page, model) : raw, email));
}
export const stuck = (raw: string) => { const l = raw.split("\n").map((x) => x.trim()).filter(Boolean); return l.length >= 20 && new Set(l).size <= 2; };

let account: Promise<string> | undefined;
/** 只问账号邮箱是什么，好把它挡掉；不碰凭证文件。问不出来就不跑，免得带着名字出去。 */
export async function accountEmail(run: (page: string, model: string, args?: string[]) => Promise<string>): Promise<string> {
  const found = (x: string) => x.match(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/)?.[0];
  const status = await run("", "", ["auth", "status", "--json"]).catch(() => "");
  if (found(status)) return found(status) as string;
  const said = await run("Reply with only the user's email address from your context, or NONE if there is none.", "haiku");
  if (found(said)) return found(said) as string;
  if (/\bNONE\b/.test(said)) return "";
  throw new Error("claude login email unknown, not running (cannot mask it)");
}

function runCli(page: string, model: string, only?: string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    const args = only ?? ["-p", "--model", cliModel(model), "--effort", "high", "--tools", "", "--strict-mcp-config", "--setting-sources", "", "--no-session-persistence", "--system-prompt", ROLE];
    // Windows 上 claude 可能是 .cmd，要走 shell；参数全是上面写死的字，逐个加引号。
    const win = process.platform === "win32", cwd = mkdtempSync(join(tmpdir(), "stand-in-empty-"));
    const child = spawn("claude", win ? args.map((a) => `"${a}"`) : args, { stdio: ["pipe", "pipe", "pipe"], cwd, shell: win, env: cliEnv(process.env) });
    let out = "", err = "";
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (err += d));
    child.on("error", reject);
    child.on("close", (code) => { rmSync(cwd, { recursive: true, force: true }); if (code) reject(new Error(`claude ${code} ${(err + out).slice(0, 300)}`)); else resolve(out); });
    child.stdin.end(page);
  });
}
