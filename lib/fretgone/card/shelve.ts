// 购物车收口（2026-12-24，线上五题之后）：整个车最多三样，谁放的都算（卡、挑功能、代码点名、聊天 AI）。
// 1. “请书面答复”“让经理回话”是通用的信：车里已有一封向协会提具体请求的信，就不再放；两封通用的只留前面那封。
// 2. 直接办事的信在前，拍照取证其次，通用信和法院调解这类备选最后；同一档保持原来的先后。
// 3. 超出三样的不丢：调用方记着，前面的办完了再递出来。
// 4. 上一轮已经在车里的不挪位置（手机上“开始”按钮不能跟着跳）：第 2 条只决定新进车的先后，它们排在后面。
import { manifestById } from "@/lib/fretgone/features/registry";
import { MOST } from "./cart";

const GENERIC = ["written-answer", "owner-request"];
const EVIDENCE = ["photo-log", "inspection"];
const BACKUP = [...GENERIC, "injunctive-relief", "urgent-stop", "court-records", "binding-order", "idr", "adr"];
// 自己写页面、里面有给协会那封信的功能。
const PAGES_TO_ASSOCIATION = ["who-handles", "neighbor-rules", "neighbor-leak", "financial-obligations", "court-records"];

function asksTheAssociation(id: string): boolean {
  if (GENERIC.includes(id)) return false;
  return PAGES_TO_ASSOCIATION.includes(id) || /^(board|manager|every director)\b/i.test(manifestById(id)?.recipient ?? "");
}

const tier = (id: string) => (BACKUP.includes(id) ? 2 : EVIDENCE.includes(id) ? 1 : 0);

// drafted：已经写成信、不在车里的几样。写过向协会提具体请求的信，通用的那封同样不再放（2026-12-24 线上屋顶题：维修信写好了，车里还摆着“请书面答复”）。
// asked：聊天 AI 这一轮自己放进来、话里会提到的，排在第一样后面（2026-12-24 二十帖 18xnomu：话里说信放进车了，车里没有）。
// adds：卡往上加的那几样（拍照取证等），和挑功能补位的第二、三名争位子时它们在前（2026-12-24 线上租客漏水：补位的挤掉了拍照）。
export function shelve(ids: string[], before: string[] = [], drafted: string[] = [], adds: string[] = [], asked: string[] = []): { shown: string[]; held: string[] } {
  const specific = [...ids, ...drafted].some(asksTheAssociation);
  const firstGeneric = ids.find((id) => GENERIC.includes(id));
  // “请书面答复”是万能项：车里有任何别的信就不放它，不许顶替或挤掉具体的信（2026-12-24 线上）。
  const otherLetter = [...ids, ...drafted].some((id) => !GENERIC.includes(id) && !EVIDENCE.includes(id));
  const kept = [...new Set(ids)].filter((id) => !GENERIC.includes(id) || (!specific && id === firstGeneric && !(id === "written-answer" && otherLetter)));
  const stay = before.filter((id) => kept.includes(id));
  const rank = (id: string) => (id === ids[0] ? -2 : asked.includes(id) ? -1 : adds.includes(id) ? 0 : tier(id));
  const fresh = kept.filter((id) => !stay.includes(id)).sort((a, b) => (asked.length ? rank(a) - rank(b) : (adds.includes(a) ? 0 : tier(a)) - (adds.includes(b) ? 0 : tier(b))));
  // 上一轮的卡不挪位置；满了的时候，话里提到的那张仍要在车里，换掉最后一张。
  let ordered = [...stay, ...fresh];
  for (const id of asked) if (ordered.indexOf(id) >= MOST) ordered = [...ordered.slice(0, MOST - 1).filter((x) => x !== id), id, ...ordered.slice(MOST - 1).filter((x) => x !== id)];
  return { shown: ordered.slice(0, MOST), held: ordered.slice(MOST) };
}
