// 只看本人自己的话认几件事：写信时代码要照顾的（水压、闭门会、活在别人院子里），和签名链接要不要递上。

/** 年会选举快到了、自己这边有人参选的是选举；业主已经动手要人下台的是罢免；要开业主大会的是开会；看不出来不替他选。 */
const REMOVE = /\b(step(ped|ping)? down|resign\w*|recall(ed|ing)?|oust(ed|ing)?|overthr[eo]w\w*|(remov\w+|get rid of|kick(ed|ing)? out|vot(e|ed|ing) out) (?:(?:the|our|a|this|that|whole|entire|current|old|hoa|condo) ){0,4}(board|president|directors?|committee|treasurer|officers?)|vot(e|ed|ing) (him|her|them) out)\b|罢免|下台/i;
const OWNERS_ACTED = /\b(petition\w*|signatures?|signed|quorum|special meeting|meeting to vote|voted?)\b|签名|联名|开会/i;
const COMING_ELECTION = /\b(annual (members?['’]?s? |owners?['’]? )?meeting|(board|upcoming|next|coming) election|election of (the )?(board|directors))\b|年会|选举/i;
const RUNNING = /\b(candidates?|proxy|proxies|run(ning)? for (the )?board|ballots?)\b|候选人|参选|委托票/i;
const RECALL = /\b(recall\w*|step(ped|ping)? down|resign\w*|special meeting)\b|罢免|下台/i;
export function petitionMode(said: string): "remove" | "meeting" | "election" | null {
  if (COMING_ELECTION.test(said) && RUNNING.test(said) && REMOVE.test(said) && !RECALL.test(said)) return "election";
  if (REMOVE.test(said) && OWNERS_ACTED.test(said)) return "remove";
  return /\b(call|demand|request|force|hold)\w* (a |an )?(special|owners'?|members'?|membership) meeting\b|开业主大会/i.test(said) ? "meeting" : null;
}
// 协会叫人动了水管以后水压掉了（2026-12-23，起因帖 1du70tr）。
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

// 他要罢免董事会：回话后递签名链接。只看他本人的话，宁漏不错。
const RECALL_BOARD = /\brecall(?:ed|ing)?\b[^.?!]{0,40}\b(board|president|directors?|treasurer|officers?)\b|\b(board|president|directors?)\b[^.?!]{0,20}\brecall(?:ed)?\b|\b(remov(?:e|ing)|get rid of|kick(?:ed|ing)? out|vot(?:e|ed|ing) out|oust\w*)\b[^.?!]{0,30}\b(board|president|directors?)\b|\b(want|wants|wanted|get|getting)\b[^.?!]{0,20}\b(board|president|directors?)\b\s+(out|gone)\b|罢免/i;
// 他直接要“能签名的链接”（2026-12-24 线上复问）：按钮由代码放上，不指望模型记得。
export const asksSignLink = (words: string): boolean => /\b(link|page)\b[^.?!]{0,50}\b(sign|signatures?)\b|\b(sign(?:ature|ing|[- ]up)?|petition)[- ](link|page)\b|签名(链接|页面)|联名(链接|页面)|(链接|网页)[^。？！]{0,10}签名/i.test(words);
export const needsRecall = (said: string): boolean => RECALL_BOARD.test(said) && petitionMode(said) !== "election";
