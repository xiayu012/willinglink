// 预制菜换做法（jimmy 2026-12-31 批的计划）：备的是食材，不是整道菜。
// 单子上给的是每张卡的结论本身，不是一句“它管什么”：只给问题时，模型把沾边的都挑上（2026-12-31 第一、二关）。
// 模型只听、不下结论：列出他问的每件事、各是哪几个问题（topics 就是卡上那句问题），逐项事实答 yes / no / not said 并抄他的原话。
// 代码核对原话真在他文里（不在就当没说），再按条件搭卡：条件全对上的才用，没说的写成“如果……”并问他，对不上的一条也进不来。
// 他问的事里没有卡管得着的，交回来现查（uncovered），别的照用。
import { quoted } from "./case-file";
import { ENGINE_MODEL } from "./engine";
import type { gateway } from "./gateway";

/** 一项事实：问模型的那句，和“如果……”里说的那半句。 */
export const FACTS = {
  condo: ["Is their home a condominium (not a house or townhome in a homeowners association)?", "the home is a condominium"],
  hearing_notice: ["Have they received a written notice of a hearing about a fine or suspension?", "they have a written notice of a hearing"],
  hearing_held: ["Has a hearing before a committee already been held?", "a hearing has already been held"],
  records_requested: ["Have they made a written request (including e-mail) for records or documents?", "they requested the records in writing"],
  application_denied: ["Has the association refused their application to build or change something?", "the association refused the application"],
  about_fines: ["Is a fine or suspension at issue (threatened, imposed, or claimed to be allowed)?", "a fine or suspension is at issue"],
  own_change: ["Is it about the look of their own home or lot, or something they want to build, plant, keep or change there?", "it is about their own home or lot"],
  wants_records: ["Do they want to see or get records or documents from the association?", "they want records"],
  owes_money: ["Does the association say they owe it money?", "the association says they owe money"],
  lien_recorded: ["Has the association already recorded or filed a lien against their home?", "a lien has been recorded"],
} as const;
export type Fact = keyof typeof FACTS;

export type Card = { id: string; about: string; need: Partial<Record<Fact, "yes" | "no">>; /** 这张卡管的是什么事：这几项他得明说是，没说就不用（2026-12-31 第一关：停车牌的帖子被配上了建筑审批卡）。 */ when?: Fact[]; result: string; todo: string; cite: string; url: string; law: string; letter?: string };
export type Said = { value: "yes" | "no" | "not said"; words: string };
export type Heard = { asks: { ask: string; topics: string[] }[]; facts: Record<Fact, Said> };

export const LISTEN_ASK = "List each thing they ask. Then answer each fact below: yes, no or not said, with their own words.";

export const listenPrompt = (own: string, cards: Card[]) => [
  quoted(own),
  LISTEN_ASK,
  `Facts:\n${Object.entries(FACTS).map(([id, [q]]) => `${id}: ${q}`).join("\n")}`,
  `Rules of law we have checked. For each thing they ask, give only the ids whose rule itself answers it; a rule that is merely about the same subject does not count, and give none if no rule answers it.\n${cards.map((c) => `${c.id}: ${c.result}`).join("\n")}`,
  'Answer as JSON: {"asks":[{"ask":"<the thing>","topics":["<id>"]}],"facts":{"<fact id>":{"value":"yes|no|not said","words":"<their exact words, empty if not said>"}}}',
].join("\n\n");

const flat = (x: string) => x.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/** 读模型的回答。原话不在他文里的，当没说。读不懂交回空。 */
export function readHeard(raw: string, own: string, cards: Card[]): Heard | undefined {
  let got: { asks?: unknown; facts?: Record<string, { value?: unknown; words?: unknown }> };
  try { got = JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1)); } catch { return undefined; }
  if (!Array.isArray(got.asks) || !got.asks.length) return undefined;
  const whole = flat(own), known = new Set(cards.map((c) => c.id));
  const asks = (got.asks as { ask?: unknown; topics?: unknown }[]).map((a) => ({ ask: String(a.ask ?? ""), topics: Array.isArray(a.topics) ? a.topics.map(String).filter((t) => known.has(t)) : [] }));
  const facts = Object.fromEntries((Object.keys(FACTS) as Fact[]).map((id) => {
    const x = got.facts?.[id], value = x?.value === "yes" || x?.value === "no" ? x.value : "not said", words = String(x?.words ?? "");
    return [id, value !== "not said" && flat(words) && whole.includes(flat(words)) ? { value, words } : { value: "not said", words: "" }];
  })) as Record<Fact, Said>;
  return { asks, facts };
}

export type Used = { card: Card; /** 还不知道的条件：这张卡只能说成“如果……”。 */ ifs: Fact[] };
export type Assembled = { used: Used[]; uncovered: string[] };

export function assemble(heard: Heard, cards: Card[]): Assembled {
  // 他明说是 condo 的用 718 章的卡，别的用 720 章的。
  const chapter = heard.facts.condo.value === "yes" ? "718." : "720.", used = new Map<string, Used>(), uncovered: string[] = [];
  for (const { ask, topics } of heard.asks) {
    let answered = false;
    for (const card of cards.filter((c) => c.cite.includes(chapter) && topics.includes(c.id))) {
      const need = Object.entries(card.need) as [Fact, "yes" | "no"][];
      if (card.when?.some((f) => heard.facts[f].value !== "yes")) continue;
      if (need.some(([f, v]) => heard.facts[f].value !== "not said" && heard.facts[f].value !== v)) continue;
      used.set(card.id, { card, ifs: need.filter(([f]) => heard.facts[f].value === "not said").map(([f]) => f) });
      answered = true;
    }
    if (!answered) uncovered.push(ask);
  }
  return { used: [...used.values()], uncovered };
}

export async function listen(call: typeof gateway, own: string, cards: Card[]): Promise<{ heard?: Heard; usd: number }> {
  const r = await call({ model: ENGINE_MODEL, why: "listen", system: "", note: "", messages: [{ role: "user", content: listenPrompt(own, cards) }], tools: [], json: true, effort: "low", timeout: 30_000, maxTokens: 3000 }).catch(() => null);
  return { heard: r ? readHeard(r.message.content ?? "", own, cards) : undefined, usd: r?.usd ?? 0 };
}
