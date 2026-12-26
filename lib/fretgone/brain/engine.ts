import { isRedoNote } from "./cited";
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod/v4";
import { BASICS } from "./basics";
import type { GatewayMessage } from "./gateway";
import { letterAt } from "./own-letter";
import { isSelfLine } from "./own-words";

// 个人版 AI 的引擎（jimmy 2026-12-20：“至少跟你自己一模一样”）：Claude Agent SDK，跑在网页接口里（Vercel 大函数）。
// 每个人的“一盘菜”＝系统提示＋常识稿＋他自己的记录；工具就是老循环那几个（brain.ts 的 useTool），这里不重写。
// 引擎自带的读写文件、跑命令一律不给：说话的人是陌生人。
/** 做小活的（补空格之类），便宜的够用。 */
export const HELPER_MODEL = "anthropic/claude-haiku-5.5";
// 主模型从 Haiku 换成 Terra（jimmy 2026-12-26：“表现相差大就打算换terra了。即使贵。毕竟 haiku一开始意识不到关键”）。
// 斧头案各问六次，打乱了读：自己想到“公共区域凭哪条规矩”的，Terra 5 次、Haiku 3 次；禁止令和致董事会的信都摆上的，6 次对 2 次。
// 同一时刻一起问，Terra 还快一些。每次约 5 美分，Haiku 不到 1 美分。要换回去：FRETGONE_ENGINE_MODEL=anthropic/claude-haiku-5.5。
// 同一天又从 Terra 换成 Sonnet（jimmy：“彻底换成sonnet。彻底不要terra”“全面改用 Sonnet”）：业委会回信说“私人纠纷，与我们无关”，
// 同一份材料 Terra 只会把问题再问一遍，Sonnet 看得出这等于承认那个人没有权力（各跑一次）。一轮约 5 美分。
export const ENGINE_MODEL = process.env.FRETGONE_ENGINE_MODEL?.trim() || "anthropic/claude-sonnet-5.5";
/** 网关单价，美元每百万字元：进、出、读缓存、写缓存（2026-12-26 查）。原来一律按 Haiku 算，别的模型的花费报少了十来倍。 */
const PRICES: [RegExp, [number, number, number, number]][] = [[/gpt-6\.1-terra$/, [1, 5, 0.05, 1.25]], [/haiku-5\.5$/, [0.1, 0.5, 0.01, 0.125]]];
/** 不认识的模型按贵的算，宁可多报。 */
export const priceOf = (model: string) => PRICES.find(([re]) => re.test(model))?.[1] ?? [2, 10, 0.1, 2.5];

type Spec = { function: { name: string; description?: string; parameters?: unknown } };
export type Effort = "low" | "medium" | "high" | "xhigh" | "max";
type Args = { /** 一个字的说明都不给（见 brain.ts NATURAL_TOOLS）。 */ natural?: boolean; /** 见 record。 */ whole?: boolean; /** 开口前用多大力气想（SDK 的 effort）。不给就是默认。 */ effort?: Effort; system: string; note: string; history: GatewayMessage[]; message: string; tools: Spec[]; use: (name: string, args: Record<string, unknown>) => Promise<unknown>; onText?: (piece: string) => void; unfinished?: (text: string, again?: boolean) => string | undefined | Promise<string | undefined>; /** 我们自己测试时换模型（只由带 team 标记的测试请求设）。 */ model?: string; /** 瘦环境：连引擎自带的记事工具也不给。 */ bare?: boolean; notice?: boolean };

const HANDS = "\n\nHow to see yourself: you are the AI in this person's hands, a tool they use. Do not call yourself an assistant, and do not speak as someone with a will or a stake of your own. Anything that goes to other people is written as the person in their role, not as you. Say each thing once: never repeat an answer you have already written.";

type Schema = { type?: string; description?: string; required?: string[]; properties?: Record<string, Schema> };
const field = (p: Schema) =>
  p.type === "integer" || p.type === "number" ? z.number() : p.type === "boolean" ? z.boolean()
    : p.type === "array" ? z.array(z.any()) : p.type === "object" ? z.record(z.string(), z.any()) : z.string();

