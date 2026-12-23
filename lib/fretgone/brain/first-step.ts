// 要打官司之前，法律先要求的那份书面要约，由代码放进购物车（2026-12-23；jimmy 2026-12-22：“多写代码，轻易的不要塞入提示词”）。
// 不写进给模型看的说明：只看本人自己的话。想告协会、州对得上、还没被告，就带上；收到对方那份要约的人也带上。
import { homeKind, isRenter } from "@/lib/fretgone/features/home-kind";
import { MOLD_LAW } from "@/workers/gmail/mold-law.mjs";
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

// 他说“全部帮我办”，最要紧的一步却没动（2026-12-23，r/fuckHOA 13ll87n：新墨西哥公寓，过半业主签名要主席下台，会因人数不够没开成；
// 网站写了查账信和一封问投票怎么办的信，真正能成事的“重新召集、收委托票”只留在购物车里，话里也没提）。这一页由代码备好。
const EVERYTHING = /\b(handle|do|write|draft|prepare|take care of) (it all|all of (it|this|them)|everything|whatever (i|she|he|they|we) needs?)\b|全部?(都)?(帮我)?(办|处理|写)|都(帮我)?(办|写)了?吧/i;
export const asksForAll = (text: string): boolean => EVERYTHING.test(text);
const REMOVE = /\b(step(ped|ping)? down|resign\w*|recall(ed|ing)?|oust(ed|ing)?|overthr[eo]w\w*|(remov\w+|get rid of|kick(ed|ing)? out|vot(e|ed|ing) out) (?:(?:the|our|a|this|that|whole|entire|current|old|hoa|condo) ){0,4}(board|president|directors?|committee|treasurer|officers?)|vot(e|ed|ing) (him|her|them) out)\b|罢免|下台/i;
const OWNERS_ACTED = /\b(petition\w*|signatures?|signed|quorum|special meeting|meeting to vote|voted?)\b|签名|联名|开会/i;
/** 联名那一页要先选做哪一种：业主已经动手（签名、开会、投票）要人下台的是罢免；要开业主大会的是开会。看不出来就不替他选。 */
export function petitionMode(said: string): "remove" | "meeting" | null {
  if (REMOVE.test(said) && OWNERS_ACTED.test(said)) return "remove";
  return /\b(call|demand|request|force|hold)\w* (a |an )?(special|owners'?|members'?|membership) meeting\b|开业主大会/i.test(said) ? "meeting" : null;
}

// 停水、污水、消防、建筑危险，而且协会不管（或本来就是它弄坏的）：直接带上向监管部门举报（2026-12-23，起因帖 1trgbiq）。
// 协会还没被告知、也不严重的小毛病归报修信，这里不抢。
export const HAZARD_ID = "report-hazard";
const NO_WATER = /\b(no|without|lost|losing|cut off|shut off|turned off) (any |our |the |running |drinking )*water\b|\bwater (has been |is |was )?(off|out|shut off|cut off|brown|contaminated|unsafe|undrinkable)\b|\b(brown|contaminated|unsafe|dirty|undrinkable) (tap |drinking )?water\b|\bboil[- ]water\b|停水|没有?水用|水是?(脏|黄|浑)/i;
const SEWAGE = /\b(raw |untreated )?sewage\b|\b(wastewater|sewer|septic) (operator|plant|system|line)?s?\b.{0,60}\b(fail\w*|broke\w*|leak\w*|overflow\w*|back\w* up|burn\w*|fired|let go|quit)\b|污水/i;
const FIRE = /\b(fire (alarms?|sprinklers?|exits?|escape|code|watch|hazard|doors?)|sprinkler system|smoke detectors?)\b|消防|火灾隐患|烟雾报警/i;
const FAILING = /\b(balcon(y|ies)|stair(s|case|way)?|deck|retaining wall|roof|foundation|structur\w+|garage|walkway)\b.{0,80}\b(collaps\w*|unsafe|failing|fall(ing)? (down|apart|off)|rott(ed|en|ing)|crumbl\w*|condemned|dangerous)\b|\b(structurally unsafe|unsafe structure)\b|(阳台|楼梯|外墙|屋顶|结构).{0,12}(塌|危险|开裂|腐烂)/i;
/** 反复发霉、返潮。只在读到规定的州带出来（mold-law.mjs）；别的州这一页帮不上，不推。洒水器、漏水常常就是起因，所以不套下面那条排除。 */
const MOLD = /\b(mou?ld(y)?|mildew|damp(ness)?)\b|发霉|霉菌|返潮|潮湿/i;
const MOLD_STATES = Object.keys(MOLD_LAW).map((s) => s.toLowerCase());
/** 协会已经知道、不管，或者他就是在问找谁管。 */
const STUCK = /\b(refus\w*|ignor\w*|won'?t|will not|nothing|never|no (response|answer|reply)|don'?t care|do(es)? ?n'?t (care|respond|answer|fix)|denies|blam\w+|fired|let .{0,30} go|for (days|weeks|months|years)|since)\b|\b(report|complain|call|contact|inspect\w*|who can|fire marshal|health department|code enforcement|the (state|city|county))\b|不管|不理|不修|举报|投诉|找谁/i;
/** 房子里自己的水管、屋顶漏水，或反过来是他被举报。 */
const NOT_THIS = /\b(roof leak|water damage|water bill|fire (sale|pit)|sprinklers? (on|for|in) (my|the) (lawn|yard|grass)|irrigation|reported (me|us))\b|水费|草坪/i;

export function needsHazardReport(said: string, noted: unknown[] = []): boolean {
  if (!ASSOCIATION.test(said)) return false;
  if (MOLD.test(said) && STUCK.test(said) && !/\breported (me|us)\b/i.test(said)) {
    const states = [...stateNamed(said), ...noted.flatMap((x) => (typeof x === "string" && x ? [x.toLowerCase()] : []))];
    if (states.some((s) => MOLD_STATES.includes(s))) return true;
  }
  if (NOT_THIS.test(said)) return false;
  return [NO_WATER, SEWAGE, FIRE, FAILING].some((re) => re.test(said)) && STUCK.test(said);
}

// 租客夹在房东（租赁公司）和协会中间：两边都在他话里出现、又有罚款或推来推去的，由代码把“让各方说清各办哪件”放进车里（2026-12-23，r/HOA ytjx1y：网站只给协会写信，房东和业主一封没有）。
export const WHO_ID = "who-handles";
const LANDLORD = /\b(landlord|lessor|leasing (company|agent|office)|rental (company|agency)|property manager|property management|owner of (the|our|my) (house|home|unit|condo))\b|房东|租赁公司/i;
const PASSED_ON = /\b(fin(e|es|ed|ing)|violations?|responsib\w+|not (their|our|his|her) (job|problem)|says? (it'?s|to|that|we|i)|told (me|us)|blam\w+|point\w* (at|to|fingers)|back and forth|won'?t|refus\w+|ignor\w+)\b|罚款|违规|推来推去|不管|让我找/i;
export const needsWhoHandles = (said: string): boolean => isRenter(said) && LANDLORD.test(said) && ASSOCIATION.test(said) && PASSED_ON.test(said);
