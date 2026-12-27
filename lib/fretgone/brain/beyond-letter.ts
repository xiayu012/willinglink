import { ALL_FEATURES, manifestById } from "@/lib/fretgone/features/registry";
import { ENGINE_MODEL, plain } from "./engine";
import { gateway } from "./gateway";
import { NEED as MEETING_NEED, OFFER as MEETING } from "./hands/call-board-meeting";
import { NEED as CLAIM_NEED, OFFER as CLAIM } from "./hands/open-claim";
import { WHOLE_MATTER } from "./own-words";

// 想完、写完信以后，再看有没有哪样功能能做到信做不到的（jimmy 2026-12-27 同意接上网站）。
// 功能不能一开始就摆出来：斧头案那样试过，它递上同样两个就开口，不再想凭什么不让孩子玩。
// 主要是信的那些不摆（AI 自己会照着整件事写）；能办事的全摆出来，不替它先挑：按意思只递六样的那次，草坪案漏了拍照记录。
// 给它读的指挥话只有 BEYOND 这一句。FRETGONE_BEYOND_LETTER=0 可关。
export const BEYOND = "Which of these, if any, does something for this matter that the letter cannot?";
export const beyondOn = () => process.env.FRETGONE_BEYOND_LETTER !== "0";
/** 一次最多留两样。 */
const MOST = 2;
/** 带法院文件的几样，也算能办事的。 */
const COURT_PAPERS = new Set(["harassment-order", "urgent-stop", "tow-notice"]);
/** 几只手已经能办的旧页面：不再摆到 AI 眼前（jimmy 2026-12-27）。页面和里面的案子都还在。 */
export const REPLACED = ["ask-owners", "set-monthly-dues", "petition", "amendment", "decide-without-meeting", "who-handles", "group-action", "photo-log",
  // 页面做的只是一封信（send_letter）。
  "idr", "adr", "third-party-note", "water-start", "neighbor-letter", "neighbor-leak",
  // 联名信、请邻居签（ask_people 收签名，send_letter 寄出）。
  "neighbor-rules", "financial-obligations", "reverse-rule", "hold-meeting", "hold-election", "reject-budget", "hoa-audit",
  // 发给每一户的署名短说明（ask_people 的 none；要打印塞门，它的页面上有原文）。
  "every-home-note",
  // 禁止骚扰令（fill_form 填表写陈述，photo_record 开证据册）。
  "harassment-order",
  // 紧急叫停（fill_form 出材料，photo_record 开证据册，ask_people 收邻居陈述）。
  "urgent-stop",
  // 损坏索赔（open_claim 直接开案，页面只接着办）。
  "damage",
  // 对照他给的规则看照片（photo_record 的照片回到那件事时 AI 看得到，2026-12-27 线上走过）。
  "inspection",
  // 加州那套小额诉讼表 fill_form 能填，别的州这页只讲步骤。
  "court-records",
  // fill_form 出同一份材料、由代码原样给他；信那一种走寄信那只手（hands/court-packet.ts）。
  "binding-order", "tow-notice",
  // 同上；以前收到的联名签名自动带进材料（workers/gmail/signed-texts.mjs）。
  "injunctive-relief",
  // 开董事会定银行签字人（call_board_meeting 走同一个开会接口）。
  "bank-access"];
/** 能办事的：有自己页面、不是一封信的那些（纯目录的 letters 不算），加上带法院文件的。 */
export const DOING = ALL_FEATURES.filter((f) => !f.hidden && f.id !== "letters" && !REPLACED.includes(f.id) && (COURT_PAPERS.has(f.id) || !manifestById(f.id)));

/** 换成手的那几样，在单子上怎么说；挑中了缺什么，由代码问。 */
export const HANDS = [
  { id: "ask_people", what: "Ask every home, or a few named people, something on a private link of their own. They choose, sign or write; we count, remind and bring the result back. Or send every home the same note to read: we count who opened it." },
  { id: "photo_record", what: "Keep a dated photo record. Each photo they take is saved with its time and comes back here. Where they are asking a court for protection from someone or to stop work, it is the evidence book for the court, and neighbors can add what they saw." },
  MEETING,
  CLAIM,
] as const;
export const NEEDS = {
  call_board_meeting: MEETING_NEED,
  open_claim: CLAIM_NEED,
  ask_people: { en: "To start it, just say so, with the unit, name and email of each home, and your own if you have not given them yet. If you only have your own, that works too: neighbors can add themselves from a link you pass on.", zh: "要开始的话说一声就行，附上每一户的门牌、名字、邮箱；您自己的还没说过，也一起告诉我们。只有您自己的也行：您把一条链接转给邻居，他们自己加进来。" },
  photo_record: { en: "To start it, just say so, and we email you the camera link. If you have not given your name, email and state yet, add them.", zh: "要开始的话说一声就行，拍照的链接会寄给您。名字、邮箱、在哪个州还没说过的，一起告诉我们。" },
};