/** 界面只显示纯文本：去掉加粗和标题记号（jimmy 2026-12-21 手机上看到满屏 **）。 */
// 它有时把按钮写成假链接 "[开始](offer_feature: damage)"：整个删掉，按钮由“补按钮”那一步真的放上。
export const plain = (text: string) => text.replace(/\[[^\]\n]*\]\(\s*offer_feature[^)]*\)/g, "").replace(/\*/g, "").replace(/^#{1,6} /gm, "").replace(/\n{3,}/g, "\n\n");

/** 自己以前的回话只留开头：模型会照着历史的长短写，一段旧的长回答能把后面每一轮带长
 * （2026-12-21 实测：新对话 123 字，接在长回答后面 411 字）。 */
export const gist = (said: string) => { const t = plain(said).replace(/\s+/g, " ").trim(); return t.length > 200 ? `${t.slice(0, 200)}…` : t; };

/** 以前聊过的话拼成一段记录。工具查来的长内容不带。 */
/** whole：说完再想那一步，这一轮自己说过的整段都给，不然它不知道自己说过什么，会再说一遍。 */
export function record(history: GatewayMessage[], whole = false) {
  const turn = whole ? history.findLastIndex((m) => m.role === "user" && !isSelfLine(m.content)) : history.length;
  const lines = history.flatMap((m, i) => (m.content && (m.role === "user" || m.role === "assistant") ? [m.role === "user" ? `Them: ${m.content}` : i > turn ? `You: ${plain(String(m.content))}` : `You (shortened): ${gist(String(m.content))}`] : []));
  return lines.join("\n\n").slice(-40_000);
}

/** 这一轮给引擎的话。notice：这条是系统通知（信到期那一步），不挂“他刚写的”标签。 */
export function promptFor(note: string, past: string, message: string, notice = false) {
  const now = notice ? message : `What they just wrote:\n${message}`;
  return `From our system, not typed by the person: ${note}\n\n${past ? `What was said before (your record with this person):\n${past}\n\n${now}` : now}`;
}

/** 引擎的运行程序在另一个平台包里，pnpm 的链接打包后找不到，直接按目录找。 */
function binary() {
  const direct = join(process.cwd(), "node_modules", "@anthropic-ai", "claude-agent-sdk-linux-x64", "claude");
  if (existsSync(direct)) return direct;
  const store = join(process.cwd(), "node_modules", ".pnpm");
  const seen = existsSync(store) ? readdirSync(store).filter((n) => n.startsWith("@anthropic-ai+claude-agent-sdk")) : [];
  for (const d of seen) {
    const dir = join(store, d, "node_modules", "@anthropic-ai", "claude-agent-sdk-linux-x64");
    if (existsSync(join(dir, "claude"))) return join(dir, "claude");
  }
  // 找不到时把看到的记下来，好改打包设置。
  console.warn("engine program missing", process.cwd(), existsSync(store), seen.join(","), seen.map((d) => `${d}:${readdirSync(join(store, d, "node_modules", "@anthropic-ai")).join("+")}`).join(" ").slice(0, 600));
  return undefined;
}

// 引擎自己的报错也以“助手说的话”出现（2026-12-21 实测：网关余额用完，访客看到整段英文报错和后台充值网址）。认出来就当失败处理，一个字都不给人看。
export const isEngineError = (text: string) => /^\s*API Error\b/i.test(text) || /AI Gateway requires|vercel\.com\/\S*ai-gateway/i.test(text);

/** 一段话边写边送出去。开头先扣住一小截：引擎的报错、和前面说过的话重复的段落，不能让人看到。 */
export function streamer(already: () => string, emit: (piece: string) => void) {
  const HOLD = 40;
  let block = "";
  let sent = 0;
  return {
    start() {
      block = "";
      sent = 0;
    },
    push(piece: string) {
      block += piece;
      const t = block.trimStart();
      if (!sent) {
        if (t.length < HOLD || isEngineError(t) || already().includes(t.slice(0, HOLD))) return;
        if (already()) emit("\n\n");
      }
      emit(t.slice(sent));
      sent = t.length;
    },
    /** 这一段已经送出去的长度；整段到齐后，没送的部分由调用方补上。 */
    sent: () => sent,
  };
}

/**
 * 话已经说完整、结尾也问了该问的，之后只是去亮一个按钮：回来再说的多半是把刚才的话重复一遍（2026-12-21 佛州那题实测，嘱咐过“每件事只说一次”仍会犯）。
 * 只有这种情况才收声；之后又去写信、查东西，照常说话。
 */
export const alreadySaid = (text: string) => text.trim().length >= 60 && /[?？][^?？]{0,120}$/.test(text.trim());

export type Timing = { /** 开口前想了几段。 */ thoughts?: number; firstTextMs?: number; totalMs?: number; tools: string[]; cacheRead?: number; cacheWrite?: number; fresh?: number; out?: number };

/** 去掉已经说过的整段（2026-12-21 线上：亮完按钮回来把上一段原样再写一遍，后面才接一个问题）。 */
export const unsaid = (block: string, said: string) => block.trim().split(/\n{2,}/).filter((p) => !said.includes(p.trim())).join("\n\n");

const wordsIn = (p: string) => new Set(p.toLowerCase().match(/[a-z0-9$§.'’]+|[\u4e00-\u9fff]/g) ?? []);
/** 换几个词又说一遍的整段也去掉（2026-12-26 走长线时：递完按钮回来，把上面三段几乎原样又说了一遍）。
 *  只看够长的段（十二个词以上），四分之三的词一样才算；这一段里带着信就一个字不动。 */
export const notAgain = (block: string, said: string) => {
  if (letterAt(block)) return block.trim();
  const before = said.split(/\n{2,}/).map(wordsIn).filter((w) => w.size >= 12);
  return block.trim().split(/\n{2,}/).filter((p) => {
    const mine = wordsIn(p);
    return mine.size < 12 || !before.some((w) => [...mine].filter((x) => w.has(x)).length / Math.max(mine.size, w.size) >= 0.75);
  }).join("\n\n");
};

/** 收尾检查叫它“重写”：前面那版作废，换成新的。叫它“接着做”的（补信、补按钮）不算，前面的话照留。 */
export const replacesReply = (reason: string) => reason.startsWith("Reviewer:") || isRedoNote(reason) || /\bRewrite the reply\b/.test(reason);

export async function runEngine({ system, note, history, message, tools, use, onText, unfinished, model, bare, notice, effort, whole, natural }: Args): Promise<{ text: string; usd: number; timing: Timing }> {
  const began = Date.now();
  const timing: Timing = { tools: [] };
  let text = "";
  let dropped = "";
  let quiet = false;
  const { createSdkMcpServer, query, tool } = await import("@anthropic-ai/claude-agent-sdk");
  const server = createSdkMcpServer({
    name: "fg",
    tools: tools.map(({ function: f }) => {
      const p = (f.parameters ?? {}) as Schema;
      const shape = Object.fromEntries(Object.entries(p.properties ?? {}).map(([k, v]) => [k, (p.required ?? []).includes(k) ? field(v).describe(v.description ?? k) : field(v).optional().describe(v.description ?? k)]));
      return tool(f.name, f.description ?? f.name, shape, async (args) => {
        const from = Date.now();
        quiet = f.name === "offer_feature" ? alreadySaid(text) : false;
        const out = JSON.stringify(await use(f.name, args as Record<string, unknown>));
        timing.tools.push(`${f.name} at ${from - began} took ${Date.now() - from}`);
        return { content: [{ type: "text" as const, text: out }] };
      });
    }),
  });
  // 只给引擎跑起来必需的几项：数据库、邮箱这些密钥不进它的环境。
  const env: Record<string, string> = {
    PATH: process.env.PATH ?? "",
    HOME: "/tmp",
    CLAUDE_CONFIG_DIR: "/tmp/claude",
    ANTHROPIC_BASE_URL: "https://ai-gateway.vercel.sh",
    ANTHROPIC_AUTH_TOKEN: process.env.AI_GATEWAY_API_KEY ?? "",
    ANTHROPIC_API_KEY: "",
    ANTHROPIC_DEFAULT_HAIKU_MODEL: model || ENGINE_MODEL,
    CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: "1",
  };
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), 240_000);
  const past = record(history, whole);
  let usd = 0;
  const live = streamer(() => text, (piece) => {
    timing.firstTextMs ??= Date.now() - began;
    onText?.(piece.replace(/\*/g, ""));
  });
  try {
    for await (const m of query({
      // 每次都变的（日期、渠道、已写的信）放在这里，不放进说明书：说明书一字不变，才能一直用缓存，又快又省（2026-12-21）。
      prompt: promptFor(note, past, message, notice),
      options: {
        model: model || ENGINE_MODEL, env, cwd: "/tmp", pathToClaudeCodeExecutable: binary(), abortController: stop, persistSession: false,
        systemPrompt: natural ? system : system.includes(BASICS) ? system : `${system}${HANDS}\n\n${BASICS}`, includePartialMessages: true,
        mcpServers: { fg: server }, strictMcpConfig: true, settingSources: [],
        tools: bare ? [] : ["TodoWrite"], ...(effort ? { effort, thinking: { type: "adaptive" as const } } : {}), allowedTools: bare ? ["mcp__fg__*"] : ["mcp__fg__*", "TodoWrite"], permissionMode: "dontAsk", maxTurns: 24,
        // 收尾前看一眼：该做的没做完，就让它接着做。每一种只叫一次（unfinished 自己记着），免得没完没了。
        ...(unfinished ? { hooks: { Stop: [{ hooks: [async (h) => {
          const reason = h.hook_event_name === "Stop" ? await unfinished(text || (h.last_assistant_message ?? ""), h.stop_hook_active) : undefined;
          // 复核要求重写时：之前那版作废，只留重写后的，不叠在一起发给人。
          // 2026-12-22 线上实测：信写好后叫它缩短，长短两版一起给了人，同一件事说了两遍。
          if (reason && replacesReply(reason)) { dropped = text; text = ""; }
          return reason ? { decision: "block" as const, reason } : {};
        }] }] } } : {}),
      },
    })) {
      if (m.type === "stream_event") {
        const e = m.event as unknown as { type: string; content_block?: { type: string }; delta?: { type: string; text?: string } };
        if (e.type === "content_block_start") live.start();
        else if (!quiet && e.type === "content_block_delta" && e.delta?.type === "text_delta") live.push(e.delta.text ?? "");
      }
      if (m.type === "assistant") {
        // 只数想了几段，不留内容：看档位有没有真的起作用。
        timing.thoughts = (timing.thoughts ?? 0) + m.message.content.filter((b: { type: string }) => b.type === "thinking" || b.type === "redacted_thinking").length;
        for (const b of m.message.content) {
          if (b.type !== "text" || !b.text.trim() || text.includes(b.text.trim())) continue;
          if (isEngineError(b.text)) throw new Error(b.text.trim().slice(0, 200));
          // 边写边送过的整段照旧；没送过的，只留新的段落。
          const fresh = notAgain(live.sent() ? b.text.trim() : unsaid(b.text, text), text);
          // 边写边送的已经在屏幕上了，答完时页面会换成这里留下的。
          if (quiet || !fresh) { live.start(); continue; }
          const piece = `${text ? "\n\n" : ""}${fresh}`;
          // 太短、没边写边送的整段在这里送；送过一半的只补剩下的。
          const rest = live.sent() ? (fresh === b.text.trim() ? b.text.trim().slice(live.sent()) : "") : piece;
          text += piece;
          if (rest) {
            timing.firstTextMs ??= Date.now() - began;
            onText?.(rest.replace(/\*/g, ""));
          }
          live.start();
        }
      }
      if (m.type === "result") {
        const u = m.usage as { input_tokens?: number; output_tokens?: number; cache_read_input_tokens?: number; cache_creation_input_tokens?: number };
        Object.assign(timing, { cacheRead: u.cache_read_input_tokens, cacheWrite: u.cache_creation_input_tokens, fresh: u.input_tokens, out: u.output_tokens });
        const [input, output, read, write] = priceOf(model || ENGINE_MODEL);
        usd = ((u.input_tokens ?? 0) * input + (u.output_tokens ?? 0) * output + (u.cache_read_input_tokens ?? 0) * read + (u.cache_creation_input_tokens ?? 0) * write) / 1e6;
      }
    }
  } finally {
    clearTimeout(timer);
  }
  timing.totalMs = Date.now() - began;
  // 叫它重写却什么也没写：用原来那版，不让人看到空白。
  return { text: plain(text || dropped), usd, timing };
}
