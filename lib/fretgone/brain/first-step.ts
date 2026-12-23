// 要打官司之前，法律先要求的那份书面要约，由代码放进购物车（2026-12-23；jimmy 2026-12-22：“多写代码，轻易的不要塞入提示词”）。
// 不写进给模型看的说明：只看本人自己的话。想告协会、州对得上、还没被告，就带上；收到对方那份要约的人也带上。
import { homeKind } from "@/lib/fretgone/features/home-kind";
import { PRESUIT_STATES } from "@/workers/gmail/presuit-offer.mjs";
import { stateNamed } from "./states";

export const PRESUIT_ID = "presuit-offer";
const ASSOCIATION = /\b(hoa|h\.o\.a|poa|coa|association|condo(minium)?|board|committee|homeowner|unit owner)\b|协会|董事会|业委会|公寓/i;
const SUING = /\b(su(e|ing) (them|the|my|our|this|an?|over|him|her)\b|(file|filing|bring|bringing|start|starting) (a |an |the )?(law ?suit|legal action|suit)|(take|taking|bring|go|going) (them |it |this |the (hoa|board|association|owner) |him |her )?to court|law ?suit against (them|the|my|our)|legal action against)/i;
const SUING_ZH = /起诉|打官司|告(他们|协会|董事会|物业|业委会)|上法院|去法院/;
const GOT_ONE = /presuit mediation|pre-suit mediation|statutory offer|request for resolution|notice of claim|起诉前调解/i;
/** 已经被告的人，先要答辩，这一步晚了。 */
const SUED = /\b((is|are|was|were|been|being|got|getting) sued|(sued|suing) (me|us)\b|served (me|us) with|(got|was|were|been) served)|被告了|被起诉|收到传票/i;
/** 催账、选举、罢免都不归这一步管。 */
const OTHER = /\b(foreclos\w*|recall\w*|election fraud|past due|unpaid (dues|assessments?)|collections?)\b|止赎|罢免|选举/i;

export function needsPresuitOffer(said: string, noted: unknown[] = []): boolean {
  const states = [...stateNamed(said), ...noted.flatMap((x) => (typeof x === "string" && x ? [x.toLowerCase()] : []))];
  const state = PRESUIT_STATES.find((s) => states.includes(s.toLowerCase()));
  if (!state || !ASSOCIATION.test(said) || SUED.test(said)) return false;
  // 威斯康星只有公寓法有这一步。
  if (state === "Wisconsin" && homeKind(said) !== "condo") return false;
  if (GOT_ONE.test(said)) return true;
  return (SUING.test(said) || SUING_ZH.test(said)) && !OTHER.test(said);
}
