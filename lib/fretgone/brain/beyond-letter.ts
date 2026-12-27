import { ALL_FEATURES, manifestById } from "@/lib/fretgone/features/registry";
import { ENGINE_MODEL, plain } from "./engine";
import { gateway } from "./gateway";
import { WHOLE_MATTER } from "./own-words";

// 想完、写完信以后，再看有没有哪样功能能做到信做不到的（jimmy 2026-12-27 同意接上网站）。
// 功能不能一开始就摆出来：斧头案那样试过，它递上同样两个就开口，不再想凭什么不让孩子玩。
// 主要是信的那些不摆（AI 自己会照着整件事写）；能办事的全摆出来，不替它先挑：按意思只递六样的那次，草坪案漏了拍照记录。
// 给它读的指挥话只有 BEYOND 这一句，是他批准的原文，不改。FRETGONE_BEYOND_LETTER=0 可关。
export const BEYOND = "Which of these, if any, does something for this matter that the letter cannot?";
export const beyondOn = () => process.env.FRETGONE_BEYOND_LETTER !== "0";
/** 一次最多留两样。 */
const MOST = 2;
/** 带法院文件的几样，也算能办事的。 */
const COURT_PAPERS = new Set(["harassment-order", "urgent-stop", "tow-notice"]);
/** 能办事的：有自己页面、不是一封信的那些（纯目录的 letters 不算），加上带法院文件的。 */
export const DOING = ALL_FEATURES.filter((f) => !f.hidden && f.id !== "letters" && (COURT_PAPERS.has(f.id) || !manifestById(f.id)));

/** 第一只手（ask-homes.ts）已经能办的几页：这一轮它自己拿起来用了，就不再递旧的那一页，免得同一件事办两遍。 */
export const HAND_ONE = ["ask-owners", "set-monthly-dues", "petition", "amendment", "decide-without-meeting", "who-handles", "group-action"];

type Use = (name: string, args: Record<string, unknown>) => Promise<unknown>;
type Ask = { point: string; facts: string[]; letter: string; zh: boolean; /** 以前递过的，不再递。 */ had: string[]; canRemind: boolean; today: string; use: Use; call?: typeof gateway };
const oneLine = (x: unknown) => plain(String(x ?? "")).replace(/\s+/g, " ").trim().slice(0, 300);

/** 挑好、放好、提醒设好，返回要接在回话后面的几句。什么都没挑就是空的；出错也当没挑，不影响回话。 */
export async function beyondLetter({ point, facts, letter, zh, had, canRemind, today, use, call = gateway }: Ask): Promise<{ lines: string[]; usd: number }> {
  const left = DOING.filter((f) => !had.includes(f.id));
  // 栏位名就是全部说明：每样一句话，用他的语言。
  const why = zh ? "one_sentence_to_them_in_chinese" : "one_sentence_to_them";
  const text = { type: "string", maxLength: 240 };
  const tool = { type: "function" as const, function: { name: "answer", description: "", parameters: { type: "object", properties: { features: { type: "array", maxItems: MOST, items: { type: "object", properties: { id: { type: "string", enum: left.map((f) => f.id) }, [why]: text }, required: ["id", why] } }, ...(canRemind ? { reminder: { type: "object", properties: { on: { type: "string", format: "date" }, about: text, [why]: text }, required: ["on", "about", why] } } : {}) }, required: ["features"] } } };
  const list = [...left.map((f) => `- ${f.id}: ${f.title}. ${f.what}`), ...(canRemind ? [`- reminder: On that day we write to them here or by email. Today is ${today}.`] : [])].join("\n");
  const done = [...facts.map((x) => `- ${x}`), ...(letter ? [`\n${letter}`] : [])].join("\n");
  const r = await call({ system: WHOLE_MATTER, note: "", messages: [{ role: "user", content: `Someone's matter turns on this:\n\n${point}\n\nThis was done for them:\n\n"""\n${done}\n"""\n\nAlso at hand:\n${list}\n\n${BEYOND}` }], tools: [tool] as never, model: ENGINE_MODEL, effort: "high", timeout: 50_000, maxTokens: 5000 }).catch(() => null);
  const usd = r?.usd ?? 0, asked = r?.message.tool_calls?.find((c) => c.function.name === "answer");
  if (!asked) return { lines: [], usd };
  let got: { features?: Record<string, unknown>[]; reminder?: Record<string, unknown> } = {};
  try { got = JSON.parse(asked.function.arguments || "{}"); } catch { return { lines: [], usd }; }
  const lines: string[] = [], taken = new Set<string>();
  for (const f of (Array.isArray(got.features) ? got.features : []).slice(0, MOST)) {
    const id = String(f?.id ?? ""), line = oneLine(f?.[why]);
    if (!line || taken.has(id) || !left.some((x) => x.id === id)) continue;
    // 州不对、身份不对的，那边会挡下来，这句话也就不说。
    const put = (await use("offer_feature", { id }).catch(() => null)) as { shown?: boolean } | null;
    if (put?.shown) { taken.add(id); lines.push(line); }
  }
  const { on, about } = got.reminder ?? {};
  if (canRemind && /^\d{4}-\d{2}-\d{2}$/.test(String(on ?? "")) && String(on) > today && oneLine(about)) {
    const set = (await use("set_reminder", { on, about: oneLine(about) }).catch(() => null)) as { set?: boolean } | null;
    // 真存下了才说。日子由代码写，免得话和存的对不上。
    if (set?.set) lines.push(zh ? `提醒已经设好，${on} 会来找您：${oneLine(got.reminder?.[why])}` : `Your reminder is set for ${on}: ${oneLine(got.reminder?.[why])}`);
  }
  return { lines, usd };
}
