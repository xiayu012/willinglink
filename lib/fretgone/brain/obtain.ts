// 答案卡在一样他自己拿得到的东西上时，回话里不能只反问他，要把拿它的那一步递出来（2026-12-24 读帖 stxs1z：
// 两版回答都问“管理合同里有没有写定期巡查”，没告诉他业主凭书面要求就能看到合同）。做法同 nuisanceAsk：
// 固定句子由代码接在回话后面，对应的功能放进车；认不出就什么都不加。
//
// 佛州的十个营业日读的是 Fla. Stat. §720.303(5)(a) 原文（法条库 flsenate 2024）：
// "made available to a parcel owner for inspection or photocopying ... within 10 business days after receipt by
// the board or its designee of a written request from the parcel owner"；合同在同条记录清单里
// （"any management agreement, lease, or other contract"）。公寓归 §718.111(12)，这里不写天数。
import { isChinese } from "@/workers/gmail/talk-language.mjs";
import { isRenter, homeKind } from "@/lib/fretgone/features/home-kind";
import { sitsOnBoard } from "@/workers/gmail/resident-notice.mjs";
import { stateNamed } from "./states";

export type HandOff = { id?: "records" | "street-parking"; line: string; inCart: string };

const ASSOCIATION = /\b(hoa|h\.o\.a|poa|coa|association|condo(minium)?|board|townho\w+|subdivision|management company|property manager)\b|协会|董事会|业委会|物业|公寓/i;
/** 他自己就是董事或物业：记录本来就在手里。 */
const INSIDER = /\b(?:i am|i'?m|as) (?:an? |the )?(?:board member|director|(?:hoa |board )?president|treasurer|secretary|property manager|community manager)\b|我是(董事|会长|主席|物业|经理)|\bI(?:['’]m| am)?\s*(?:currently |also |now )?on (?:an?|the|my|our) [\w ]{0,24}board\b|\bjoined (?:a|the) board\b|\b(?:I(?:['’]m| am)) (?:on the ARC|an? ARC member)\b/i;

/** 他不想让协会知道（二十生帖 1hl6r7o：瞒着养宠物，接一句“书面向协会要”等于叫他自报）。 */
const QUIET = /\bsleeping dogs lie\b|\b(?:not|never) say(?:ing)? anything\b|\b(?:hoa|association|board|they)\b[^.?!\n]{0,20}\bhas? no idea\b|\bwithout (?:them|the (?:hoa|board|association)) (?:knowing|finding out)\b|不想让(协会|物业|董事会|他们)知道|瞒着(协会|物业)/i;
/** 协会就两户、他是一半（1irklhx：向协会要记录等于向自己和邻居要）。 */
const TWO_HOMES = /\bjust (?:the )?two of us\b|\b(?:two|2)[- ]unit (?:town ?house|condo|building|association|hoa)\b|只有两户|就两户/i;
const CONTRACT = /\bmanagement (?:company(?:['’]s)? )?(?:contract|agreement)\b|\bcontract (?:with|for) (?:the |your )?(?:management|manager)\b|\bmanager(?:['’]s)? contract\b|(物业|管理公司)(的)?合同/i;
const GOVERNING = /\b(?:declaration|cc&rs?|covenants|bylaws|governing documents)\b|章程|细则/i;
/** 这句话是在向他要那份文件里的内容，或者说结论取决于它。 */
const HINGES = /\bdepends? (?:on|upon)\b|\b(?:i )?(?:have not|haven'?t|hasn'?t been) (?:seen|read|checked)\b|\bcheck (?:the|your)\b|\blook at (?:the|your|that)\b|\bdo (?:you|your)\b[^?]*\?|\bdoes (?:the|your)\b[^?]*\?|\bwhat (?:do|does) (?:the|your)\b[^?]*\?|\byou(?:'ll)? need to (?:see|read|check)\b|取决于|要看|看一下|我没看过|[吗么呢][？?]/i;
/** 他说自己读过、手上有。 */
const HAVE_GOVERNING = /\bI(?:'ve| have)? (?:actually )?(?:read|have|got|checked|looked (?:at|through))\b[^.?!\n]{0,40}\b(?:declaration|cc&rs?|covenants|bylaws|governing documents|them|it)\b|我(看过|读过|有)(章程|细则)/i;
const HAVE_CONTRACT = /\bI(?:'ve| have)? (?:read|have|got|seen|checked)\b[^.?!\n]{0,40}\b(?:management )?contract\b|我(看过|读过|有)(物业|管理公司)?合同/i;

const sentences = (s: string) => s.split(/(?<=[.!?。！？])\s*|\n+/);
const MARK = /ask for it in writing|书面向协会要/;

export function recordsHandoff(reply: string, o: { theirs: string; earlier: string[]; drafted: string[]; readThem?: string }): HandOff | null {
  const said = o.theirs;
  if (!ASSOCIATION.test(said) || isRenter(said) || INSIDER.test(said) || sitsOnBoard(said) || QUIET.test(said) || TWO_HOMES.test(said) || o.drafted.includes("records")) return null;
  if ([reply, ...o.earlier].some((t) => MARK.test(t))) return null;
  const about = sentences(reply).filter((s) => HINGES.test(s));
  // 回话里讲过物业之后，常只说“the contract”（二十帖 stxs1z 瘦环境版：要的是合同，接的那句却只说章程）。
  const managed = /\bmanag(?:er|ement)\b/i.test(reply);
  const contract = about.some((s) => CONTRACT.test(s) || (managed && /\bthe contract\b/i.test(s))) && !HAVE_CONTRACT.test(said);
  const governing = about.some((s) => GOVERNING.test(s)) && !HAVE_GOVERNING.test(said) && !/nuisance|annoy|滋扰|妨害/i.test(about.join(" "));
  if (!contract && !governing) return null;
  const zh = isChinese(said);
  const states = stateNamed(said).map((s) => s.toLowerCase());
  const florida = states.length === 1 && states[0] === "florida" && homeKind(said) !== "condo";
  const what = contract ? (zh ? "物业合同" : "the management contract") : zh ? "章程和细则" : "the declaration and rules";
  const line = zh
    ? `手上没有${what}也不用猜：业主可以书面向协会要。${florida ? "佛州的业主协会收到书面要求后，十个营业日内要让业主看到记录（Fla. Stat. §720.303(5)）。" : ""}`
    : `If you don't have ${what} in front of you, you don't have to guess: ask for it in writing.${florida ? " In Florida a homeowners association must make its records available within 10 business days after it receives an owner's written request (Fla. Stat. §720.303(5))." : ""}`;
  return { id: "records", line, inCart: zh ? "车里那张要记录的卡替你写这封信。" : "The records request in your cart writes it for you." };
}

// 街是公家的还是小区的，查登记的地块图或问市县养路部门就知道（2026-12-24 读帖 g70lg0：VA 路边的船，发帖人只是“以为”是公共道路）。
// 这里不说任何法条，只给去哪查。事情是停车或拖车时，把写给协会的那一样（street-parking）放进车。
const ROAD = /\b(street|road)s?\b|道路|马路|街/i;
const WHOSE = /\b(street|road)s?\b[^.?!\n]{0,12}\bpublic or (a )?private\b|\bis (the|this|that|your) (street|road) (public|private)\b|\b(public(?:ly)?|private(?:ly)?)\b[^.?!\n]{0,30}\b(street|road|right[- ]of[- ]way)s?\b|\b(street|road)s?\b[^.?!\n]{0,30}\b(?:is|are|was|be)\b[^.?!\n]{0,20}\b(public|private(?:ly)?)\b|(公共|市政|私有|小区(自己)?的)(道路|马路|街)|(路|街)(是)?(公家|私人|小区)的/i;
/** 还没弄清：回话里是条件或问句，他自己话里是“我以为、不确定”。 */
const OPEN = /\b(if|whether|depends?|unless|confirm|check|find out)\b|[?？]|如果|要是|是不是|是否|取决于/i;
const UNSURE = /\b(i (think|believe|assume|guess)|not sure|unsure|what i believe|may be|might be|don'?t know)\b|我以为|不确定|不知道|应该是/i;
/** 他已经从市县或地块图上问到了。 */
const KNOWN = /\b(city|county|town|public works|plat|parcel map)\b[^.?!\n]{0,40}\b(told|said|says|confirmed|shows?)\b[^.?!\n]{0,40}\b(public|private)\b|(市|县|镇)(政府)?(说|确认)[^。\n]{0,12}(公共|私有)/i;
const PARKING = /\b(park\w*|tow\w*|trailer|boat|rv)\b|停车|拖车|停在/i;
const ROAD_MARK = /parcel map|地块图/;

export function roadHandoff(reply: string, o: { theirs: string; earlier: string[] }): HandOff | null {
  const said = o.theirs;
  if (!ROAD.test(said) || KNOWN.test(said) || [reply, ...o.earlier].some((t) => ROAD_MARK.test(t))) return null;
  const open = sentences(reply).some((s) => WHOSE.test(s) && OPEN.test(s)) || sentences(said).some((s) => WHOSE.test(s) && (UNSURE.test(s) || /[?？]/.test(s)));
  if (!open) return null;
  const zh = isChinese(said);
  const line = zh
    ? "这条路是公家的还是小区的，可以自己查实：在县的房产估价或登记网站看登记的地块图（公共道路一般画成公共路权用地，私有的画成协会名下的地块），或者打给市、县的公共工程部门，报路名问是不是他们养护。"
    : "You can settle whether the street is public: look up the recorded plat or parcel map on your county's property appraiser, assessor or recorder site (a public street is usually shown as dedicated right-of-way, a private one as a tract the association owns), or ask the city or county public works department whether it maintains that street by name.";
  return { ...(PARKING.test(said) && !isRenter(said) ? { id: "street-parking" as const } : {}), line, inCart: zh ? "车里那张停车的卡替你写信问协会凭什么管这条路。" : "The street parking request in your cart asks the association what gives it control of that street." };
}
