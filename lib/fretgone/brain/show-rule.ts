// 对方下通知、罚款或记账找上他，车里却没有回这一下的那封信时，由代码补上（2026-12-24）。做法同 every-home.ts：只看本人自己的话，认不出就不加。
// 对应 lib/fretgone/card/paths.ts 里 show-me-the-rule 的第一步“要条款原文和通过记录”（帖子库里这一类 52 帖）。
import { isRenter } from "@/lib/fretgone/features/home-kind";

export type ShowRule = {
  fork: "show-me-the-rule";
  add: "fine-dispute" | "account-dispute" | "violation-response";
  has: readonly string[];
};

const ASSOCIATION = /\b(hoa|h\.o\.a|poa|coa|association|condo(minium)?|board|townho\w+|subdivision|cc&rs?)\b|协会|董事会|业委会|物业|公寓/i;
// “收到”那几种要主语是他自己：邻居收到的不算。
const GOT = "((?<=\\b(i|we)( have| just| then| also| recently|'ve){0,2} )(got|gotten|received)|sent (me|us)|gave (me|us)|issued (me|us)|mailed (me|us)|hit (me|us) with|slapped (me|us) with|left (me|us))";
const FINED = new RegExp(
  `\\b(fined|fining) (me|us)\\b|\\b(i|we) (was|were|am|are|got|have been|has been|'ve been) (being )?fined\\b|\\b${GOT}\\b[^.!?\\n]{0,40}\\bfines?\\b(?! print)|(?<!邻居|别人|他|她)(被|收到)[^。！？\\n]{0,10}罚(款|单)|罚(了)?我`, "i");
const CHARGED = new RegExp(
  `\\b(charged|charging|billed|billing) (me|us)\\b|\\b(added|put|posted)\\b[^.!?\\n]{0,40}\\b(to|on) (my|our) (account|ledger|balance)\\b|\\b(my|our) (account|ledger)\\b[^.!?\\n]{0,40}\\b(shows?|has)\\b[^.!?\\n]{0,30}\\b(fees?|charges?|balance)\\b|扣了?我[^。！？\\n]{0,8}(费|钱)|收我[^。！？\\n]{0,8}费`, "i");
const NOTICED = new RegExp(
  `\\b${GOT}\\b[^.!?\\n]{0,40}\\b(violation|citation|cease and desist|compliance (letter|notice)|warning letter)\\b|\\b(cited|citing) (me|us)\\b|\\b(my|our) [^.!?\\n]{0,40}\\b(is|are) (a |in )violation\\b|\\b(says?|saying|claims?|claiming) (that )?(i|we|my \\w+|our \\w+) (am|are|is) (in )?(a )?violation\\b|(?<!邻居|别人|他|她)(收到|寄来)[^。！？\\n]{0,10}(违规|整改)(通知|信)?|说我[^。！？\\n]{0,8}违规`, "i");
/** 还没发生、只是担心，或发生在别人身上。 */
const NOT_YET = /\b(not|never|haven'?t|hasn'?t|didn'?t|without)\b[^.!?\n]{0,20}\b(fined|charged|billed|cited|received|gotten|got)\b|还没(有)?(收到|被)/i;

const HAS = ["fine-dispute", "account-dispute", "violation-response", "records"] as const;

export function needsTheRule(said: string): ShowRule | null {
  if (!ASSOCIATION.test(said) || isRenter(said)) return null;
  const mine = said.split(/(?<=[.!?。！？])\s*|\n+/).filter((s) => !NOT_YET.test(s));
  const add = mine.some((s) => FINED.test(s)) ? "fine-dispute" : mine.some((s) => NOTICED.test(s)) ? "violation-response" : mine.some((s) => CHARGED.test(s)) ? "account-dispute" : null;
  return add && { fork: "show-me-the-rule", add, has: HAS };
}
