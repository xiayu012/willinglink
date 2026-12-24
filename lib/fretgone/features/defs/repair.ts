import { human } from "@/workers/gmail/dates.mjs";
import { fineToday } from "@/workers/gmail/fine-dispute.mjs";
import { landlordRepairNote } from "@/workers/gmail/situations.mjs";
import { repairInsurerLetter, repairDays, repairJointItems, repairLetter } from "@/workers/gmail/repair.mjs";
import { isMissingPart, MISSING_STEPS } from "@/workers/gmail/missing-part.mjs";
import { hasLawyer, isShellLeak, LAWYER_NOTE, SHELL_STEPS } from "@/workers/gmail/shell-leak.mjs";
import { WHOSE_STEPS } from "@/workers/gmail/unit-line.mjs";
import { isRoad, ROAD_STEPS, townshipLetter } from "@/workers/gmail/road-repair.mjs";
import { STATE_NOT_ASKED } from "../common";
import { type Answers, checks, SIGN, texts, type FeatureManifest } from "../types";

/** 勾了公寓，或聊天里他自己说了是公寓（homeKind 由代码认）。漏水火灾时信里多一段“协会必须投保的部分由协会修”，见 insured-loss.mjs。 */
const facts = (a: Answers) => ({ ...a, ...checks(a, "urgent", "noFunds", "waiting", "selfDo", "selling", "redo", "unseen"), condo: a.condo === true || a.homeKind === "condo" });

// 把维修办下来（2026-12-11，CA 阳台门漏水三年、CT 公共门坏了没人排期）。业主写给董事会和物业，抄送我们记期限。
// 修的是小区自己的路（2026-12-23，u2sr8w）：信、联署、步骤和到期跟进都换成修路的写法，见 road-repair.mjs。
const road = (a: Answers) => { const x = texts(a, "problem", "where"); return isRoad(x.problem, x.where); };

// 少了保温棉这类，不是坏了（2026-12-23，1lb0uqh），见 missing-part.mjs。
const missing = (a: Answers) => isMissingPart(texts(a, "problem").problem);

