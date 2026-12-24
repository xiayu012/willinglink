import { noiseAsks, noiseMatter, noiseNeighborNote } from "@/workers/gmail/noise-accused.mjs";
import { biggerJointItems, closingLetter, leftByLetter, opinionLetter, VIOLATION_STANCES, violationResponseLetter, childRule } from "@/workers/gmail/violation-response.mjs";
import { STAY_OUT_STEPS, stayOutNotice } from "@/workers/gmail/unproven-notices.mjs";
import { tooLateStep } from "@/workers/gmail/too-late.mjs";
import { STATE } from "../common";
import { checks, choicesOf, SIGN, texts, type Answers, type FeatureManifest } from "../types";

// 说的是吵：给投诉的那一户一张字条（noise-accused.mjs）。
const noiseNote = (a: Answers) => {
  const v = texts(a, "about", "side", "neighbor", "name", "home");
  const body = a.knowsNeighbor === true ? noiseNeighborNote({ ...v, about: v.about }) : null;
  return body ? { title: "A note to the neighbor who hears it", recipient: "Your neighbor's email (or print it and put it under the door)", subject: "Working out the noise between our homes", body, watch: false } : null;
};

// 邻居进了院子：给他一张“不许进来”的书面通知，警察下次才有凭据（unproven-notices.mjs）。
const stayOut = (a: Answers) => (a.enters === true ? { title: "To the neighbor: stay out of my yard", recipient: "Print it: certified mail, or hand it over with a witness", subject: "Please do not enter my property", body: stayOutNotice(texts(a, "neighbor", "enteredWhen", "name", "home")), watch: false } : null);

