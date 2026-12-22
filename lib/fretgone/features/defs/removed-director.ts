import { REMOVAL_LAW, removedDirectorLetter, SEAT_COURT } from "@/workers/gmail/removed-director.mjs";
import { checks, SIGN, texts, type FeatureManifest } from "../types";

const STATES = Object.keys(REMOVAL_LAW);
const courtOf = (state: unknown) => (typeof state === "string" ? (SEAT_COURT as Record<string, { note: string }>)[state] : undefined);

// 当选的董事被其他董事自己赶下台（2026-12-22，逐帖研究 1tf7kcv）。法条和边界见 removed-director.mjs。
export const removedDirector: FeatureManifest = {
  id: "removed-director",
  title: "The other directors removed an elected director",
  what: "Owners elected a director, and the other directors then said that person is off the board, without an owner vote. A letter to every director asks for the record of the owners' vote or the seat back in writing, for the rule they rely on, and for a correction if they told owners something damaging. It names the state's removal law where we have read it, and the court that can decide who holds the seat in five states.",
  example: "I was elected to our HOA board in March 2026 in North Carolina. On May 2 the other four directors emailed me that I am removed because the bylaws say a director must be on the deed. My home is in a trust. Then the meeting agenda told everyone I was removed after a thorough check of my background. I'm Dana Holt, 12 Elm Street, Oak Hollow HOA.",
  pickNote: "Only when fellow directors, a manager or a lawyer removed or shut out a director whom owners elected, without an owner vote; for that director or for an owner who objects. Owners who want a director out: petition. A director still in office who is left out of decisions: director-record. A doubtful election: board-election. An officer title (president, treasurer) taken away while the person stays a director is usually for the board to decide: not this.",
  audience: "both",
  card: { group: "board", button: "Ask for the seat back", text: "Owners elected a director and the other directors pushed that person out? Ask for the owners' vote or the seat back, and for a correction of what owners were told." },
  steps: (a) => [
    { title: "Read the bylaws on removal and on who may serve", text: "Copy the full text of both parts, including any line about trusts or companies that own a home. The board may have quoted only half of it." },
    { title: "Send this to every director, and copy the manager", text: "It asks for the owners' vote, or the seat back in writing. It also says that if there was a vote or a real eligibility problem, you will accept it." },
    ...(a.background ? [{ title: "Find out who ordered a background report", text: "Ask the background check companies for your own file. Federal law makes them tell you who obtained a report on you in the past year, or in the past two years if it was for employment (15 U.S.C. 1681g(a)(3)). The board cannot stop that request." }] : []),
    ...(a.published ? [{ title: "Keep what owners were told", text: "Save the agenda, the emails and who received them, and write down what neighbors said to you and when. If the statement was false and hurt you, ask a lawyer soon: the time to sue over a false statement can be short." }] : []),
    { title: "If they do not answer", text: `Take the letter to the owners. They elected the director, and they can call a meeting and vote.${courtOf(a.state)?.note ? ` ${courtOf(a.state)?.note}` : courtOf(a.state) ? " Your state's law also lets a court decide who holds the seat; talk to a lawyer soon, because waiting can hurt the case." : ""}` },
  ],
  recipient: "Every director (and the manager)",
  fields: [
    { key: "state", kind: "state", label: "State (optional; choose it if listed)", about: "US state of the home, full name", states: STATES },
    { key: "who", kind: "choice", label: "Who was removed?", about: "me if the person writing is the removed director; other if they are an owner writing about another director", options: [{ id: "me", label: "I was" }, { id: "other", label: "Another director, and I am an owner" }] },
    { key: "director", kind: "text", exact: true, label: "Name of the removed director", about: "name of the removed director, when it is not the person writing", when: (a) => a.who === "other" },
    { key: "elected", kind: "text", label: "When or how owners elected them (e.g. at the March 2026 annual meeting)", about: "when or at which meeting the owners elected the director, if said" },
    { key: "told", kind: "text", label: "Date the removal was announced (e.g. May 2)", about: "only the date the director was told of the removal, if said" },
    { key: "reason", kind: "text", long: true, label: "The reason the board gave, if any", about: "the reason the board gave for the removal, closely, if any was given; leave out when none was given" },
    { key: "eligible", kind: "text", long: true, label: "Why you are eligible, if they say you are not (e.g. my home is held in a trust and the bylaws allow that)", about: "facts the person gave that make them eligible to serve, written as I or my; leave out if not said", when: (a) => a.who !== "other" },
    { key: "published", kind: "text", long: true, label: "What owners were told about it (e.g. the agenda said it followed a check of my background)", about: "what the board told other owners about the removal and where, closely and without comment, if said" },
    { key: "background", kind: "check", label: "The board said it checked my background.", about: "true only if the board said or wrote that it checked the person's background", when: (a) => a.who !== "other" },
    { key: "gag", kind: "check", label: "They also said not to attend meetings or talk with neighbors.", about: "true if the board told the removed director not to attend meetings or not to talk with neighbors" },
    ...SIGN,
  ],
  subject: "Removal of an elected director: request for the owners' vote or the seat back",
  letter: (a) => removedDirectorLetter({ ...texts(a, "state", "who", "director", "elected", "told", "reason", "eligible", "published", "hoaName", "name", "home"), ...checks(a, "background", "gag") }),
};
