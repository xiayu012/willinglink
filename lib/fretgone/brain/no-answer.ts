// 他写过信、对方不回，车里却没有下一步时，由代码补上（2026-12-24）。做法同 every-home.ts：处境由判断模型认（signs.ts），认不出就不加。
// 对应 lib/fretgone/card/paths.ts 的 they-did-not-answer（帖子库里“信发了对方不理、没有下一步”那两类）。
import { isRenter } from "@/lib/fretgone/features/home-kind";
import type { Has } from "./signs";

export type NoAnswer = {
  fork: "they-did-not-answer";
  /** 按先后试：州不够的用后一个 */
  add: readonly ["idr", "written-answer"];
  /** 车里已经有其中一样，就不用补（这几样自己带着催办或下一步） */
  has: readonly string[];
};

const HAS = ["idr", "adr", "written-answer", "records", "repair", "board-conduct", "authority-request"] as const;

export function needsChase(has: Has, said: string): NoAnswer | null {
  if (isRenter(said) || !has("no_reply")) return null;
  return { fork: "they-did-not-answer", add: ["idr", "written-answer"], has: HAS };
}
