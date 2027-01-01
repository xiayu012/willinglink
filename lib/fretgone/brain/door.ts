// 门口（jimmy 2026-12-28：“半门禁半售货员”）：五步前面先由一个便宜的小模型看一眼，只问一件事（jimmy 2026-12-31）：
// 上网搜一下就能答好（search：他的原话直接给带搜索的模型，chat-road.ts），还是得替他这件事想一遍（think：五步）。
// 什么都答，没有回绝那一类。毛病出在分错路，不照撞到的例子一条条补规矩。
// 先写“这个人想要什么”再定类，不能省：直接定的时候，它把“EasyHOA v PayHOA”两个软件比较看成了一场官司。
// 不要写“拿不准就归哪边”：那一句让它八次里错放五次，去掉以后八次全对。
import { HELPER_MODEL } from "./engine";
import type { gateway } from "./gateway";
import { DOOR, DOOR_ASK } from "./own-words";
import { quoted } from "./case-file";

/** 搜一下就能答好的 ask 为真。没问成、答得读不懂，一律进五步：有事的人只得一句短答，比多跑一趟糟。 */
export async function atDoor(call: typeof gateway, came: string, record = ""): Promise<{ ask: boolean; usd: number }> {
  const content = `${[record, quoted(came)].filter(Boolean).join("\n\nThey just added:\n")}\n\n${DOOR_ASK}`;
  const r = await call({ model: HELPER_MODEL, why: "door", system: DOOR, note: "", messages: [{ role: "user", content }], tools: [], json: true, effort: "low", timeout: 20_000, maxTokens: 1500 }).catch(() => null);
  const text = r?.message.content ?? "";
  try {
    const got = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)) as { kind?: unknown };
    return { ask: got.kind === "search", usd: r?.usd ?? 0 };
  } catch { return { ask: false, usd: r?.usd ?? 0 }; }
}
