// 信改成填表（2026-12-24 jimmy：新问话都不加，先从功能、流程、死代码上想；电脑串试 6 封零编造）。
// 模型只能把信交成一张表，一句说明不给；每一行由代码按原话和读到的条文核对，核不上的行不进信，信由代码拼。
// 只对团队测试请求带 rows: true 开（route.ts），替掉 selfstep 那一轮自由写信。
import { citations, unread } from "./cited";
import { gateway } from "./gateway";
import { fromChinese, gateLetters } from "./letter-gate";

export const ROWS_MODEL = process.env.FRETGONE_ROWS_MODEL?.trim() || "anthropic/claude-haiku-5.5";

const str = { type: "string" };
// 只有字段名，不写说明：要加任何给模型读的字先问 jimmy。
export const ROWS_TOOL = { type: "function" as const, function: { name: "letter", parameters: { type: "object", required: ["from", "to", "subject", "rows"], properties: { from: str, to: str, subject: str, rows: { type: "array", items: { type: "object", required: ["kind", "text", "source"], properties: { kind: { type: "string", enum: ["fact", "law", "ask"] }, text: str, source: str } } } } } } };

export type Row = { kind: "fact" | "law" | "ask"; text: string; source: string };

/** 忽略大小写、空白、标点。 */
const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
/** source 是不是这段字里的原话；省略号两边各自要在。 */
function quoted(source: string, hay: string) {
  const parts = source.split(/\.{3}|…/).map(norm).filter(Boolean);
  const long = parts.join("");
  return long.length >= (/[\u4e00-\u9fff]/.test(long) ? 2 : 6) && parts.every((p) => hay.includes(p));
}
const digits = (s: string) => (s.match(/\d+(?:,\d{3})*(?:\.\d+)?/g) ?? []).map((n) => n.replace(/,/g, ""));
const numbersIn = (text: string, from: string) => { const have = new Set(digits(from)); return digits(text).every((n) => have.has(n)); };
/** 数字、日期、人名、电话这些他原话里都有（中文写法按换算认）。 */
const hisFacts = (text: string, words: string) => !gateLetters(`Dear Board,\n${text}\n\nSincerely,`, words).blanks && numbersIn(text, fromChinese(words));

const STOP = new Set("that this with have from they them their were been about would into your which there what when will does said says please".split(" "));
const tokens = (s: string) => new Set([...(s.toLowerCase().match(/[a-z0-9]{3,}/g) ?? []).filter((w) => !STOP.has(w)), ...[...s.replace(/[^\u4e00-\u9fff]/g, " ").matchAll(/(?=([\u4e00-\u9fff]{2}))/g)].map((m) => m[1])]);
/** 没附对原话的事实行：他原话里最像的一句，一半以上的词对得上才算。 */
function closest(text: string, words: string) {
  const want = tokens(text);
  let best = "", most = 0;
  for (const s of words.split(/(?<=[.!?])\s+|(?<=[。！？])|\n+/)) {
    const have = tokens(s);
    const share = want.size ? [...want].filter((w) => have.has(w)).length / want.size : 0;
    if (share > most) [best, most] = [s.trim(), share];
  }
  return most >= 0.5 ? best : "";
}

export function checkRows(rows: Row[], words: string, read: string) {
  const saidFlat = norm(words), readFlat = norm(read);
  const kept: Row[] = [];
  let dropped = 0;
  for (const row of rows) {
    const text = String(row?.text ?? "").trim(), source = String(row?.source ?? "");
    let ok = false, from = source;
    if (!text) continue;
    if (row.kind === "fact") {
      if (!quoted(source, saidFlat)) from = closest(text, words);
      ok = Boolean(from) && hisFacts(text, words);
    } else if (row.kind === "law") {
      ok = quoted(source, readFlat) && !unread(text, source).length && numbersIn(text, source);
    } else if (row.kind === "ask") {
      // 读到过的条号可以写进要求里，其余数字日期照核。
      const rest = citations(text).filter((c) => !unread(c.said, read).length).reduce((t, c) => t.replace(c.said, ""), text);
      ok = hisFacts(rest, words);
    }
    if (ok) kept.push({ kind: row.kind, text, source: from });
    else dropped++;
  }
  return { kept, dropped };
}

const ORDER = ["fact", "law", "ask"] as const;

/** 抬头、落款、答复日期都由代码出。 */
export function buildLetter(head: { to?: string; subject?: string }, rows: Row[], words: string, today = new Date()) {
  const safe = (s: unknown, or: string) => { const t = String(s ?? "").replace(/\s+/g, " ").trim().slice(0, 140); return t && hisFacts(t, words) ? t : or; };
  const to = safe(String(head.to ?? "").replace(/^(dear|to)\s+/i, "").replace(/[,:]+$/, ""), "Board of Directors");
  const by = new Date(today.getTime() + 14 * 86_400_000).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
  const body = ORDER.flatMap((k) => rows.filter((r) => r.kind === k).map((r) => r.text));
  return [`Subject: ${safe(head.subject, "A written request")}`, `Dear ${to},`, ...body, `Please reply in writing by ${by}.`, "Sincerely,\n[Your name]\n[Address or unit]"].join("\n\n");
}

const leftOut = (n: number, zh: boolean) => (zh ? `有 ${n} 行和您说的话对不上，没有写进信里。` : `${n} ${n === 1 ? "line was" : "lines were"} left out of the letter because I could not match ${n === 1 ? "it" : "them"} to what you said.`);

export type RowsLetter = { block: string; kept: number; dropped: number; usd: number };

/** words：他本人说过的话。read：这一轮读到的条文。没交上表、或一行事实和要求都没留下就没有信。 */
export async function rowsLetter(words: string, read: string, call = gateway): Promise<RowsLetter> {
  const got = await call({ system: "", note: "", messages: [words, read.slice(0, 40_000)].filter(Boolean).map((content) => ({ role: "user" as const, content })), tools: [ROWS_TOOL], toolChoice: "letter", model: ROWS_MODEL, timeout: 40_000, maxTokens: 3000 });
  let form: { to?: string; subject?: string; rows?: Row[] } = {};
  try { form = JSON.parse(got?.message.tool_calls?.[0]?.function.arguments || "{}"); } catch {}
  const { kept, dropped } = checkRows(Array.isArray(form.rows) ? form.rows : [], words, read);
  const block = kept.some((r) => r.kind !== "law") ? [...(dropped ? [leftOut(dropped, /[\u4e00-\u9fff]/.test(words))] : []), buildLetter(form, kept, words)].join("\n\n") : "";
  return { block, kept: kept.length, dropped, usd: got?.usd ?? 0 };
}
