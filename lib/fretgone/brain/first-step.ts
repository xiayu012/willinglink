// 要打官司之前，法律先要求的那份书面要约，由代码放进购物车（2026-12-23；jimmy 2026-12-22：“多写代码，轻易的不要塞入提示词”）。
// 处境认不认得出交给判断模型（signs.ts）；这里只照已经确定的信息判：州、公寓还是独栋、租客还是业主。
import { homeKind, isRenter } from "@/lib/fretgone/features/home-kind";
import { MOLD_LAW } from "@/workers/gmail/mold-law.mjs";
import { PRESUIT_STATES } from "@/workers/gmail/presuit-offer.mjs";
import type { Has } from "./signs";
import { stateNamed } from "./states";

export const PRESUIT_ID = "presuit-offer";
/** 催账、选举、罢免都不归这一步管。 */
const OTHER = /\b(foreclos\w*|recall\w*|election fraud|past due|unpaid (dues|assessments?)|collections?)\b|止赎|罢免|选举/i;
const statesOf = (said: string, noted: unknown[]) => [...stateNamed(said), ...noted.flatMap((x) => (typeof x === "string" && x ? [x.toLowerCase()] : []))];

export function needsPresuitOffer(has: Has, said: string, noted: unknown[] = []): boolean {
  const states = statesOf(said, noted);
  const state = PRESUIT_STATES.find((s) => states.includes(s.toLowerCase()));
  // 威斯康星只有公寓法有这一步。
  if (!state || (state === "Wisconsin" && homeKind(said) !== "condo")) return false;
  // 收到对方那份要约的人也带上；想告的人里，已经被告的晚了。
  return has("got_offer") || (has("wants_suit") && !has("sued") && !OTHER.test(said));
}

/** 好几户不交会费、协会不管：放进购物车的是“对每一户同一套办法”（2026-12-23，u9fidx）。 */
export const DUES_ALL_ID = "dues-for-all";
export const STANDING_ID = "good-standing";

/** 写信从来没人回，而州法给了董事会答复期限的（佛州公寓、华盛顿）：挂号信那封由代码放进购物车（2026-12-23，1q6wn3x）。 */
export const INQUIRY_ID = "written-answer";
export function needsInquiry(has: Has, said: string): boolean {
  const states = [...new Set(stateNamed(said))];
  if (states.length !== 1 || !has("no_reply") || isRenter(said)) return false;
  return states[0].toLowerCase() === "washington" || (states[0].toLowerCase() === "florida" && homeKind(said) === "condo");
}

