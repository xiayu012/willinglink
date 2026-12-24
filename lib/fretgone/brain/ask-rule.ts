// 他问“这能不能做、凭哪一条”，车里却一样都没有时，由代码补上“请协会书面答复”（2026-12-24）。做法同 no-answer.ts：只看本人自己的话，认不出就不加。
// 对应 lib/fretgone/card/paths.ts 的 ask-the-board 第一步。尺子第一轮：读帖卡里这类最多的是代码什么都给不出。
// 只在车是空的时候放：那一样自己写明是最后选择，别的对口功能在就不该抢。
import { isRenter } from "@/lib/fretgone/features/home-kind";

export type AskRule = { fork: "ask-the-board"; add: "written-answer" };

const ASSOCIATION = /\b(hoa|h\.o\.a|poa|coa|association|condo(minium)?|board|townho\w+|subdivision|management company|property manager)\b|协会|董事会|业委会|物业/i;
const ASKS = /\b(is (this|that|it) (even )?(legal|allowed)|(are|is) (they|the (hoa|board|association|manager\w*)|my (hoa|board|association)) (even )?(allowed|permitted) to|can (they|the (hoa|board|association|manager\w*)|my (hoa|board|association)) (really |actually |even |legally )?(do|make|force|require|charge|fine|ban|tow|enter|change|stop|take)\b|(what|which) (rule|section|law)\b|where (does it say|is (that|it) written))|(这|那)?(样)?合法吗|凭什么|有权(利)?.{0,12}吗|哪一条(规定)?/i;

export function needsAnswer(said: string): AskRule | null {
  if (!ASSOCIATION.test(said) || isRenter(said) || !ASKS.test(said)) return null;
  return { fork: "ask-the-board", add: "written-answer" };
}
