import { boardCallNotice, callersNeeded } from "@/workers/gmail/board-call.mjs";
import { ownersTurnoutLetter } from "@/workers/gmail/court-step.mjs";
import { dissentNote } from "@/workers/gmail/director-duty.mjs";
import { DIRECTOR_ASKS, directorRecordLetter } from "@/workers/gmail/director-record.mjs";
import { residentFamilyLetter, residentNoticeMemo } from "@/workers/gmail/resident-notice.mjs";
import { STATE } from "../common";
import { choicesOf, lists, SIGN, texts, type Answers, type FeatureManifest } from "../types";

// 董事会这一侧：一位董事写给全体董事（2026-12-18，读董事没办成的帖子发现；车轮先碾后做）。业主投诉某位董事另有 board-conduct。要文件或要同等权限且填了州时，信里加一句该州赋予董事查阅权的条文（18 州有明文，见 law-sweeps.mjs，写成“如果协会是非营利公司”）。
const meeting = (a: Answers) => Array.isArray(a.asks) && a.asks.includes("meeting");
// 要开会或要表决时，才问日期、议题和几位董事：够资格的，自己就能发会议通知（board-call.mjs）。
const voting = (a: Answers) => meeting(a) || (Array.isArray(a.asks) && a.asks.includes("vote"));
const mayCall = (a: Answers) => !toOwners(a) && voting(a) && callersNeeded(texts(a, "state", "role", "seats", "joined")) === 0;
// 表决没通过时交的书面异议（director-duty.mjs，2026-12-23，1psig51）：要记异议、要表决或要查数字的才出；能自己发会议通知、日期也有了的，先出通知。
const dissents = (a: Answers) => Array.isArray(a.asks) && ["minutes", "figures"].some((k) => (a.asks as string[]).includes(k));
const toOwners = (a: Answers) => a.sendTo === "owners";
// 替另一户说话：请全体董事对这一户定一次，家人另有自己的一封（resident-notice.mjs，2026-12-23，1swwc65）。
const another = (a: Answers) => !toOwners(a) && a.resident === true;