// 他说“全部帮我办”，最要紧的一步却没动（2026-12-23，r/fuckHOA 13ll87n：新墨西哥公寓，过半业主签名要主席下台，会因人数不够没开成；
// 网站写了查账信和一封问投票怎么办的信，真正能成事的“重新召集、收委托票”只留在购物车里，话里也没提）。这一页由代码备好。
const EVERYTHING = /\b(handle|do|write|draft|prepare|take care of) (it all|all of (it|this|them)|everything|whatever (i|she|he|they|we) needs?)\b|全部?(都)?(帮我)?(办|处理|写)|都(帮我)?(办|写)了?吧/i;
export const asksForAll = (text: string): boolean => EVERYTHING.test(text);
const REMOVE = /\b(step(ped|ping)? down|resign\w*|recall(ed|ing)?|oust(ed|ing)?|overthr[eo]w\w*|(remov\w+|get rid of|kick(ed|ing)? out|vot(e|ed|ing) out) (?:(?:the|our|a|this|that|whole|entire|current|old|hoa|condo) ){0,4}(board|president|directors?|committee|treasurer|officers?)|vot(e|ed|ing) (him|her|them) out)\b|罢免|下台/i;
const OWNERS_ACTED = /\b(petition\w*|signatures?|signed|quorum|special meeting|meeting to vote|voted?)\b|签名|联名|开会/i;
/** 联名那一页要先选做哪一种：业主已经动手（签名、开会、投票）要人下台的是罢免；要开业主大会的是开会。看不出来就不替他选。 */
/** 年会选举快到了，自己这边有人参选：要的是赢下这次选举，不是另开罢免会（2026-12-23，si745k：准备好的却是罢免页）。 */
const COMING_ELECTION = /\b(annual (members?['’]?s? |owners?['’]? )?meeting|(board|upcoming|next|coming) election|election of (the )?(board|directors))\b|年会|选举/i;
const RUNNING = /\b(candidates?|proxy|proxies|run(ning)? for (the )?board|ballots?)\b|候选人|参选|委托票/i;
const RECALL = /\b(recall\w*|step(ped|ping)? down|resign\w*|special meeting)\b|罢免|下台/i;
export function petitionMode(said: string): "remove" | "meeting" | "election" | null {
  if (COMING_ELECTION.test(said) && RUNNING.test(said) && REMOVE.test(said) && !RECALL.test(said)) return "election";
  if (REMOVE.test(said) && OWNERS_ACTED.test(said)) return "remove";
  return /\b(call|demand|request|force|hold)\w* (a |an )?(special|owners'?|members'?|membership) meeting\b|开业主大会/i.test(said) ? "meeting" : null;
}
// 协会叫人动了水管以后水压掉了：最要紧的是把水弄回来，也就是报修信（2026-12-23，起因帖 1du70tr：只写了停工信和投诉信，水还是一滴一滴的）。
export const REPAIR_ID = "repair";
const LOW_WATER = /\b(low|lower|lowered|lowering|weak|reduced|dropped|poor|bad|no|less) (the |our |my )?water pressure\b|\bwater pressure\b.{0,60}\b(low|lower\w*|weak|drop\w*|bad|terrible|gone|trickle|reduced|worse)\b|\b(just|only|barely|down to) (a )?trickle\b|水压.{0,8}(低|小|不足|没了)/i;
const WATER = /\b(water|shower|tap|faucet|bath)\b|水/i;
/** 他抱怨的是自己家的水压，不是别人抱怨、协会去修的那次。 */
const MY_WATER = /\b(my|our|upstairs|everyone'?s|we|whole)\b|我|家/i;
export function lostPressure(said: string): boolean {
  return said.split(/(?<=[.!?。！？])\s*|\n+/).some((s) => LOW_WATER.test(s) && WATER.test(`${s} ${said}`) && MY_WATER.test(s) && !/\b(complain\w*|report\w*) (about|of) (a |the )?(low|weak|bad|poor) water pressure\b/i.test(s));
}
/** 董事说自己被请出闭门会（2026-12-23，18df650）。 */
export function leftClosedSession(said: string): boolean {
  return said.split(/(?<=[.!?。！？])\s*|\n+/).some((s) => /\b(executive|closed)[- ](session|meeting)\b/i.test(s) && /\b(made|asked|told|ordered|forced) me to leave\b|\bmade me leave\b|\b(kicked|kept|locked|shut) me out\b|\b(excluded|removed|barred) me\b|\bI was (asked|told|made|ordered|forced) to leave\b|\bI was (excluded|removed|kept out|shut out|kicked out|barred)\b/i.test(s));
}
/** 动的是别人家的地方或街上，他自己的院子和共用地方没被动：停工信（“没有我的书面同意不得在我的地方施工”）对不上。 */
const DUG_ELSEWHERE = /\b(digging|dug|working|work(ed)?|excavat\w+|construction)\b[^.!?\n]{0,60}\b(in|on|at) (someone(?: else)?'?s|somebody'?s|a neighbou?r'?s|another (?:owner|neighbou?r|home)(?:'?s)?|the neighbou?r'?s|their (?:own )?)\s*(front |back)?(yard|lot|property|lawn|house|home)\b/i;
const DUG_HERE = /\b(in|on|at|into|across|onto|entered|damaged|tore up|dug up|cut)\b[^.!?\n]{0,30}\b(my|our) (own )?(front |back |side )?(yard|lot|property|lawn|land|garden|driveway|patio|fence|trees?|backyard)\b|\b(common (area|property|element|land)s?|shared (area|property|land)|greenbelt|clubhouse)\b/i;
export function workWasElsewhere(said: string): boolean {
  return DUG_ELSEWHERE.test(said) && !DUG_HERE.test(said);
}

// 停水、污水、消防、建筑危险，而且协会不管（或本来就是它弄坏的）：直接带上向监管部门举报（2026-12-23，起因帖 1trgbiq）。
export const HAZARD_ID = "report-hazard";
/** 反复发霉、返潮只在读到规定的州带出来（mold-law.mjs）；别的州这一页帮不上，不推。 */
const MOLD = /\b(mou?ld(y)?|mildew|damp(ness)?)\b|发霉|霉菌|返潮|潮湿/i;
const MOLD_STATES = Object.keys(MOLD_LAW).map((s) => s.toLowerCase());
export const needsHazardReport = (has: Has, said: string, noted: unknown[] = []): boolean =>
  has("hazard") && (!MOLD.test(said) || statesOf(said, noted).some((s) => MOLD_STATES.includes(s)));

export const WHO_ID = "who-handles";
