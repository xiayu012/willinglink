import { petitionHomes, renterSpendingLetter, spendingJointItems, spendingLetter, spendingNotice } from "@/workers/gmail/spending-notice.mjs";
import { GATE_FACTS, IDEA_STEPS, ideaJointItems, ideaLetter, ideaNotice, isGate } from "@/workers/gmail/owner-idea.mjs";
import { STATE_NOT_ASKED } from "../common";
import { type Answers, checks, SIGN, texts, type FeatureManifest } from "../types";

// 原来只有一封请董事会把信转给业主的邮件（2026-12-23 读帖 1rctyh6 改）：想瞒着的正是董事会，业主多半收不到。
// 现在三样东西一起出：给董事会的信、给每一户的一页、一户一签的联名链接。为什么这样写见 workers/gmail/spending-notice.mjs 开头。
const facts = (a: Answers) => ({ ...a, ...checks(a, "insider"), condo: a.condo === true || a.homeKind === "condo" });
// 董事会还没决定、只是一位业主的主意（2026-12-23 读帖 ucmb7z，装大门）：信、通知和联名都换成“先把事实摆出来”，见 owner-idea.mjs。
const idea = (a: Answers) => a.idea === true;
const gate = (a: Answers) => isGate(typeof a.expense === "string" ? a.expense : "");
const ideaFacts = (a: Answers) => texts(a, "expense", "claim", "cost", "problem", "shared", "why", "needs", "instead", "homes", "hoaName", "name", "home");
const florida = (a: Answers) => a.state === "Florida";