export const repair: FeatureManifest = {
  id: "repair",
  title: "Get a repair done",
  what: "Asked for months and still waiting? Send the board a written repair request with every date and a date to answer by.",
  example: "Water has been leaking through my bathroom ceiling since before Christmas, and the hallway drywall is now sagging and stained. I first reported it to the Oak Hollow HOA on January 10, 2025, and all they have said is that someone will look at it, so I can't use the shower and the damage keeps spreading. Please send a contractor, and if you can't send one by February 15, I will arrange a temporary plumber patch myself. My name is Denise Pruitt, 84 Magnolia Court, Birmingham, Alabama, Oak Hollow HOA.",
  pickNote: "Only when the HOA or management has to repair or maintain something and has not done it; not for the owner's own upkeep, such as watering their lawn, and not as a first step for water coming from a neighbor. Also when the work can only be done from inside a neighbor's home and the association told them to ask that neighbor.",
  audience: "owner",
  card: { group: "repairs", button: "Get a repair done", text: "Asked for months and still waiting? Send the board a written repair request with every date you already asked and a date to answer by. If it stays silent, we send you the next step." },
  steps: (a) => {
    if (road(a)) return ROAD_STEPS;
    if (a.urgent !== true && isShellLeak(texts(a, "problem", "where", "others"))) return SHELL_STEPS;
    if (a.theirWords) return WHOSE_STEPS;
    const state = a.state;
    const urgent = a.urgent === true;
    if (!urgent && !a.through && missing(a) && !(a.selfDo === true && a.putOff)) return MISSING_STEPS;
    // 协会不修、又拖着不许业主自己修（1k6e51k）。
    if (a.selfDo === true && a.putOff) return [
      { title: "Ask for permission the board can give in one line", text: "The letter has the exact words to send back. You pay for now, a licensed contractor matches what is there, and neither side gives up its position on who pays in the end." },
      { title: "Keep water out now", text: "The letter asks for a yes or no on a temporary cover. Take dated photos before and after, and keep the receipts. Tell your own insurer about the damage soon, because it expects you to limit it." },
      { title: "No answer by the date", text: "Ask other owners to sign a request for a special meeting. Your governing documents or state law say how many it takes." },
      { title: "Do not start permanent work without it", text: "If the association maintains that part, work without permission can bring a fine and can cost you the claim to be paid back." },
    ];
    return [
      { title: "Send a written repair request", text: "With the dates you already asked, and a date to answer by." },
      { title: `No answer in ${repairDays({ ...texts(a, "cannot", "history", "damage"), urgent })} days`, text: state === "California" ? "We send you a meet-and-confer request. The board can't refuse it." : "We send you a follow-up letter." },
      ...(a.through ? [{ title: "The board contacts the other owner, not you", text: "It has that owner's address. A notice it can forward is at the end of your letter. If that owner does not answer the board, the board can send the formal access notice.", href: "/#entry-request-preview" }] : []),
      { title: "Keep paying your dues", text: "Stopping payment usually brings late fees and collection, even when the repair is overdue. Pay, and say in writing that you are paying while you dispute the repair." },
      { title: "Get written approval before you fix it yourself", text: "If it is the association's to repair, hiring your own contractor and sending the bill usually is not paid back, and changing shared property without approval can bring a fine. Ask in writing first." },
    ];
  },
  recipient: "Board and manager emails",
  fields: [
    // 信本身不随州变，聊天里不问州；页面上先选州，是因为下一步（没回音怎么办）各州不一样，邮件标题里也带州。
    STATE_NOT_ASKED,
    { key: "urgent", kind: "check", label: "It's urgent: sewage, no water, no heat, or an active leak. The board gets 2 days instead of 14 (7 if it has dragged on for months).", about: "decide this every time from what they described, they will not use the word: true if water is coming in or leaking now, or it is getting worse quickly or is unsafe, such as sewage or sewer gas, no water, no heat, no power or a fire risk. Leaving it out gives the board two weeks instead of two days" },
    { key: "condo", kind: "check", label: "My home is a condominium.", about: "My home is a condominium." },
    { key: "problem", kind: "text", label: "What needs fixing (e.g. rain comes in at the balcony door)", about: "what needs repairing", required: true, ask: "What needs to be repaired, and where?" },
    { key: "where", kind: "text", label: "Where (e.g. Unit 3B balcony)", about: "where it is" },
    { key: "cannot", kind: "text", label: "What you can't do because of it (e.g. I can't use any water)", about: "what the person said they cannot do because of the problem, as a clause that starts with I can't; leave out if they did not say", when: (a) => a.urgent === true },
    { key: "tempFix", kind: "text", label: "Temporary fix you want to arrange (e.g. my plumber clearing the line)", about: "a temporary fix the person wants to arrange themselves, if said", when: (a) => a.urgent === true },
    { key: "firstReported", kind: "text", label: "When you first reported it (e.g. March 2023)", about: "only if they already told the HOA before this letter: when. Leave out for a first report, and never put here when the problem began" },
    { key: "others", kind: "text", more: true, label: "Other homes with the same problem (e.g. units 4 and 7)", about: "other homes or units with the same problem, if the person said" },
    // 双方争的是同一句话怎么读（2026-12-23，1klj7rx 储物间的墙）：见 unit-line.mjs。
    { key: "theirWords", kind: "text", long: true, more: true, label: "The words in your documents they use to say it is yours (copy them exactly)", about: "only if the HOA or manager says the repair is the owner's because of certain words in the documents: those words exactly as the person gave them, nothing added" },
    { key: "readIt", kind: "text", more: true, label: "How you read those words (e.g. my part ends at the studs, so the outer boards are not mine)", about: "how the owner reads those same words, one short sentence, if said", when: (a) => !!a.theirWords },
    { key: "ourWords", kind: "text", long: true, more: true, label: "Words in your documents that say the association takes care of this part", about: "the words, or a close summary the person gave, of a provision that makes this part a common element or the association's to maintain, such as: the foundation is part of the common elements" },
    { key: "history", kind: "text", long: true, label: "Requests since then, one per line (date and how)", about: "what the HOA said or did so far, only that; no argument about whose job it is, the letter already asks them to quote the provision" },
    { key: "damage", kind: "text", label: "Damage so far (e.g. warped flooring)", about: "damage caused so far" },
    { key: "noFunds", kind: "check", more: true, label: "They told me there is no money for it.", about: "true only if the HOA or manager said there is no money, budget or funds for this repair" },
    { key: "redo", kind: "check", more: true, label: "Someone came, or they say it is fixed, but the problem is still there.", about: "true only if a contractor already came or the HOA said it was fixed, and the problem is still there" },
    { key: "unseen", kind: "check", more: true, label: "They say they cannot smell, hear or find it. It comes and goes.", about: "true only if the HOA or manager said they did not notice, smell, hear or find the problem" },
    { key: "passedTo", kind: "text", more: true, label: "Who else says it is not theirs to fix? (e.g. the city and the builder)", about: "who else the owner asked that said it is not theirs to fix: the city, the county, the builder, another association, a utility; names only, such as: the city and the builder" },
    { key: "doneAt", kind: "text", more: true, label: "Where the same work was already done (e.g. Buildings A and B)", about: "homes or buildings where the HOA already did the same kind of work while the owner is still waiting; places only, no accusations about who lives there" },
    { key: "paidFor", kind: "text", more: true, label: "What owners already paid for this work (e.g. a special assessment in March 2024)", about: "a special assessment or other charge owners already paid for this same work that has not been done: what and when, a short phrase" },
    { key: "takeover", kind: "text", label: "Has the town or county been asked to take over the roads? What did it say?", about: "Has the town or county been asked to take over the roads? What did it say?", when: road },
    { key: "admitted", kind: "text", more: true, label: "When and how they said it was theirs to fix (e.g. the manager's email of May 3)", about: "only if the HOA or manager earlier said in writing that this is the association's responsibility: who, when and their words if given" },
    { key: "selling", kind: "check", more: true, label: "I am selling or refinancing, and this is holding it up.", about: "true only if the owner said they are selling, planning to sell soon, or refinancing" },
    { key: "selfDo", kind: "check", more: true, label: "If they cannot do it soon, I am willing to have it done myself.", about: "true only if the owner offered or wants to do the work or hire someone themselves" },
    { key: "putOff", kind: "text", more: true, label: "What they said when you offered to do it yourself (e.g. wait for the June meeting, after the election)", about: "only if the owner already offered to do or pay for the repair and the HOA refused or put it off: what it said, as a short clause without I or my", when: (a) => a.selfDo === true },
    { key: "crew", kind: "text", more: true, label: "The contractor you would use (e.g. the roofer the association already uses)", about: "the contractor the owner would hire, a short noun phrase, if said", when: (a) => a.selfDo === true },
    { key: "waiting", kind: "check", more: true, label: "They say it has to wait for a bigger project or for bids.", about: "true only if the HOA or manager said this waits for a larger project, a replacement program, a vendor or bids" },
    // 活只能从别人家里干（2026-12-23，1l88w3y）：请协会去约那一户，信后面附一张能直接转发的通知。
    { key: "through", kind: "text", label: "It can only be fixed from inside another home (e.g. the unit above mine)", about: "It can only be fixed from inside another home (e.g. the unit above mine)" },
    { key: "visit", kind: "text", label: "When your own technician is coming, if booked (e.g. Thursday morning)", about: "When your own technician is coming, if booked (e.g. Thursday morning)", when: (a) => !!a.through },
    { key: "plat", kind: "text", label: "What your documents or drawings show there (e.g. the ceiling is marked as a common element)", about: "What your documents or drawings show there (e.g. the ceiling is marked as a common element)", when: missing },
    { key: "earlier", kind: "text", label: "Work the association already did there (e.g. water damage repair last year)", about: "Work the association already did there (e.g. water damage repair last year)", when: missing },
    { key: "access", kind: "text", label: "When they can get in (e.g. weekdays after 5 p.m.)", about: "the days or hours the HOA or its contractor can get into the home, only if they gave them" },
    ...SIGN,
  ],
  // 页面上的标题带州和追踪编号，并抄送给我们：到期没回音由我们跟进（meet-and-confer 或第二封信）。聊天里生成的信没有编号。
  subject: (a, ref) => `${a.urgent === true ? "Urgent repair request" : "Repair request"}${ref && a.state ? ` — ${a.state}${road(a) ? " (roads)" : ""} [FG-RP-${ref}]` : ""}`,
  cc: "contact@fretgone.com",
  watch: false,
  // 别家也有同样问题的，信下面出“请邻居一起签”（2026-12-23）：一栋楼的阳台、水管，一家催不动，几家一起要的是同一张排期表。
  joint: (a) => repairJointItems(texts(a, "problem", "others", "doneAt", "where", "paidFor", "theirWords")),
  note: (a) => (hasLawyer(a.history) ? LAWYER_NOTE : null),
  letter: (a) => repairLetter(facts(a)),
  // 业主自己的保险常在等协会的日期（2026-12-23 bx25n1）：同一天把这份也发给它。
  second: (a) => {
    if (a.renter === true) return { title: "To your landlord: follow up with the association too", recipient: "Your landlord", subject: "Repair request to the association", body: landlordRepairNote({ ...texts(a, "problem", "firstReported", "name", "home"), date: human(fineToday()) }), watch: false };
    const town = road(a) ? townshipLetter(texts(a, "takeover", "where", "name", "home", "hoaName")) : null;
    if (town) return { title: "To the town or county: what our roads need before it will take them over", recipient: "Town or county road department", subject: "Standards for accepting private roads", body: town, watch: false };
    const body = repairInsurerLetter(facts(a));
    return body ? { title: "To your own insurer: notice of the damage, so it does not wait for the board", recipient: "Your own insurer or adjuster", subject: "Claim notice: damage to my condominium unit", body, watch: false } : null;
  },
};
