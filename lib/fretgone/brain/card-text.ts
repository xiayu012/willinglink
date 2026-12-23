// 购物车卡片上给人看的字（2026-12-21 jimmy 手机截图：卡片把给 AI 看的整段英文说明贴了出来）。一个标题、一句话。
// 中文手写在 card-zh/，一个功能一个文件；英文用功能自己的短卡片字，没有的用标题加 what。
import { manifestById } from "@/lib/fretgone/features/registry";
import { ZH } from "./card-zh";

export function cardText(id: string, title: string, what: string): { title: string; what: string; zh?: { title: string; what: string } } {
  const card = manifestById(id)?.card;
  const zh = ZH[id];
  return { title: card?.button || title, what: card?.text || what, ...(zh ? { zh: { title: zh[0], what: zh[1] } } : {}) };
}
