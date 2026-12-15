// 把一句真实的提示词拆成一个个"料"：按逗号切段，段里再按连接词切开（units.ts）。
// 只做机械拆分，不理解内容，不起名字。
import { unitsOf } from "./units";

export function splitPhrases(prompt: string): string[] {
  return unitsOf(prompt).map((u) => u.text);
}
