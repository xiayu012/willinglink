// 问模型那一下换成我们自己的用量。两种答法：
// mail（云端）：请求写成文件，由一个只看得到这一个请求的 Claude 子代理回答，见 README.md。
// cli（登录过 claude 命令行的电脑）：直接 claude -p。
import { spawn } from "node:child_process";
import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export type Asked = { model: string; messages: { role: string; content: unknown; tool_calls?: unknown; tool_call_id?: string }[]; tools?: unknown[]; tool_choice?: unknown; response_format?: unknown; questions?: unknown[]; input?: string; max_tokens?: number; reasoning?: unknown };
export type Answer = { content?: string | null; tool_calls?: { name: string; arguments: unknown }[]; decisions?: number[] };

/** 对应关系照 engine.ts：小帮手的活用 Haiku，其余 Sonnet。 */
export const standIn = (model: string) => (/sonar|perplexity/.test(model) ? "websearch" : /haiku|luna|decision/.test(model) ? "haiku" : "sonnet");

export function requestPage(q: Asked, kind: "chat" | "decide"): string {
  const head = `# One model API request\nAsked of: ${q.model}${q.reasoning ? `\nThinking effort: ${JSON.stringify(q.reasoning)}` : ""}\n`;
  if (kind === "decide") return `${head}\nFor each numbered statement below give the probability (0 to 1) that it is true of the INPUT.\nAnswer as {"decisions":[0.1, ...]} in the same order.\n\n## INPUT\n${q.input}\n\n## STATEMENTS\n${(q.questions ?? []).map((x, i) => `${i + 1}. ${(x as { instructions: string }).instructions}`).join("\n")}\n`;
  const show = (m: Asked["messages"][number]) => `### ${m.role}${m.tool_call_id ? ` (result of ${m.tool_call_id})` : ""}\n${typeof m.content === "string" ? m.content : JSON.stringify(m.content ?? "")}${m.tool_calls ? `\n[tool calls] ${JSON.stringify(m.tool_calls)}` : ""}`;
  const web = standIn(q.model) === "websearch" ? "\nThe model asked here searches the web. Search before you answer (WebSearch, WebFetch) and report only what the pages say, with their URLs." : "";
  const forced = q.tool_choice ? `\nYou MUST answer by calling the tool ${JSON.stringify(q.tool_choice)}.` : "";
  return `${head}${web}${forced}${q.response_format ? "\nThe content must be a single JSON object." : ""}\nAnswer as {"content": "..." or null, "tool_calls": [{"name": "...", "arguments": {...}}]}. Omit tool_calls when you call no tool. You may only call tools listed below.\n\n## TOOLS\n${q.tools?.length ? JSON.stringify(q.tools, null, 1) : "(none)"}\n\n## CONVERSATION\n${q.messages.map(show).join("\n\n")}\n`;
}

export function parseAnswer(raw: string): Answer {
  const at = raw.indexOf("{"), end = raw.lastIndexOf("}");
  if (at < 0 || end < at) return { content: raw };
  return JSON.parse(raw.slice(at, end + 1)) as Answer;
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

const ROLE = "You are answering one raw model API request on behalf of the model it was addressed to. Follow the system message and conversation inside it exactly. Output only the JSON answer format the request asks for, with nothing before or after it.";
export function byCli(page: string, model: string): Promise<Answer> {
  const web = model === "websearch";
  return new Promise((resolve, reject) => {
    const child = spawn("claude", ["-p", "--model", web ? "sonnet" : model, "--tools", web ? "WebSearch,WebFetch" : "", ...(web ? ["--allowedTools", "WebSearch,WebFetch"] : []), "--strict-mcp-config", "--setting-sources", "", "--no-session-persistence", "--system-prompt", ROLE], { stdio: ["pipe", "pipe", "pipe"], cwd: "/tmp" });
    let out = "", err = "";
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (err += d));
    child.on("error", reject);
    child.on("close", (code) => { try { if (code) throw new Error(`claude ${code} ${(err || out).slice(0, 200)}`); resolve(parseAnswer(out)); } catch (e) { reject(e); } });
    child.stdin.end(page);
  });
}
