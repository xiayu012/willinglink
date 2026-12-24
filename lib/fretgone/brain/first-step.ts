// 要打官司之前，法律先要求的那份书面要约，由代码放进购物车（2026-12-23；jimmy 2026-12-22：“多写代码，轻易的不要塞入提示词”）。
// 不写进给模型看的说明：只看本人自己的话。想告协会、州对得上、还没被告，就带上；收到对方那份要约的人也带上。
import { manyUnpaid } from "@/workers/gmail/dues-for-all.mjs";
import { homeKind, isRenter } from "@/lib/fretgone/features/home-kind";
import { MOLD_LAW } from "@/workers/gmail/mold-law.mjs";
import { PRESUIT_STATES } from "@/workers/gmail/presuit-offer.mjs";
import { restartingHoa } from "@/workers/gmail/hoa-restart.mjs";
import { boardNeverAnswers } from "@/workers/gmail/owner-inquiry.mjs";
import { throughSaid } from "@/workers/gmail/through-home.mjs";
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

/** 好几户不交会费、协会不管：放进购物车的是“对每一户同一套办法”（2026-12-23，u9fidx）。 */
export const DUES_ALL_ID = "dues-for-all";
export const needsDuesPlan = (said: string): boolean => manyUnpaid(said) && !isRenter(said);

export const STANDING_ID = "good-standing";
export const needsRestart = (said: string): boolean => restartingHoa(said) && !isRenter(said);

