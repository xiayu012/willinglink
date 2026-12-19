import postgres from "postgres";
import { charge } from "./meter";

// “听懂并挑功能”这一步用更聪明的模型（2026-12-18 jimmy 同意）。同一段提示词、50 个人工标了答案的帖子：
// Haiku 排第一挑对 84% / 对的功能在车里 94%，原来的小模型 70% / 80%。经 Vercel AI Gateway 调用，是付费线路：
// 每次约 0.1 美分，记进 fretgone.ai_spend（purpose = guide_pick），和后台助手共用每天的上限；到了上限或出错就返回 null，调用方退回小模型。
export const PICK_MODEL = process.env.FRETGONE_PICK_MODEL?.trim() || "anthropic/claude-haiku-5.5";
const GATEWAY = "https://ai-gateway.vercel.sh/v1/chat/completions";
const DAILY_CAP_USD = 5;

let capChecked = 0;
let capHit = false;
/** 今天花到上限没有：五分钟查一次库，查不到就当没到。 */
export async function overCap(): Promise<boolean> {
  if (Date.now() - capChecked < 300_000) return capHit;
  capChecked = Date.now();
  const url = process.env.POSTGRES_URL?.trim();
  if (!url) return (capHit = false);
  const sql = postgres(url, { max: 1, idle_timeout: 5 });
  try {
    const day = new Date().toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" });
    const [row] = await sql`select coalesce(sum(usd), 0)::float8 as usd from fretgone.ai_spend where day = ${day}`;
    capHit = Number(row?.usd || 0) >= DAILY_CAP_USD;
  } catch {
    capHit = false;
  } finally {
    await sql.end().catch(() => {});
  }
  return capHit;
}

/** 把付费线路花的钱记进每日花费表（接口在响应发出之后调用）。 */
export async function recordPaid(purpose: string, usd: number) {
  const url = process.env.POSTGRES_URL?.trim();
  if (!url || !(usd > 0)) return;
  const sql = postgres(url, { max: 1, idle_timeout: 5 });
  try {
    const day = new Date().toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" });
    await sql`insert into fretgone.ai_spend (day, purpose, usd) values (${day}, ${purpose}, ${usd})`;
  } catch (e) {
    console.warn("guide spend not recorded", e instanceof Error ? e.message.slice(0, 120) : "unknown");
  } finally {
    await sql.end().catch(() => {});
  }
}

/** 让聪明模型按 JSON 回答一次。没钥匙、到了每日上限、出错都返回 null，由调用方退回小模型。花费记到这次请求的账上。 */
export async function smartJson(system: string, user: string, { maxTokens = 4000, timeout = 20_000, request = fetch }: { maxTokens?: number; timeout?: number; request?: typeof fetch } = {}): Promise<Record<string, unknown> | null> {
  const apiKey = process.env.AI_GATEWAY_API_KEY?.trim() || process.env.VERCEL_OIDC_TOKEN?.trim();
  if (!apiKey) return null;
  try {
    if (await overCap()) return null;
    const res = await request(GATEWAY, {
      method: "POST",
      headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
      // 这是会先思考再回答的模型：回答长度要留够，400 的时候内容是空的（评测时踩过）。
      body: JSON.stringify({ model: PICK_MODEL, messages: [{ role: "system", content: system }, { role: "user", content: user }], response_format: { type: "json_object" }, max_tokens: maxTokens }),
      signal: AbortSignal.timeout(timeout),
    });
    if (!res.ok) throw new Error(`gateway ${res.status}`);
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[]; usage?: { cost?: number; prompt_tokens?: number; completion_tokens?: number } };
    const u = data.usage ?? {};
    charge(typeof u.cost === "number" ? u.cost : ((u.prompt_tokens ?? 0) * 0.1 + (u.completion_tokens ?? 0) * 0.5) / 1e6, true);
    const text = String(data.choices?.[0]?.message?.content ?? "");
    const json = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
    return json && typeof json === "object" && !Array.isArray(json) ? (json as Record<string, unknown>) : null;
  } catch (error) {
    console.warn("Smart model failed", error instanceof Error ? error.message.slice(0, 120) : "unknown");
    return null;
  }
}

/** speaker：模型判断说话的人是哪一边：管协会的人（董事、物业）还是和协会打交道的人（业主、租客），看不出来就是 unknown。 */
export type SmartPick = { features: string[]; unclear: string; speaker: "resident" | "board" | "unknown" };

export async function smartPick(system: string, message: string, request: typeof fetch = fetch): Promise<SmartPick | null> {
  const json = await smartJson(system, JSON.stringify({ message }), { request });
  if (!json) return null;
  const features = (Array.isArray(json.features) ? json.features : []).filter((x): x is string => typeof x === "string");
  // 模型明确回了空列表 = 它判断没有合适的功能，这是个有效答案；只有答案本身坏了（上面 smartJson 返回 null）才退回小模型。
  if (!Array.isArray(json.features)) return null;
  const unclear = typeof json.unclear === "string" ? json.unclear.replace(/\s+/g, " ").trim() : "";
  const speaker = json.speaker === "board" || json.speaker === "resident" ? json.speaker : "unknown";
  return { features, unclear: unclear.length >= 8 && unclear.length <= 220 && /[?？]$/.test(unclear) ? unclear : "", speaker };
}
