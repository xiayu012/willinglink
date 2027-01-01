// 门口（jimmy 2026-12-28：“半门禁半售货员”）：五步前面先由一个便宜的小模型看一眼。能办的，它闭嘴，直接放进五步；办不了的，由它回绝，只在这时开口。
// 为什么要有：五步一定会做出点什么。4.9 万个帖子里随机抽五个，波多黎各募捐的那个也给写了一封信。五步的问话不动，在门口拦（jimmy：把步骤改写是“把一个好东西给它扭曲一下”）。
// 先写“这个人想要什么”再定放不放，不能省：直接定的时候，它把“EasyHOA v PayHOA”两个软件比较看成了一场官司。
// 不要写“拿不准就放进来”：那一句让它八次里错放五次，去掉以后八次全对。
// 第三条路（jimmy 2026-12-31）：不归我们办、只是想知道协会是怎么回事的（ask），不回绝，也不进五步：他的原话直接给带搜索的模型（chat-road.ts）。
import { HELPER_MODEL } from "./engine";
import type { gateway } from "./gateway";
import { DOOR, DOOR_ASK } from "./own-words";
import { quoted } from "./case-file";

/** 不放进去的，交回它回绝的那句；放进去的交回空；只是打听的 ask 为真。没问成、答得读不懂，一律放进去：有事的人被挡在外面，比多跑一趟糟。 */
export async function atDoor(call: typeof gateway, came: string, record = ""): Promise<{ no: string; ask: boolean; usd: number }> {
  const content = `${[record, quoted(came)].filter(Boolean).join("\n\nThey just added:\n")}\n\n${DOOR_ASK}`;
  const r = await call({ model: HELPER_MODEL, why: "door", system: DOOR, note: "", messages: [{ role: "user", content }], tools: [], json: true, effort: "low", timeout: 20_000, maxTokens: 1500 }).catch(() => null);
  const text = r?.message.content ?? "";
  try {
    const got = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)) as { ours?: unknown; ask?: unknown; say?: unknown };
    const ask = got.ours === false && got.ask === true;
    return { no: got.ours === false && !ask && typeof got.say === "string" ? got.say.trim() : "", ask, usd: r?.usd ?? 0 };
  } catch { return { no: "", ask: false, usd: r?.usd ?? 0 }; }
}