/** 写信从来没人回，而州法给了董事会答复期限的（佛州公寓、华盛顿）：挂号信那封由代码放进购物车（2026-12-23，1q6wn3x）。 */
export const INQUIRY_ID = "written-answer";
export function needsInquiry(said: string): boolean {
  const states = [...new Set(stateNamed(said))];
  if (states.length !== 1 || !ASSOCIATION.test(said) || !boardNeverAnswers(said) || isRenter(said)) return false;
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
export function needsPressureRepair(said: string): boolean {
  return ASSOCIATION.test(said) && lostPressure(said);
}

/** 要修的在我家，活只能从邻居屋里干（2026-12-23，1l88w3y：网站只推了举报和邻居违规，请协会去约人的信没有）。 */
export const needsOtherHome = (said: string): boolean => ASSOCIATION.test(said) && throughSaid(said) !== "";

/** 动的是别人家的地方或街上，他自己的院子和共用地方没被动：停工信（“没有我的书面同意不得在我的地方施工”）对不上。 */
const DUG_ELSEWHERE = /\b(digging|dug|working|work(ed)?|excavat\w+|construction)\b[^.!?\n]{0,60}\b(in|on|at) (someone(?: else)?'?s|somebody'?s|a neighbou?r'?s|another (?:owner|neighbou?r|home)(?:'?s)?|the neighbou?r'?s|their (?:own )?)\s*(front |back)?(yard|lot|property|lawn|house|home)\b/i;
const DUG_HERE = /\b(in|on|at|into|across|onto|entered|damaged|tore up|dug up|cut)\b[^.!?\n]{0,30}\b(my|our) (own )?(front |back |side )?(yard|lot|property|lawn|land|garden|driveway|patio|fence|trees?|backyard)\b|\b(common (area|property|element|land)s?|shared (area|property|land)|greenbelt|clubhouse)\b/i;
export function workWasElsewhere(said: string): boolean {
  return DUG_ELSEWHERE.test(said) && !DUG_HERE.test(said);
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

// 下面三样（2026-12-24 线上二十题）：主要那封信挑功能和卡都可能漏掉，只看他本人的话，宁漏不错。
const RECALL_BOARD = /\brecall(?:ed|ing)?\b[^.?!]{0,40}\b(board|president|directors?|treasurer|officers?)\b|\b(board|president|directors?)\b[^.?!]{0,20}\brecall(?:ed)?\b|\b(remov(?:e|ing)|get rid of|kick(?:ed|ing)? out|vot(?:e|ed|ing) out|oust\w*)\b[^.?!]{0,30}\b(board|president|directors?)\b|\b(want|wants|wanted|get|getting)\b[^.?!]{0,20}\b(board|president|directors?)\b\s+(out|gone)\b|罢免/i;
// 他直接要“能签名的链接”（2026-12-24 线上复问）：按钮由代码放上，不指望模型记得。
export const asksSignLink = (words: string): boolean => /\b(link|page)\b[^.?!]{0,50}\b(sign|signatures?)\b|\b(sign(?:ature|ing|[- ]up)?|petition)[- ](link|page)\b|签名(链接|页面)|联名(链接|页面)|(链接|网页)[^。？！]{0,10}签名/i.test(words);
export const needsRecall = (said: string): boolean => RECALL_BOARD.test(said) && petitionMode(said) !== "election";
const I_SERVE = /\b(i am|i'm|i’m|as)\s+(a |an |the )?([\w-]+ ){0,2}(director|board member|board president|president|treasurer|secretary)\b|\b(i am|i'm|i’m|i serve|i sit) on (the|our) ([\w-]+ )?board\b|我是.{0,6}(董事|理事|会长|财务)/i;
const OWNER_OWES = /\b(owner|resident|neighbor|neighbour|homeowner|member|unit)s?\b[^.?!]{0,80}(\b(hasn'?t|haven'?t|hasn’t|has not|have not|not) (paid|been paying)\b|\bstopped paying\b|\b(behind|delinquent) (on|in|with)\b|\brefus\w+ to pay\b|\bowes?\b)|(业主|住户).{0,20}(欠|没交|不交|未交).{0,10}费/i;
export const needsDuesChase = (said: string): boolean => I_SERVE.test(said) && OWNER_OWES.test(said) && /dues|assessment|fees?\b|费/i.test(said);
const OVERDUE_MEETING = /\b(hasn'?t|haven'?t|hasn’t|has not|have not|never|not)\s+(held|had|called)\b[^.?!]{0,30}\b(annual (members?'? |owners?'? )?meeting|election)|\bno (annual meetings?|elections?)\b[^.?!]{0,40}\byears?\b|\byears?\b[^.?!]{0,30}\b(without|with no)\b[^.?!]{0,20}\b(annual meeting|election)|(四|三|两|多|几|好几)年.{0,8}(没|未|不)(开|召开|举行|办).{0,6}(年会|选举|业主大会)/i;
export const needsOverdueMeeting = (said: string): boolean => OVERDUE_MEETING.test(said) && !I_SERVE.test(said);

// 董事说账乱、钱从错账户出、拿不到账户或文件、董事缺位（缺口清单第 26 条，uz6do5）：现成的那几样由代码放上去，
// 先把钱和文件拿到手、把空位补上。只认董事本人说的。
const JOINED = /\bI(?:'m|'ve been| am| have been)? (?:also |now |currently )?on (?:the|our|a|an) (?:[\w-]+ ){0,3}board\b|\bI (?:just |recently )?(?:joined|got on|got onto|was (?:just )?(?:elected|appointed|voted) (?:to|onto|on to)) (?:the|our) (?:[\w-]+ )?board\b/i;
const MONEY_MESS = /\bwrong (bank )?accounts?\b|\b(books|bank accounts?|financials|accounting)\b[^.!?\n]{0,60}\b(a mess|messy|don'?t (add up|match|reconcile)|do not (add up|match|reconcile))\b|\b(mess|messy|errors?|discrepanc\w+)\b[^.!?\n]{0,40}\b(books|financials|accounting|bank)\b|\b(paid|spent|spending|transferred|paying)\b[^.!?\n]{0,80}\bwithout (the )?(board('?s)? )?(approval|authori[sz]ation|knowledge)\b|\bunauthori[sz]ed (payments?|withdrawals?|transfers?|spending)\b|账(目)?(很)?(乱|对不上)/i;
const NO_ACCESS = /\b(refus\w+|won'?t|will not|not) (to )?(give|giv\w+|let|hand\w*|allow\w*)\b[^.!?\n]{0,80}\b(bank|accounts?|statements?|records?|files)\b|\b(no|without|don'?t have|lost) (online )?access to\b[^.!?\n]{0,40}\b(bank|accounts?|records|files)\b/i;
const EMPTY_SEATS = /\b(only|just|down to) (two|three|2|3) (of us|directors|board members|members on the board)\b|\bboard is down to\b|\bvacan(t|cy) (seat|position|on the board)\b|\b(director|board member|treasurer|president|secretary)\b[^.!?\n]{0,60}\b(resigned|quit|stepped down)\b|董事(辞职|缺)/i;
export function directorTools(typed: string): string[] {
  const said = typed.replace(/’/g, "'");
  if (!(I_SERVE.test(said) || JOINED.test(said)) || !ASSOCIATION.test(said)) return [];
  return [...(MONEY_MESS.test(said) || NO_ACCESS.test(said) ? ["bank-access", "board-manager"] : []), ...(EMPTY_SEATS.test(said) ? ["board-seats"] : [])];
}
