// 法条管哪种房子、哪种身份（2026-12-24 二十帖测试：佛州独栋小区题，回话说“挂号信起算佛州 30 天答复”，那是只管公寓业主的 §718.112(2)(a)2）。
// 条号和期限读到过还不够：读到的是别人那部法，一样不能说。对不上的整句不发。宁漏不错：认不出他住哪种时，只拦下面“必须先确认”的那几条。
import { sentences } from "./cited";
import { homeKind, isBuyer, isRenter } from "@/lib/fretgone/features/home-kind";
import { stateNamed } from "./states";

type Rule = {
  /** 这一句在说这条法 */
  says: RegExp;
  /** 只管哪种房子 */
  only: "condo" | "hoa";
  /** 他住哪种没说清时也拦：说错了会让人花钱、干等 */
  mustKnow?: boolean;
  state?: string;
  /** 只给业主的权利：租客、买家不能说 */
  ownersOnly?: boolean;
};

const RULES: Rule[] = [
  // 只管一种房子的章节。
  { says: /§\s*718\.|\bchapter 718\b|\b718\.\d{3}\b/i, only: "condo" },
  { says: /§\s*720\.|\bchapter 720\b|\b720\.\d{3}\b/i, only: "hoa" },
  // 没写条号、直接说“公寓法”的（2026-12-24 二十帖 997zis：独栋小区题回话说 Florida condo law）。
  { says: /\bcondo(minium)? (law|act|statute)s?\b/i, only: "condo" },
  { says: /§\s*47C-|\bchapter 47C\b/i, only: "condo" },
  { says: /§\s*47F-|\bchapter 47F\b/i, only: "hoa" },
  { says: /§\s*(5311\.|515A\.|339-|55\.1-19)/i, only: "condo" },
  { says: /§\s*(5312\.|55\.1-18)/i, only: "hoa" },
  // 佛州“挂号信起 30 天内必须书面答复”只在公寓法里。
  { says: /(?=[\s\S]*certified mail)(?=[\s\S]*30[- ]day|[\s\S]*30 days)/i, only: "condo", mustKnow: true, state: "florida", ownersOnly: true },
];

/** 这一句说的法管不管他。他的话里认房子和身份；句子自己写明“如果是公寓/小区”的照放。 */
export function misapplied(sentence: string, said: string): boolean {
  const kind = homeKind(said);
  const states = stateNamed(said).map((s) => s.toLowerCase());
  return RULES.some((r) => {
    if (!r.says.test(sentence)) return false;
    if (r.state && !states.includes(r.state) && !new RegExp(r.state, "i").test(sentence)) return false;
    if (r.state && states.length && !states.includes(r.state)) return false;
    if (r.ownersOnly && (isRenter(said) || isBuyer(said))) return true;
    if (/\bif\b[^.]{0,60}\b(condo(minium)?|planned community|homeowners)/i.test(sentence)) return false;
    if (kind) return kind !== r.only;
    // 房子种类没认出来：他说过“公寓”的认得出；只说 HOA 的不算。
    return Boolean(r.mustKnow);
  });
}

/** 去掉说错对象的句子，别的原样留着。 */
export function onlyHis(text: string, said: string): string {
  const all = sentences(text);
  const kept = all.filter((s) => !misapplied(s, said));
  return kept.length === all.length ? text : kept.join("").trim();
}
