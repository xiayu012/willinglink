// 他问“这能不能做、凭哪一条”，车里却一样都没有时，由代码补上“请协会书面答复”（2026-12-24）。做法同 no-answer.ts：处境由判断模型认（signs.ts），认不出就不加。
// 对应 lib/fretgone/card/paths.ts 的 ask-the-board 第一步。尺子第一轮：读帖卡里这类最多的是代码什么都给不出。
// 只在车是空的时候放：那一样自己写明是最后选择，别的对口功能在就不该抢。
import { isRenter } from "@/lib/fretgone/features/home-kind";
import type { Has } from "./signs";

export type AskRule = { fork: "ask-the-board"; add: "written-answer" };

export function needsAnswer(has: Has, said: string): AskRule | null {
  if (isRenter(said) || !has("is_it_allowed")) return null;
  return { fork: "ask-the-board", add: "written-answer" };
}