type Use = (name: string, args: Record<string, unknown>) => Promise<unknown>;
type Ask = { point: string; facts: string[]; letter: string; zh: boolean; /** 以前递过的，不再递。 */ had: string[]; canRemind: boolean; today: string; /** 他自己说过的话：提醒的日子要出自这里。 */ said: string; use: Use; call?: typeof gateway };
const oneLine = (x: unknown) => plain(String(x ?? "")).replace(/\s+/g, " ").trim().slice(0, 300);

/** 挑好、放好、提醒设好，返回要接在回话后面的几句。什么都没挑就是空的；出错也当没挑，不影响回话。 */
export async function beyondLetter({ point, facts, letter, zh, had, canRemind, today, said, use, call = gateway }: Ask): Promise<{ lines: string[]; /** 其中还要他开口的几句（提醒是已经设好的，不算）。 */ asks?: string[]; usd: number }> {
  const left = DOING.filter((f) => !had.includes(f.id)), free = HANDS.filter((h) => !had.includes(h.id));
  // 栏位名就是全部说明：每样一句话，用他的语言。
  const why = zh ? "one_sentence_to_them_in_chinese" : "one_sentence_to_them";
  const text = { type: "string", maxLength: 240 };
  const tool = { type: "function" as const, function: { name: "answer", description: "", parameters: { type: "object", properties: { features: { type: "array", maxItems: MOST, items: { type: "object", properties: { id: { type: "string", enum: [...free, ...left].map((f) => f.id) }, [why]: text }, required: ["id", why] } }, ...(canRemind ? { reminder: { type: "object", properties: { from: { type: "string", description: "their own words that give this date, copied exactly; empty if they gave none" }, on: { type: "string", format: "date" }, about: text, [why]: text }, required: ["from", "on", "about", why] } } : {}) }, required: ["features"] } } };
  const list = [...free.map((h) => `- ${h.id}: ${h.what}`), ...left.map((f) => `- ${f.id}: ${f.title}. ${f.what}`), ...(canRemind ? [`- reminder: On that day we write to them here or by email. Today is ${today}.`] : [])].join("\n");
  const done = [...facts.map((x) => `- ${x}`), ...(letter ? [`\n${letter}`] : [])].join("\n");
  const r = await call({ system: WHOLE_MATTER, note: "", messages: [{ role: "user", content: `Someone's matter turns on this:\n\n${point}\n\nThis was done for them:\n\n"""\n${done}\n"""\n\nAlso at hand:\n${list}\n\n${BEYOND}` }], tools: [tool] as never, model: ENGINE_MODEL, effort: "high", timeout: 50_000, maxTokens: 5000 }).catch(() => null);
  const usd = r?.usd ?? 0, asked = r?.message.tool_calls?.find((c) => c.function.name === "answer");
  if (!asked) return { lines: [], usd };
  let got: { features?: Record<string, unknown>[]; reminder?: Record<string, unknown> } = {};
  try { got = JSON.parse(asked.function.arguments || "{}"); } catch { return { lines: [], usd }; }
  const lines: string[] = [], taken = new Set<string>();
  for (const f of (Array.isArray(got.features) ? got.features : []).slice(0, MOST)) {
    const id = String(f?.id ?? ""), line = oneLine(f?.[why]);
    const hand = free.find((h) => h.id === id);
    if (hand && line && !taken.has(id)) { taken.add(id); lines.push(`${line} ${NEEDS[hand.id][zh ? "zh" : "en"]}`); continue; }
    if (!line || taken.has(id) || !left.some((x) => x.id === id)) continue;
    // 州不对、身份不对的，那边会挡下来，这句话也就不说。
    const put = (await use("offer_feature", { id }).catch(() => null)) as { shown?: boolean } | null;
    if (put?.shown) { taken.add(id); lines.push(line); }
  }
  const asks = [...lines];
  const { on, about, from } = got.reminder ?? {};
  // 信还没寄就按寄了设提醒（2026-12-27 线上）：只认他话里真给过日子的。寄出以后盯回复归寄信那条路。
  const flat = (x: string) => x.replace(/\s+/g, " ").trim().toLowerCase();
  const real = flat(String(from ?? "")).length > 3 && /\d|day|week|month|jan|feb|mar|apr|may|june?|july?|aug|sep|oct|nov|dec|天|周|月|号|日/i.test(String(from)) && flat(said).includes(flat(String(from)));
  if (canRemind && real && /^\d{4}-\d{2}-\d{2}$/.test(String(on ?? "")) && String(on) > today && oneLine(about)) {
    const set = (await use("set_reminder", { on, about: oneLine(about) }).catch(() => null)) as { set?: boolean } | null;
    // 真存下了才说。日子由代码写，免得话和存的对不上。
    if (set?.set) lines.push(zh ? `提醒已经设好，${on} 会来找您：${oneLine(got.reminder?.[why])}` : `Your reminder is set for ${on}: ${oneLine(got.reminder?.[why])}`);
  }
  return { lines, asks, usd };
}