// 回应一封违规通知或警告（2026-12-18，车轮：这个功能的说明碾过帖子，最像的 900 个里完全办成 273 个，185 个没有别的功能管）。
// 任何州都能用；填了州且该州有“罚款前通知与听证”的法（fine-dispute-states.mjs 已核对的表），信里点出法名；业主从自己的邮箱发出。已经开了罚款、且所在州有听证法律的，走“罚款异议”。
export const violationResponse: FeatureManifest = {
  id: "violation-response",
  title: "Answer a violation notice",
  what: "Got a violation letter, a warning or an accusation from the HOA or the manager, in any state: reply in writing, ask for the exact rule, the evidence (photo, date, who saw it), what you must fix and by when, give your side, and ask them not to fine you until they answer. Also when they want your whole roof, siding, windows or driveway replaced and you think a repair may be enough: a second letter gets you a contractor's written opinion. Also when complaints keep turning into notices nobody checked: ask who looked and from where, get unconfirmed ones off your record, and, if someone keeps coming into your yard, give them a written notice to stay out.",
  example: "I got a violation letter dated December 3 from my HOA saying I have weeds in my front yard, but those are native wildflowers I planted in the flower bed. The letter has no photo and does not say which rule. I don't think I broke any rule. I'm Ana Reyes, 12 Elm Street, Oak Hollow HOA.",
  pickNote: "Only when the person actually received a violation letter, warning, notice or accusation and wants to answer or contest it, in any state. A demand made at a meeting or by email to replace part of their own home (roof, siding, windows, driveway), or to make an insurance claim for it, counts too: set stance bigger. When what they want is to keep or get approval for a change to the home (a fence, camera, blinds, paint, a structure), the approval tool comes first and alone, even if a notice was sent. If a fine has already been charged and the home is in a state the fine tool works in, use the fine tool instead. If the point is that neighbors do the same and are not cited, the uneven enforcement tool comes first.",
  audience: "owner",
  card: { group: "approvals", button: "Answer the notice", text: "A violation letter or a warning, maybe a vague one? Reply in writing: ask for the exact rule, the evidence, what to fix and by when, and for no fine until they answer." },
  steps: (a) => a.stance === "bigger" ? [
    { title: "Offer the repair, ask for the report", text: "The letter says you will fix what is damaged. It asks for the marked photos, who inspected, and the section that lets the board require a full replacement." },
    { title: "Get your own written opinion", text: "The second letter asks a contractor you choose: repair or replace, how many years are left, what caused it, and a price for each. Forward the answer to the board." },
    { title: "Before any insurance claim", text: "Home insurance usually pays for sudden damage such as a storm, not for age. The claim is yours to make, so report only what you know. Ask your agent first what a claim could do to your policy." },
    { title: "If it does need replacing", text: "Come back and we ask the board for more time or a payment plan, and for one price for all the homes that need it." },
  ] : [
    a.state === "Arizona"
      ? { title: "Arizona: send it by certified mail within 21 days", text: "Arizona law gives you 21 days from the date on the notice to answer by certified mail. The association then has 10 business days to tell you the rule, the date, who observed it and how to contest it and, unless the notice already told you how to contest it, may not enforce in the meantime. Email this letter too, but mail it certified to the address on the notice. We cite the law." }
      : { title: "Reply in writing, early", text: "A written reply puts your side on record before any fine. Say in one or two sentences what you think of the notice." },
    { title: "Ask for the rule and the evidence", text: "The letter asks for the exact section, any photo, the date it was seen and who saw it, and exactly what you must do and by when." },
    ...(a.stance === "approved" && a.earlierOwner === true ? [{ title: "Send it before any meeting", text: "Send this with the old approval, the photos from the sale listing and the seller's papers before you sit down with the board. If you agree on something there, write it down and have both sides sign it that day." }] : []),
    { title: "Ask them to hold", text: "It asks for no fine or further action until they answer, and what the next step is. If your state has a law on notice and a hearing before a fine, the letter names it." },
    ...(a.complaints === true ? [{ title: "Ask who checked, not who complained", text: "Associations often keep the name private. The useful question is who from the association looked, from where, and with what photo. Take your own dated photos from the street, so the next complaint has something to be compared with." }] : []),
    ...(a.enters === true ? STAY_OUT_STEPS : []),
    ...(a.stance === "fixed" || a.stance === "time" ? [] : tooLateStep({ state: typeof a.state === "string" ? a.state : "", since: a.since || (a.stance === "before" ? a.bought : ""), about: `${a.about ?? ""}. ${a.side ?? ""}` })),
  ],
  recipient: "Board and manager emails",
  fields: [
    { key: "about", kind: "text", label: "What the notice is about (e.g. weeds in my front yard)", about: "what the notice is about, as a noun phrase that fits after the word about (the color of my roof shingles), never a full sentence", required: true, ask: "What is the notice about?" },
    { key: "stance", kind: "choice", label: "What do you think of it?", about: "unclear if the notice is vague about what was done or what to fix; disagree if the person thinks they broke no rule; notme if they say someone else did it or the notice has the wrong person or home (a dog they do not have); fixed if they already fixed it; before if it was already there when they bought the home or a previous owner did it; approved if the association approved it earlier, for this owner or an earlier one, or if the documents say that no answer in time counts as approval; theirs if it is the association's to maintain or its contractor or common area caused it; time if they will fix it and need a clear deadline; bigger if the association wants the whole thing replaced (a roof, siding, windows) and the person thinks repairing the damaged part may be enough or doubts it is needed", options: choicesOf(VIOLATION_STANCES as Record<string, string>) },
    { key: "fine", kind: "text", exact: true, label: "Fine already charged, if any (e.g. 50)", about: "the dollar amount of a fine already charged for this notice, a plain number; leave out if they only warned of one" },
    { key: "noticeDate", kind: "text", label: "Date on the notice (optional)", about: "the date of the notice, if said" },
    { key: "since", kind: "text", label: "How long has it been there or like this? (e.g. 2014, or about 12 years)", about: "when the thing in the notice was built, put up or changed, or how long it has been that way, as a year or a number of years (2014, about 12 years), only if the person said so; leave out for conduct such as parking, trash or noise" },
    { key: "bought", kind: "text", more: true, label: "When you bought the home, if it was already like this (e.g. March 2021)", about: "when the person bought the home, only if the condition was there before they owned it" },
    { key: "approvedOn", kind: "text", more: true, label: "Date of the approval, if the association approved it (e.g. June 4, 2024)", about: "the date of the association's written approval, only if they have one in writing" },
    { key: "deemed", kind: "check", label: "Nobody answered my request in time, and our documents say that counts as approval.", about: "true only if the person asked for approval, got no answer within the time the documents give, and the documents say silence counts as approval; not when the association approved it in writing", when: (a) => a.stance === "approved" && a.earlierOwner !== true },
    { key: "earlierOwner", kind: "check", label: "The approval was given to an earlier owner. It was here when I bought the home.", about: "true only if the association approved it for a previous owner and it was already in place when the person bought the home", when: (a) => a.stance === "approved" },
    { key: "reapplied", kind: "check", more: true, label: "They had me apply again.", about: "true only if the association asked the person to file a new application for the same thing", when: (a) => a.stance === "approved" && a.earlierOwner === true },
    { key: "ordered", kind: "check", more: true, label: "They already told me to remove it.", about: "true only if the board or a hearing already told the person to remove or undo it", when: (a) => a.stance === "approved" && a.earlierOwner === true },
    { key: "claim", kind: "check", label: "They want me to make an insurance claim for it.", about: "true if the association told the person to file a claim with their own insurer for this work", when: (a) => a.stance === "bigger" },
    { key: "others", kind: "text", label: "Other homes that got the same request (e.g. several townhouses in our row)", about: "other homes the association told to do the same replacement, a short noun phrase, only if said", when: (a) => a.stance === "bigger" },
    { key: "side", kind: "text", long: true, label: "Your side, in one or two sentences (optional)", about: "the person's own explanation of the facts, if said" },
    { key: "complaints", kind: "check", label: "Notices keep coming after complaints, and nobody shows me proof.", about: "true if the association sent more than one notice because of complaints and did not show photos or say who checked", when: (a) => a.stance !== "bigger" },
    { key: "closedOff", kind: "check", label: "They say it is too late to dispute, or that no hearing is needed.", about: "true if the association refused a hearing or said the time to dispute the notice has passed", when: (a) => a.complaints === true && a.stance !== "bigger" },
    { key: "enters", kind: "check", more: true, label: "A neighbor has come into my yard without permission.", about: "true only if the person says a neighbor came onto their property without permission; not the association or its workers" },
    { key: "enteredWhen", kind: "text", more: true, label: "When that happened (e.g. December 20, on my camera)", about: "the date the neighbor came in and whether a camera shows it, a short phrase that fits in parentheses", when: (a) => a.enters === true },
    { key: "heard", kind: "check", label: "They held a hearing without telling me first which incident it was about.", about: "true if the person was called to a hearing, panel or review and was not told beforehand what incident or complaint it was about, or was told only there that it was about something else" },
    { key: "allows", kind: "text", long: true, label: "Optional: what your documents say that allows it (e.g. section 2.9 allows shrubs in the front yard)", about: "a provision in the declaration, bylaws or rules that the person says allows the thing in the notice, with the section if given and their wording; only what they said", when: (a) => a.stance !== "fixed" && a.stance !== "time" },
    { key: "inside", kind: "check", label: "It is about something inside my home that shows through a window (lights, a lamp, furniture).", about: "true if the notice is about something inside the home that is only visible from outside through a window or door" },
    { key: "restore", kind: "check", more: true, label: "They want me to build something back to the original design.", about: "true if the notice tells the owner to build, install or restore something that was supposedly there originally (a wall, a gate), not only to remove or fix something", when: (a) => a.stance !== "fixed" },
    { key: "loose", kind: "check", more: true, label: "It stands on its own. Nothing is attached to the building or the ground.", about: "true if the thing in the notice is freestanding and movable (string lights on poles in planters, an umbrella, a screen on feet) and the association calls it a structural or architectural change" },
    { key: "likeKind", kind: "check", more: true, label: "It was only a repair, with the same material and color as before.", about: "true if the work in the notice only repaired something with like materials and the association calls it an improvement or change" },
    { key: "toldOk", kind: "text", more: true, label: "If someone from the association told you it was fine: who and when? (e.g. the building superintendent, in January)", about: "who from the association said it was allowed and when, a short phrase, only when it was not in writing", when: (a) => a.stance !== "approved" && a.stance !== "notme" },
    { key: "anyOk", kind: "check", more: true, label: "I will use any color or product they approve. They never said which.", about: "true if the person would accept whatever is allowed and the association never named an allowed color or product" },
    { key: "defer", kind: "text", more: true, label: "If you cannot afford to redo it now: when could it be replaced? (e.g. the next roof replacement or the sale of the home)", about: "for finished work that does not meet the standard and would be costly to redo: the later moment the person offers to replace it, completing 'it may stay until ...'", when: (a) => a.stance !== "fixed" && a.stance !== "notme" },
    { key: "leftBy", kind: "text", more: true, label: "If the seller or builder left it like this: who? (e.g. Lakeview Homes, the builder)", about: "the seller or builder who made the change or left it undone before the person bought the home, by name or as the seller or the builder; only when the person says so", when: (a) => a.stance === "before" || a.stance === "time" || a.stance === "fixed" },
    { key: "vendor", kind: "check", more: true, label: "The notice came with ads, coupons or names of contractors.", about: "true only if the association's letter named, advertised or enclosed coupons for companies to do the work" },
    { key: "resolvedOn", kind: "text", more: true, label: "If they closed this once and opened it again: when did they close it? (e.g. May 12)", about: "when the association marked this same matter resolved or closed before opening it again, as a date or month; write yes if it was closed and no date is known; leave out if it was never closed" },
    { key: "nowAbout", kind: "text", more: true, label: "If they now talk about something else under the same notice: what? (e.g. the trim paint)", about: "a different matter the association now raises under the same notice, in a few words; leave out if it is the same matter" },
    { key: "plan", kind: "text", long: true, label: "What you will do so it does not happen again (e.g. only an adult walks the dog, on a short leash)", about: "steps the person says they have taken or will take so it does not happen again; only what they said or agreed to" },
    { key: "closing", kind: "text", label: "Selling? Your closing date (e.g. August 1)", about: "the closing date, only if the person is selling this home and the notice is still open" },
    { ...STATE, required: false, ask: undefined, label: "Your state (optional; we name your state's notice and hearing law if it has one)" },
    { key: "condo", kind: "check", label: "My home is a condominium.", about: "true if the home is a condominium or condo unit" },
    { key: "knowsNeighbor", kind: "check", more: true, label: "It is about noise, I know which neighbor reported it, and we can still talk.", about: "true only for a noise complaint, when the person knows for certain which neighbor complained (they spoke or that neighbor told them) and is not afraid of them; leave out if they only suspect who it was", when: (a) => noiseMatter(a.about, a.side) },
    { key: "neighbor", kind: "text", exact: true, more: true, label: "That neighbor's name (optional)", about: "the name of the neighbor who came into the yard or, for noise, who complained, if said", when: (a) => a.enters === true || (a.knowsNeighbor === true && noiseMatter(a.about, a.side)) },
    ...SIGN,
  ],
  subject: (a) => (a.closing ? "Violation notice to settle before my closing" : a.stance === "bigger" ? "Repair or full replacement: please send the report" : "Reply to a violation notice"),
  note: (a) => (a.closing ? "Send both letters today. The lender decides what it accepts, not the association, so ask it now. When the notice is closed, send that answer to the closing agent." : childRule(`${a.about ?? ""}. ${a.side ?? ""}`) ? "A rule that limits only children, such as where they may play, may be housing discrimination against families with children under the federal Fair Housing Act (42 U.S.C. §3604). A free complaint can be filed with HUD within one year (42 U.S.C. §3610)." : null),
  second: (a) => {
    const body = closingLetter(texts(a, "closing", "about", "stance", "name", "home"));
    const opinion = body ? null : opinionLetter(texts(a, "stance", "about", "others", "name", "home"));
    if (opinion) return { title: "To a contractor you choose: a written opinion", recipient: "Email of a licensed contractor you choose, not the one the association sent", subject: "Written opinion needed: repair or replace", body: opinion, watch: false };
    const left = body ? null : leftByLetter(texts(a, "leftBy", "about", "bought", "name", "home"));
    if (left) return { title: "To the seller or builder who left it like this", recipient: "Email of the seller, their agent or the builder", subject: "A notice about work done before I bought the home", body: left, watch: false };
    return body ? { title: "To the closing agent, the agents and the lender", recipient: "Emails of your closing agent, both real estate agents and the buyer's lender", subject: "Open association notice before our closing", body, watch: false } : stayOut(a) ?? noiseNote(a);
  },
  letter: (a) => violationResponseLetter({ ...a, stance: typeof a.stance === "string" ? a.stance : "", ...checks(a, "condo", "heard", "knowsNeighbor", "claim", "inside", "vendor", "restore", "deemed", "loose", "likeKind", "anyOk", "earlierOwner", "reapplied", "ordered", "complaints", "closedOff", "enters", "renter") }),
  // 几家都被要求整个换的，信下面出“请邻居一起签”。
  joint: (a) => biggerJointItems(texts(a, "stance", "about", "others")),
  // 信里已经逐项要了的，它换个说法再要一遍就不收（2026-12-23 实测：规则和证据各要了两遍）。要对方留住录像的不算重复。
  covers: (a) => [
    /^(?!.*\b(?:keep|preserve|save)\b).*\bexact (?:rule|section|provision)\b/i,
    /^(?!.*\b(?:keep|preserve|save)\b).*\b(?:written complaint|all evidence|any evidence|the evidence)\b/i,
    ...(a.closing ? [/\b(?:hearing|resolved?|closed?|settled?)\b[^.]{0,80}\bbefore\b[^.]{0,40}\bclosing\b/i, /\b(?:re-?inspect\w*|new inspection|inspection date)\b/i, /\bwhat photo\b/i] : []),
    ...(a.stance === "bigger" ? [/\b(?:inspection report|inspector|marked photos?)\b/i, /\b(?:date|cause)\b[^.?]{0,40}\b(?:damage|loss|event)\b/i, /\brepair\b[^.?]{0,60}\b(?:instead|enough|accept)/i] : []),
    ...(a.complaints === true ? [/^(?!.*\b(?:keep|preserve|save)\b).*\b(?:proof|photos?|verif\w+|who (?:checked|complained))\b/i] : []),
    ...(a.heard === true ? [/\bno (?:fine|decision|further action)\b[^.]{0,120}\b(?:hearing|respond|answer)\b/i] : []),
  ],
};
