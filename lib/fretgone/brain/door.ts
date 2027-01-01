// 门口（jimmy 2026-12-28：“半门禁半售货员”）：五步前面先由一个便宜的小模型看一眼，只分两类。
// 要办事、或要替他拿主意的大事（done）进五步；其余（answer）他的原话直接给带搜索的模型（chat-road.ts）。
// jimmy 2026-12-31 取消了“不归我们、回绝”那一类：我们是搜索引擎，什么都答；一个 8.8% 储备金的买房问题曾被推出门外。
// 先写“这个人想要什么”再定类，不能省：直接定的时候，它把“EasyHOA v PayHOA”两个软件比较看成了一场官司。
// 不要写“拿不准就归哪边”：那一句让它八次里错放五次，去掉以后八次全对。
import { HELPER_MODEL } from "./engine";
import type { gateway } from "./gateway";
import { DOOR, DOOR_ASK } from "./own-words";
import { quoted } from "./case-file";

/** 只要个答案的 ask 为真。没问成、答得读不懂，一律进五步：有事的人只得一句短答，比多跑一趟糟。 */
export async function atDoor(call: typeof gateway, came: string, record = ""): Promise<{ ask: boolean; usd: number }> {
  const content = `${[record, quoted(came)].filter(Boolean).join("\n\nThey just added:\n")}\n\n${DOOR_ASK}`;
  const r = await call({ model: HELPER_MODEL, why: "door", system: DOOR, note: "", messages: [{ role: "user", content }], tools: [], json: true, effort: "low", timeout: 20_000, maxTokens: 1500 }).catch(() => null);
  const text = r?.message.content ?? "";
  try {
    const got = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)) as { kind?: unknown };
    return { ask: got.kind === "answer", usd: r?.usd ?? 0 };
  } catch { return { ask: false, usd: r?.usd ?? 0 }; }
}
