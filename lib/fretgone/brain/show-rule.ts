// 对方下通知、罚款或记账找上他，车里却没有回这一下的那封信时，由代码补上（2026-12-24）。做法同 every-home.ts：处境由判断模型认（signs.ts），认不出就不加。
// 对应 lib/fretgone/card/paths.ts 里 show-me-the-rule 的第一步“要条款原文和通过记录”（帖子库里这一类 52 帖）。
import { isRenter } from "@/lib/fretgone/features/home-kind";
import type { Has } from "./signs";

export type ShowRule = {
  fork: "show-me-the-rule";
  add: "fine-dispute" | "account-dispute" | "violation-response";
  has: readonly string[];
};

const HAS = ["fine-dispute", "account-dispute", "violation-response", "records"] as const;

export function needsTheRule(has: Has, said: string): ShowRule | null {
  if (isRenter(said)) return null;
  const add = has("fined") ? "fine-dispute" : has("noticed") ? "violation-response" : has("charged") ? "account-dispute" : null;
  return add && { fork: "show-me-the-rule", add, has: HAS };
}
