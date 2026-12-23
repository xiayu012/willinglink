import { aboutSolar, answerChangeLetter, changeInsurerLetter, DECISIONS, earlierApprovalNotice } from "@/workers/gmail/answer-change-request.mjs";
import { SOLAR_DEADLINE, SOLAR_LIMITS } from "@/workers/gmail/change-request.mjs";
import { STATE } from "../common";
import { type Answers, checks, choicesOf, type FeatureManifest, SIGN, texts } from "../types";

const solar = (a: Answers) => aboutSolar(typeof a.change === "string" ? a.change : "");
const solarLaw = (a: Answers) => {
  const s = typeof a.state === "string" ? a.state : "";
  return solar(a) ? [(SOLAR_DEADLINE as Record<string, string>)[s], (SOLAR_LIMITS as Record<string, string>)[s]].filter(Boolean).join(" ") : "";
};
const yes = (a: Answers) => a.decision !== "refuse" && a.decision !== "papers" && a.decision !== "earlier";
const earlier = (a: Answers) => a.decision === "earlier";

// 董事会这一侧：答复一位业主的改建申请（2026-12-23，r/HOA 1u8uyhq）。业主自己申请用 change-request；董事会要罚一户用 board-violation-notice。
// 信是给业主的；装在协会管的屋顶或外墙上时，信后面带一份双方要签的协议，第二封问协会的保险代理。董事会先表决再发，董事不碰头可以各自点链接签（decide-without-meeting）。
export const answerChangeRequest: FeatureManifest = {
  id: "answer-change-request",
  title: "You are on the board: answer an owner's request for a change",
  what: "An owner asked to put up, build or change something (solar panels, a fence, a deck, windows), or did it first and asked afterwards. The board's written answer to that owner: yes with conditions, papers needed first, or no with the reason. When it sits on a roof or wall the association maintains, it comes with an agreement for both sides to sign (who fixes a leak, who takes it down for roof work, insurance, later buyers) and a letter to the association's insurance agent.",
  example: "I'm Priya Shah, secretary of Aspen Row HOA in Colorado. The owner of 14 Aspen Row, a duplex, had solar panels put on the roof and sent us the request form on December 10, after they were already up. The association maintains and insures the roofs. The city permit passed inspection. We are fine with them staying but we worry about leaks later and about our insurance.",
  pickNote: "Also when a board wonders whether to take back an approval an earlier board gave (decision earlier). Only when a board member, committee member or manager has to answer another owner's request or deal with something an owner already put up. Use it before board-proposal, insurance-request or amendment, which are written to a board. An owner asking for their own home uses change-request. To put an owner on notice of a violation with a hearing, use board-violation-notice.",
  audience: "board",
  card: { group: "board", button: "Answer an owner's request", text: "An owner wants to change something, or already did it without asking? Write the board's answer with fair conditions, an agreement about leaks and roof work that both sides sign, and a letter to your insurance agent." },
  lawSwept: true,
  steps: (a) => earlier(a) ? [
    { title: "Do not take it back", text: "An approval in the records is a promise the owner may have spent money on. Taking it back can end in a dispute and tells every owner that an approval is worth nothing. Have the association's lawyer look first if you still want to." },
    { title: "Vote on one rule for older approvals", text: "They last until the thing is next repainted or replaced. A director whose own home is concerned does not vote on it." },
    { title: "Tell the owner, then every home", text: "Send the first letter to the owner and the second to all homes. It names nobody, and it answers the complaints once." },
  ] : [
    ...(solarLaw(a) ? [{ title: "Solar has its own rules in your state", text: `${solarLaw(a)} These rules may work differently for a roof the association owns or two homes share. Send a written answer inside any time limit, and have the association's lawyer check a refusal first.` }] : solar(a) ? [{ title: "Check your state's solar rules first", text: "Many states limit what an association can refuse or ask for. We have no recorded rule for this choice, so check before you refuse." }] : []),
    { title: "Vote, then send it", text: "The letter speaks for the board, so the board decides first and the minutes say so. If the directors cannot meet, each can sign on their own page under Decide without a board meeting." },
    ...(yes(a) && a.shared === true ? [
      { title: "Get the building checked now", text: "Nobody can prove in five years where a leak came from. A dated report and photos from today can. The owner arranges and pays for it, and it protects both sides." },
      { title: "Sign one agreement", text: "It is under the letter. The numbers in it (3 feet, 5 years, 60 days) are a starting point, not law: change them if you agree on others. Have the association's lawyer read it before you sign, and ask about recording it with the county so that a buyer is bound too." },
      { title: "Ask the insurance agent", text: "The second letter asks what the policy covers and whether the premium changes. Get the answer in writing before the board signs." },
    ] : []),
    { title: "Use the same conditions for everyone", text: "Keep this answer in the records. The next owner who asks gets the same conditions, and the board can turn them into a written policy at its next meeting." },
  ],
  recipient: "Owner's email (copy the manager)",
  fields: [
    STATE,
    { key: "decision", kind: "choice", label: "What does the board want to answer?", about: "conditions if the board is willing to allow it, or is unsure, or fears a refusal; papers if it cannot decide without documents; refuse only if the board has decided to say no; earlier if an approval given years ago does not fit the rule and owners complain or the board wonders whether to take it back", options: choicesOf(DECISIONS as Record<string, string>) },
    { key: "change", kind: "text", label: "What the owner put up or asked for (e.g. solar panels)", about: "the thing itself as a short noun phrase, such as solar panels, a cedar fence", required: true, ask: "What did the owner put up or ask for?" },
    { key: "place", kind: "text", label: "Where it sits (e.g. the roof)", about: "the part of the building or lot it sits on, as a short noun phrase such as the roof" },
    { key: "done", kind: "check", label: "It is already in place.", about: "true if the owner did the work before the board answered" },
    { key: "shared", kind: "check", label: "It sits on something the association owns or maintains (roof, outside wall, common area).", about: "true if the association owns, maintains or insures the part it is attached to" },
    { key: "nextDoor", kind: "check", label: "Another home shares that roof or wall.", about: "true if the building is a duplex, townhome row or condo building, or another home shares that roof or wall", when: (a) => a.shared === true },
    { key: "insured", kind: "check", label: "The association insures the building.", about: "true if the association pays the insurance on the building", when: (a) => a.shared === true },
    { key: "permit", kind: "check", label: "The city permit passed its final inspection.", about: "true if the permit was closed or passed inspection" },
    { key: "reasons", kind: "text", long: true, label: "Why the board says no, and the rule it rests on", about: "the board's reason for refusing and the section of the governing documents, only as said", when: (a) => a.decision === "refuse", requiredWhen: (a) => a.decision === "refuse", ask: "Why is the board saying no, and which rule is it based on?" },
    { key: "wouldAccept", kind: "text", long: true, label: "What would make it acceptable", about: "what change to the request the board would accept, if said", when: (a) => a.decision === "refuse" || earlier(a) },
    { key: "papers", kind: "text", long: true, label: "Any other papers you need, one per line", about: "documents the board needs beyond the plan, the contractor's papers and the permit, only if said", more: true },
    { key: "owner", kind: "text", exact: true, label: "The owner's name", about: "the owner's name, if said" },
    { key: "unit", kind: "text", exact: true, label: "The owner's address or unit", about: "the owner's unit or address, if said" },
    { key: "received", kind: "text", label: "When the request came in, or when it was approved (e.g. December 10)", about: "the date the board received the request, or the date of the old approval, if said" },
    { key: "days", kind: "text", more: true, label: "Days to settle it (blank: 30)", about: "number of days the board gives the owner, if said" },
    { key: "contact", kind: "text", exact: true, more: true, label: "How the owner can reach the board", about: "an email or phone for the board, if said" },
    ...SIGN.filter((f) => f.key !== "home"),
    { key: "role", kind: "text", label: "Your role (e.g. Secretary)", about: "the sender's role, if said" },
  ],
  subject: (a) => (earlier(a) ? "Your earlier approval stands" : a.decision === "refuse" ? "The board's answer to your request" : a.decision === "papers" ? "Your request: papers the board needs" : "Your request: the board's answer and conditions"),
  noAsks: true,
  note: (a) => (solar(a) && a.decision === "refuse" ? "Many states do not let an association refuse solar outright. Have the association's lawyer check this before it goes out." : "Send this after the board has voted on it."),
  letter: (a) => answerChangeLetter({ ...texts(a, "decision", "change", "place", "owner", "unit", "received", "reasons", "wouldAccept", "papers", "days", "hoaName", "name", "role", "contact"), ...checks(a, "done", "shared", "nextDoor", "insured", "permit") }),
  second: (a) => (earlier(a) ? { title: "For every home: the same answer", recipient: "All owners' emails", subject: "Older approvals and the rule: the same for every home", body: earlierApprovalNotice(texts(a, "change", "hoaName", "name", "role")), watch: false } : yes(a) && a.shared === true ? { title: "To the association's insurance agent", recipient: "Insurance agent's email", subject: "Question before we approve a change to an insured building", body: changeInsurerLetter({ ...texts(a, "change", "place", "hoaName", "name", "role"), ...checks(a, "done") }), watch: false } : null),
};