export const expenseDiscussion: FeatureManifest = {
  id: "expense-discussion",
  title: "Tell every owner before the board spends the money",
  what: "The board is about to spend on something most owners have not heard of, or that they may not want while repairs wait: ask it to hold off until every owner knows the price and the meeting date, tell the neighbors yourself, and collect one signature per home. Also when one owner pushes a costly idea, such as a gate, that all homes would pay for: a letter that asks for the evidence, the full price per home and the cheaper choices first.",
  example: "Our board in Leon County, Florida wants to spend almost $10,000 on a marble sign next to the pool, partly from the reserve account. We have 134 houses and hardly anyone knows. The pool will need resurfacing and there is no plan to pay for it. I want them to wait until all owners know about it.",
  pickNote: "Only when the board plans a purchase or project and it is not finished: most owners do not know, or they would rather spend the money elsewhere. Also when one owner or director proposes something costly that nobody has checked, for example a gate at the entrance, and the person wants facts for the meeting. Not when each home is being charged extra for it (use special assessment tools), not when dues went up (assessment-increase), and not for a purchase already made and paid (records or hoa-audit).",
  audience: "owner",
  order: 70,
  lawSwept: true,
  card: { group: "money", button: "Tell every owner first", text: "The board plans to spend on something most owners have not heard of. Ask it to wait for a meeting everyone knows about, tell your neighbors, and collect one signature per home." },
  steps: (a) => {
    if (a.renter === true) return [
      { title: "Write to the board", text: "Ask for the purchase to be discussed at an open meeting that residents and owners are told about, and for its date." },
      { title: "Tell your landlord", text: "Signing and voting belong to owners. If a signed request would help, your landlord can start or join one." },
    ];
    if (idea(a)) return gate(a) ? [IDEA_STEPS[0], ...GATE_FACTS, ...IDEA_STEPS.slice(1)] : IDEA_STEPS;
    const need = petitionHomes(a.homes);
    return [
      { title: "Write to the board today", text: "Ask it not to sign or pay a deposit before owners have heard about it at a meeting. Once a contract is signed, stopping it can cost everyone money." },
      { title: "Get your signing link", text: "Use the button under the letter. One signature per home, and we count them." },
      { title: "Reach every home", text: "Send the second letter with the signing link to every owner. If you do not have their emails, print one for each door. Ask the manager to forward it too, but do not wait for that." },
      florida(a)
        ? { title: need ? `Get ${need} homes to sign` : "Get 20 percent to sign", text: "In Florida, when 20 percent of the votes petition for it, the board must take the item up at a meeting within 60 days. The board still decides, so bring people who will speak." }
        : { title: "If the board will not hold a meeting", text: "Owners can usually call their own meeting with enough signatures. Use Remove directors or call a vote, which knows the number in many states." },
      { title: "Go to the meeting together", text: "To bring the board a count of what owners would choose, use Ask every owner what they prefer." },
    ];
  },
  recipient: "Board and manager emails",
  fields: [
    STATE_NOT_ASKED,
    { key: "condo", kind: "check", when: florida, label: "My home is a condominium.", about: "true if the home is a condominium or condo unit" },
    { key: "expense", kind: "text", long: true, label: "What the board plans to buy or build, and the price (e.g. a marble sign by the pool, almost $10,000)", about: "only the purchase or project itself: what it is, where, and the price if said, as a noun phrase; no opinions, and not where the money comes from", required: true, ask: "What does the board want to spend on, and about how much is it?" },
    { key: "funds", kind: "text", label: "Where the money comes from, if you know (e.g. last year's surplus and part of the reserve account)", about: "which account or money would pay for it, as a noun phrase, if said" },
    { key: "why", kind: "text", long: true, label: "What concerns you about it", about: "why the owner objects or wants to wait, in full sentences and in the first person; facts only, no accusations about anyone's motives" },
    { key: "needs", kind: "text", label: "What still needs money (e.g. resurfacing the pool and repairing its chair lift)", about: "repairs or replacements that still have to be paid for, as a noun phrase, if said" },
    { key: "instead", kind: "text", label: "What you would accept instead (e.g. a brick sign at the entrance)", about: "a change or another option the owner would accept, only if they said one; not the request to wait or to tell owners" },
    { key: "homes", kind: "text", label: "How many homes are in the community", about: "the number of homes or units in the community, a number, if said" },
    { key: "idea", kind: "check", label: "It is one owner's idea so far. The board has not decided.", about: "It is one owner's idea so far. The board has not decided." },
    { key: "claim", kind: "text", long: true, when: idea, label: "What they say it will do (e.g. It will raise the value of each home by $30,000)", about: "What they say it will do (e.g. It will raise the value of each home by $30,000)" },
    { key: "cost", kind: "text", when: idea, label: "What you think it would cost (e.g. at least $300,000 for all of us)", about: "What you think it would cost (e.g. at least $300,000 for all of us)" },
    { key: "problem", kind: "text", when: idea, label: "The problem it should solve (e.g. packages taken from doorsteps)", about: "The problem it should solve (e.g. packages taken from doorsteps)" },
    { key: "shared", kind: "text", when: (a) => idea(a) && gate(a), label: "Who else uses that driveway or road (e.g. three apartment buildings)", about: "Who else uses that driveway or road (e.g. three apartment buildings)" },
    { key: "insider", kind: "check", more: true, label: "The work would go to someone who lives here.", about: "true only if an owner, resident, director or their relative would be paid for it or supply it" },
    ...SIGN,
  ],
  subject: (a) => (idea(a) ? "Before anything is ordered: the facts every owner needs" : "Please tell every owner before this purchase is decided"),
  // 租客：不出联名链接和发给每一户的那一页（那是业主的事），只请他告诉房东。
  note: (a) => (a.renter === true ? "You rent, so you cannot sign as an owner. If you want owners to sign a request, tell your landlord about this." : null),
  joint: (a) => (a.renter === true ? [] : idea(a) ? ideaJointItems(ideaFacts(a)) : spendingJointItems(facts(a))),
  letter: (a) => (a.renter === true ? renterSpendingLetter(texts(a, "expense", "hoaName", "name", "home")) : idea(a) ? ideaLetter(ideaFacts(a)) : spendingLetter(facts(a))),
  second: (a) => (a.renter === true ? null : idea(a) ? ideaNotice(ideaFacts(a)) : spendingNotice(facts(a))),
};
