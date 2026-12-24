// 他写过信、对方不回，车里却没有下一步时，由代码补上（2026-12-24）。做法同 every-home.ts：只看本人自己的话，认不出就不加。
// 对应 lib/fretgone/card/paths.ts 的 they-did-not-answer（帖子库里“信发了对方不理、没有下一步”那两类）。
import { isRenter } from "@/lib/fretgone/features/home-kind";

export type NoAnswer = {
  fork: "they-did-not-answer";
  /** 按先后试：州不够的用后一个 */
  add: readonly ["idr", "written-answer"];
  /** 车里已经有其中一样，就不用补（这几样自己带着催办或下一步） */
  has: readonly string[];
};

const ASSOCIATION = /\b(hoa|h\.o\.a|poa|coa|association|condo(minium)?|board|townho\w+|subdivision|management company|property manager)\b|协会|董事会|业委会|物业/i;
/** 他自己开过口。 */
const ASKED = /\b(i|we)('ve| have| had| already| also| then| just)* (sent|emailed|e-mailed|wrote|written|mailed|asked|submitted|filed|requested|called and emailed)\b|\b(my|our) (\w+ )?(letter|e-?mails?|request|certified mail|application)\b|我(们)?.{0,10}(发了|寄了|写了|提交了|问过|催过)/i;
const SILENT = /\bno (response|reply|answer|one (has )?(responded|replied|answered|got back))\b|\b(never|not|haven'?t|hasn'?t|have not|has not|didn'?t|did not) (\w+ )?(responded|replied|answered|heard (back|anything)|gotten (a )?(response|reply|answer)|received (a |any )?(response|reply|answer)|got back)\b|\b(ignor(ed|ing)|no word from|radio silence|crickets)\b|(没(有)?(任何)?(人)?(回复|回应|答复|回信|理))|不回(复|信)|石沉大海/i;

const HAS = ["idr", "adr", "written-answer", "records", "repair", "board-conduct", "authority-request"] as const;

export function needsChase(said: string): NoAnswer | null {
  if (!ASSOCIATION.test(said) || isRenter(said) || !ASKED.test(said) || !SILENT.test(said)) return null;
  return { fork: "they-did-not-answer", add: ["idr", "written-answer"], has: HAS };
}
