import { ALL_FEATURES, manifestById } from "@/lib/fretgone/features/registry";
import type { CartItem } from "./brain";
import { handCard } from "./hand-cards";
import { ENGINE_MODEL, plain } from "./engine";
import { stateCode } from "./law-search";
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
/** 认出问过没有用的那一截：每种说法里都有它（case-file.ts askedFor）。整句由 need 现拼。 */
export const NEEDS = {
  call_board_meeting: { en: MEETING_NEED.en.split(",").slice(0, 2).join(","), zh: MEETING_NEED.zh.split("，")[0] },
  open_claim: { en: CLAIM_NEED.en.split(",").slice(0, 2).join(","), zh: CLAIM_NEED.zh.split("，")[0] },
  ask_people: { en: "neighbors can add themselves from a link you pass on", zh: "您把一条链接转给邻居" },
  photo_record: { en: "and we email you the camera link", zh: "拍照的链接会寄给您" },
};

const CODES = " AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY DC PR GU VI MP AS ";
/** 他自己的话里已经给过什么。只认有把握的写法；认不出的照旧问。 */
export function given(words: string, byMail = false) {
  const w = words.replace(/[^A-Za-z]+/g, " ").trim().split(" ");
  const state = w.some((_, i) => [1, 2, 3].some((n) => { const x = w.slice(i, i + n).join(" "); return x.length > 2 && Boolean(stateCode(x)); }))
    || /\bD\.C\.|\bDC\b/.test(words) || [...words.matchAll(/(?:\[|,\s*|\b[Ii]n\s+)([A-Z]{2})\b/g)].some((m) => CODES.includes(` ${m[1]} `))
    || /(阿拉巴马|阿拉斯加|亚利桑那|阿肯色|加州|加利福尼亚|科罗拉多|康涅狄格|特拉华|佛罗里达|佛州|佐治亚|夏威夷|爱达荷|伊利诺|印第安纳|爱荷华|堪萨斯|肯塔基|路易斯安那|缅因|马里兰|麻省|马萨诸塞|密歇根|明尼苏达|密西西比|密苏里|蒙大拿|内布拉斯加|内华达|新罕布什尔|新泽西|新墨西哥|纽约|北卡|北达科他|俄亥俄|俄克拉荷马|俄勒冈|宾夕法尼亚|宾州|罗德岛|南卡|南达科他|田纳西|德州|得州|德克萨斯|犹他|佛蒙特|弗吉尼亚|华盛顿|西弗吉尼亚|威斯康星|怀俄明)/.test(words);
  return {
    email: byMail || /[\w.+%-]+@[\w-]+(?:\.[\w-]+)+/.test(words),
    state,
    name: /\b[Mm]y name is [A-Z]|我叫|我的名字/.test(words) || /(?:^|\n)\s*(?:Sincerely|Thanks|Thank you|Regards|Best),?[ \t]*\n\s*[A-Z][a-z]+/.test(words),
  };
}
const listed = (x: string[]) => (x.length > 1 ? `${x.slice(0, -1).join(", ")} and ${x.at(-1)}` : x[0] ?? "");
/** 开办那一句：只点名真缺的。 */
export function need(id: keyof typeof NEEDS, has: ReturnType<typeof given>, zh: boolean): string {
  if (id === "call_board_meeting") return !has.email ? MEETING_NEED[zh ? "zh" : "en"] : zh ? "要开这个会的话说一声，附上其他董事的邮箱；时间可以不说。您确认之前，不会联系任何董事。" : "To set up the meeting, just say so, with the other directors' emails. A time is optional. No director hears from us until you confirm.";
  const miss = (id === "open_claim" ? (["email", "state"] as const) : (["name", "email", "state"] as const)).filter((k) => !has[k]);
  const en = listed(miss.map((k) => k)), cn = miss.map((k) => ({ name: "名字", email: "邮箱", state: "在哪个州" })[k]).join("、");
  if (id === "open_claim") return zh ? `要开索赔案的话说一声${cn ? `，附上${cn}` : ""}。您点头之前不会联系协会。` : `To open the claim file, just say so${en ? `, with your ${en}` : ""}. The association hears nothing until you approve it.`;
  if (id === "photo_record") return zh ? `要开始的话说一声就行，拍照的链接会寄给您。${cn ? `请一起告诉我们${cn}。` : ""}` : `To start it, just say so, and we email you the camera link.${en ? ` Add your ${en}.` : ""}`;
  const own = [!has.name && "name", !has.email && "email"].filter(Boolean) as string[];
  return zh ? `要开始的话说一声就行，附上您自己家的门牌${own.length ? `、您的${own.map((k) => (k === "name" ? "名字" : "邮箱")).join("、")}` : ""}。别家的不用您填：您把一条链接转给邻居，他们自己加进来。` : `To start it, just say so, with your own unit or address${own.length ? `, ${listed(own.map((k) => `your ${k}`))}` : ""}. You need no one else's details: neighbors can add themselves from a link you pass on.`;
}

type Use = (name: string, args: Record<string, unknown>) => Promise<unknown>;
type Ask = { point: string; facts: string[]; letter: string; zh: boolean; /** 以前递过的，不再递。 */ had: string[]; canRemind: boolean; today: string; use: Use; call?: typeof gateway; /** 他这一轮自己的话。 */ wrote?: string; /** 他以前几轮说的。 */ earlier?: string[]; /** 邮件来的：邮箱不用再问。 */ byMail?: boolean; /** 有购物车的地方（网页）：几只手摆成卡，话里不再接那一句。 */ cart?: boolean };
const oneLine = (x: unknown) => plain(String(x ?? "")).replace(/\s+/g, " ").trim().slice(0, 300);
/** 太长的一句不拦腰截断：退到最后一个说完的句子，一句都没说完就不递（2026-12-27 草坪案：“failed to satisfy a To start it”）。 */
export const wholeLine = (x: unknown) => { const t = plain(String(x ?? "")).replace(/\s+/g, " ").trim(); return t.length <= 300 ? t : (/^.*[.!?。！？]/.exec(t.slice(0, 300))?.[0] ?? ""); };

/** 挑好、放好、提醒设好，返回要接在回话后面的几句。什么都没挑就是空的；出错也当没挑，不影响回话。 */
export async function beyondLetter({ point, facts, letter, zh, had, canRemind, today, use, call = gateway, wrote = "", earlier = [], byMail, cart }: Ask): Promise<{ lines: string[]; cards?: CartItem[]; /** 其中还要他开口的几句（提醒是已经设好的，不算）。 */ asks?: string[]; usd: number }> {
  const left = DOING.filter((f) => !had.includes(f.id)), free = HANDS.filter((h) => !had.includes(h.id));
  if (!left.length && !free.length && !canRemind) return { lines: [], usd: 0 };
  // 栏位名就是全部说明：每样一句话，用他的语言。叫 to_them 时，它把要问邻居的话写给了他（2026-12-27 亚利桑那物业经理帖）。
  const why = zh ? "one_sentence_to_this_person_in_chinese" : "one_sentence_to_this_person";
  const text = { type: "string", maxLength: 240 };
  const line = { ...text, description: "Said to the person who wrote to us, as \"you\": what this would do for them here. Not the message others would get." };
  const tool = { type: "function" as const, function: { name: "answer", description: "", parameters: { type: "object", properties: { features: { type: "array", items: { type: "object", properties: { id: { type: "string", enum: [...free, ...left].map((f) => f.id).concat(free.length || left.length ? [] : ["none"]) }, [why]: line }, required: ["id", why] } }, ...(canRemind ? { reminder: { type: "object", properties: { on: { type: "string", format: "date" }, about: text, [why]: text }, required: ["on", "about", why] } } : {}) }, required: ["features"] } } };
  const list = [...free.map((h) => `- ${h.id}: ${h.what}`), ...left.map((f) => `- ${f.id}: ${f.title}. ${f.what}`), ...(canRemind ? [`- reminder: On that day we write to them here or by email. Today is ${today}.`] : [])].join("\n");
  const done = [...facts.map((x) => `- ${x}`), ...(letter ? [`\n${letter}`] : [])].join("\n");
  const theirs = wrote.trim().slice(0, 8000);
  const r = await call({ why: "beyond", system: WHOLE_MATTER, note: "", messages: [{ role: "user", content: `${theirs ? `"""\n${theirs}\n"""\n\n` : ""}Someone's matter turns on this:\n\n${point}\n\nThis was done for them:\n\n"""\n${done}\n"""\n\nAlso at hand:\n${list}\n\n${BEYOND}` }], tools: [tool] as never, model: ENGINE_MODEL, effort: "high", timeout: 50_000, maxTokens: 5000 }).catch(() => null);
  const usd = r?.usd ?? 0, asked = r?.message.tool_calls?.find((c) => c.function.name === "answer");
  if (!asked) return { lines: [], usd };
  let got: { features?: Record<string, unknown>[]; reminder?: Record<string, unknown> } = {};
  try { got = JSON.parse(asked.function.arguments || "{}"); } catch { return { lines: [], usd }; }
  const lines: string[] = [], cards: CartItem[] = [], taken = new Set<string>();
  for (const f of (Array.isArray(got.features) ? got.features : [])) {
    const id = String(f?.id ?? ""), line = wholeLine(f?.[why]);
    const hand = free.find((h) => h.id === id);
    if (hand && line && !taken.has(id)) { taken.add(id); if (cart) cards.push(handCard(id, zh, line)); else lines.push(`${line} ${need(hand.id, given([...earlier, wrote].join("\n"), byMail), zh)}`); continue; }
    if (!line || taken.has(id) || !left.some((x) => x.id === id)) continue;
    // 州不对、身份不对的，那边会挡下来，这句话也就不说。
    const put = (await use("offer_feature", { id }).catch(() => null)) as { shown?: boolean } | null;
    if (put?.shown) { taken.add(id); lines.push(line); }
  }
  const asks = [...lines];
  const { on, about } = got.reminder ?? {};
  if (canRemind && /^\d{4}-\d{2}-\d{2}$/.test(String(on ?? "")) && String(on) > today && oneLine(about)) {
    const set = (await use("set_reminder", { on, about: oneLine(about) }).catch(() => null)) as { set?: boolean } | null;
    // 真存下了才说。日子由代码写，免得话和存的对不上。
    if (set?.set) lines.push(zh ? `提醒已经设好，${on} 会来找您：${oneLine(got.reminder?.[why])}` : `Your reminder is set for ${on}: ${oneLine(got.reminder?.[why])}`);
  }
  return { lines, asks, ...(cards.length ? { cards } : {}), usd };
}