export const directorRecord: FeatureManifest = {
  id: "director-record",
  title: "Directors or owners will not meet: write what it costs",
  what: "A meeting that cannot happen (no quorum, nobody serves, directors will not meet): the letter states what a court can do and what it costs every owner. Get a board meeting on the calendar when the board never meets or the president will not call one. Or: you are a director and the president, another officer or the majority acts without a board vote, leaves you out of decisions, keeps documents, accounts or the manager and attorney away from you, pushes through something you think is wrong, or will not hold a board meeting; or you want the board, not one officer, to decide a notice sent to another owner who cannot manage it: a memo to every director that states the matter, asks for a recorded vote at a board meeting, the documents a director needs, equal access, and your objection in the minutes.",
  example: "I'm the treasurer on our HOA board. Last week the president signed a $40,000 paving contract without any board vote and will not show the rest of us the other bids. I think it should be paused until the board votes. I'm Ana Reyes, Oak Hollow HOA.",
  pickNote: "Also for any owner or director when owners do not attend or volunteer and no meeting can happen (sendTo owners). Otherwise only when the person is a director or officer and the difficulty is with fellow directors or how the board decides. An owner complaining about a director goes to the director's conduct tool; a director's problem with the management company goes to the board's management company tool. Also for a director who speaks up for another owner's notice (resident true); never use change-request or exception-request for that, since the home is not theirs.",
  audience: "both",
  card: { group: "board", button: "Write the memo", text: "On the board, and the president or the majority acts without a vote or leaves you out? Put it in writing to every director: a recorded vote, the documents, your objection in the minutes." },
  steps: (a) => another(a) ? [
    { title: "Ask the board to decide it once", text: "The memo goes to every director. It asks for one recorded vote and one written answer, and holds the notice until then." },
    { title: "Let the family write for themselves", text: "Send the family the second letter. In their own name it asks for an accommodation because of a disability, which the board has to consider for this one home." },
    { title: "Get the work done, if that is simplest", text: "If someone offers to do the work, get the owner's or the family's written permission first, and agree who looks after it." },
    { title: "Finish it", text: "Ask for the letter that says the notice is closed, and pass it to the family." },
  ] : [
    { title: "Write to all of them at once", text: "A memo to every director is harder to ignore than a hallway conversation, and it shows you raised the matter and when." },
    { title: "Ask the board to act as a board", text: "A recorded vote at a meeting, the documents every director needs, and the same access the others have, or the bylaw under which it is withheld." },
    { title: "Get it into the minutes", text: "The memo asks that your objection and your vote be recorded. It accuses no one." },
    ...(dissents(a) ? [{ title: "If the vote goes against you", text: "Say so before the meeting ends and hand in the page below the memo. A director who sits through a vote and leaves no objection can be treated as having agreed." }, { title: "Then the owners decide", text: "Owners elect the board, and they can ask for a vote or for bids together. Your memo and the vote by name show them who decided what." }] : []),
  ],
  recipient: "Every director's email",
  fields: [
    { key: "sendTo", kind: "choice", label: "Who is this for?", about: "owners when too few owners come or volunteer (no quorum, no candidates) and everyone needs to hear what that costs; otherwise directors", options: [{ id: "directors", label: "My fellow directors" }, { id: "owners", label: "All owners: too few show up or serve" }] },
    { key: "resident", kind: "check", label: "This is about a notice sent to another owner, not to me.", about: "true if the person is a director speaking up for another owner who got a violation notice or a fine", when: (a) => !toOwners(a) },
    { key: "helper", kind: "check", label: "Someone offered to do the work for that owner.", about: "true if anyone (a director, the president, a neighbor) said they would do or pay for the work themselves, even grudgingly", when: another },
    { key: "frail", kind: "check", label: "That owner is disabled, seriously ill or cannot leave home.", about: "true if the other owner is disabled, seriously ill or housebound; the memo itself never mentions it", when: another },
    { key: "person", kind: "text", label: "What the family member who writes calls the owner (e.g. my mother)", about: "how the family member who will send their own letter calls the owner: my mother, my father; leave out if the owner writes", when: (a) => another(a) && a.frail === true },
    { ...STATE, required: false, ask: undefined, label: "Your state (we add what a court can do if nobody meets)", about: "US state of the home, full name; ask for it whenever a meeting that cannot be held is the problem, because the letter then states what a court can do" },
    { key: "issue", kind: "text", long: true, label: "What is happening, in a sentence or two", about: "what the president, an officer or the board majority is doing, short, in the person's words; when resident is true: what the notice says is missing, what is there now and what the rule says, without the owner's health or age", required: true, ask: "What is the board, or one of its members, doing?" },
    { key: "asks", kind: "choices", label: "What you ask for (tick all that apply)", about: "always fill this in from what the person wants: meeting if the person wants a board meeting held or the board never meets; vote if the person wants the matter decided by a board vote; documents if they want documents; access if they are kept from records, accounts, the manager or the attorney; closed if they were made to leave a closed or executive session; minutes if they want their objection recorded or the minutes do not say what they raised; figures if a number from the manager is in doubt, such as a budget line that changed after the board agreed it", options: choicesOf(DIRECTOR_ASKS as Record<string, string>), when: (a) => !toOwners(a) },
    { key: "documents", kind: "text", label: "Which documents (optional)", about: "the documents the director wants to see, if said", when: (a) => Array.isArray(a.asks) && a.asks.includes("documents") },
    { key: "when", kind: "text", label: "The date and time you propose (optional)", about: "the meeting date and time the person proposes, only if they gave one; never work one out yourself", when: (a) => toOwners(a) || voting(a) },
    { key: "place", kind: "text", label: "Where, or the online link (optional)", about: "where the board meeting will be held, only if they said", when: mayCall },
    { key: "seats", kind: "text", exact: true, label: "How many directors are in office now (a number)", about: "how many directors the board has now, digits only, only if they said", when: (a) => !toOwners(a) && voting(a) },
    { key: "joined", kind: "text", label: "Other directors who will call the meeting with you (names)", about: "names of other directors who said they will join in calling a meeting", when: (a) => !toOwners(a) && voting(a) },
    { key: "agenda", kind: "text", label: "What is on the agenda (optional)", about: "what the board meeting should decide, if said; separate items with semicolons", when: voting },
    { key: "bylaw", kind: "text", label: "The bylaw that lets directors call a meeting, if there is one (e.g. Article 5, section 2)", about: "the bylaw that lets directors call a board meeting, only if the person said there is one; give the section if known, otherwise how it works in a few words", when: (a) => Array.isArray(a.asks) && a.asks.includes("meeting") },
    { key: "position", kind: "text", label: "Your position (optional)", about: "what the director thinks should happen, if said" },
    ...SIGN.filter((f) => f.key !== "home"),
    { key: "role", kind: "text", label: "Your role (e.g. Treasurer)", about: "the sender's role on the board such as Treasurer or Director, if said" },
  ],
  subject: (a) => (another(a) ? "To the board: one notice we should decide together" : toOwners(a) ? "Our meeting: please reply to all" : "To the board: a matter for the record"),
  watch: (a) => (toOwners(a) ? "group" : true),
  note: (a) => another(a) ? `Ask the owner or the family before you send this.${a.frail ? " The memo leaves out their health on purpose; the second letter is theirs to send." : ""} Keep anything about a director's paid contract for a separate letter, after this one is settled.` : (!mayCall(a) ? null : `You can probably call this board meeting yourself; read what your bylaws say about it first. ${a.when ? "The notice is below the memo. Send it only if the board does not set a date." : "Fill in a date and the notice of the meeting appears below the memo."}`),
  second: (a) => {
    if (another(a)) return a.frail === true ? residentFamilyLetter({ ...texts(a, "person", "state", "hoaName"), helper: a.helper === true }) : null;
    const body = mayCall(a) ? boardCallNotice(texts(a, "state", "role", "seats", "joined", "when", "place", "agenda", "hoaName", "name")) : "";
    return body ? { title: "If the board sets no date: your own notice of the meeting", recipient: "Every director and the manager", subject: "Notice of a special meeting of the board", body, watch: false }
      : !toOwners(a) && dissents(a) ? { title: "If the vote goes against you: hand this in before the meeting ends", recipient: "The presiding officer and the secretary", subject: "My dissent, for the minutes", body: dissentNote(texts(a, "state", "agenda", "position", "hoaName", "name", "role")), watch: false } : null;
  },
  letter: (a) => (toOwners(a) ? ownersTurnoutLetter(a) : another(a) ? residentNoticeMemo({ ...a, helper: a.helper === true }) : directorRecordLetter({ ...a, ...lists(a, "asks") })),
};
