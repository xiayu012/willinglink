// 事情该到每一户手里、车里却只有他个人那封信时，由代码补上那一步（2026-12-24）。处境由判断模型认（signs.ts），认不出就不加，宁可漏。
// 三种：花钱或改规矩要全体表态；别的户也遇到；选举罢免要按户追票。路本身在 lib/fretgone/card/paths.ts。
import { isRenter } from "@/lib/fretgone/features/home-kind";
import type { Has } from "./signs";

export type EveryHome = {
  fork: "put-it-to-every-home" | "others-have-it-too" | "run-the-vote";
  /** 放进车里的那一步 */
  add: string;
  /** 车里或写过的信里已经有其中一样，就不用补 */
  has: readonly string[];
};

export function needsEveryHome(has: Has, said: string): EveryHome | null {
  if (isRenter(said)) return null;
  if (has("collecting_votes")) return { fork: "run-the-vote", add: "petition", has: ["petition"] };
  // 担心点票做手脚：放各方认领那张单子，上面有现成的监票清单。
  if (has("watch_count")) return { fork: "run-the-vote", add: "who-handles", has: ["who-handles", "hold-election"] };
  if (has("owners_not_asked")) return { fork: "put-it-to-every-home", add: "ask-owners", has: ["ask-owners", "amendment-vote", "special-assessment-vote"] };
  if (has("others_too")) return { fork: "others-have-it-too", add: "ask-owners", has: ["ask-owners", "group-action", "petition", "who-handles"] };
  return null;
}
