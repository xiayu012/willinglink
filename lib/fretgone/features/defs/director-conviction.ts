import { CONVICTION_LAW, convictionLaw, convictionSplit, ownRecordLetter, seatQuestionLetter } from "@/workers/gmail/director-conviction.mjs";
import { STATE } from "../common";
import { type Answers, checks, choicesOf, type FeatureManifest, SIGN, texts } from "../types";

// 董事或候选人有定罪记录（2026-12-23 读帖 1xn2kmd、1dfhtwq）。两边的道理和没写进信的东西见 director-conviction.mjs；各州法条见 law-sweeps/director-conviction.mjs。
const facts = (a: Answers) => ({ ...texts(a, "who", "record", "seat", "state", "hoaName", "name", "home"), ...checks(a, "condo", "money") });
const own = (a: Answers) => a.who === "me";
const law = (a: Answers) => typeof a.state === "string" && convictionLaw(a.state, a.condo === true) !== "";

export const directorConviction: FeatureManifest = {
  id: "director-conviction",
  title: "A board member has a criminal record",
  what: "A director or candidate has a criminal conviction and people ask whether that person may serve or handle the money. The letter goes to the board only: is this person eligible under the law and the bylaws, does the theft insurance cover them, and who approves payments meanwhile. Or you are the director with the record: tell the other directors first, and step back from the money until the insurer answers.",
  example: "In Texas we just learned our HOA president was convicted of embezzling from a union in 2009. The board knew and never told owners, and the president signs our checks. I'm Ana Reyes, Oak Hollow HOA.",
  pickNote: "Only for a conviction shown by a public court record, about a director, an officer or a candidate; or a director whose own record is coming out, also when they call it blackmail or slander (who: me). Private payments already seen in the books: missing-money for a director, records for an owner. Removing the person by a vote: also offer petition. A record of a resident who is not on the board is not this.",
  audience: "both",
  lawSwept: true,
  card: { group: "board", button: "Ask if they may serve", text: "A director or candidate was convicted of a crime? Ask the board in writing whether they may serve, whether the insurance covers them, and who watches the money." },
  steps: (a) => own(a)
    ? [
        { title: "Say it first", text: "A conviction is a public record. Telling neighbors about a true one is usually not a crime, and suing over it mostly spreads it. Your own short letter does more for you." },
        { title: "Was there a demand?", text: "Blackmail means someone asked for money or a favor to keep quiet. If that happened, keep the message with its date and take it to the police. If a neighbor only talked, there is nothing to report." },
        { title: "Take your hands off the money", text: "Policies against theft by insiders often leave out a person the association knows took money before. Until the agent answers in writing, let two other directors approve payments." },
        { title: law(a) ? "Your state has a rule on this" : "Check whether you may serve", text: law(a) ? "The letter names it. Read it before you send. If it says you may not serve, resign in writing: that is better than being removed." : "Look at the bylaws and election rules first. We know of seven places with a state rule for association boards, so tell us the state." },
        { title: "Your own case is yours to pay for", text: "Association money and its lawyer cannot be used for a personal dispute. For advice about an old plea or clearing a record, ask the public defender's office or legal aid." },
        { title: "Then the owners decide", text: "Bring the letter, the insurer's answer and what you have done for the community to the election. Some owners will still vote no, and that is their right." },
      ]
    : [
        { title: "Work from the court record", text: "Look the case up on the court's own website or at the clerk's office. Check the full name and age, and that it ended in a conviction, not only an arrest. Leave out everything else about the person." },
        { title: "Write to the board, not to everyone", text: "A wrong name sent to the whole community can turn into a claim against you. The letter asks questions and accuses nobody." },
        { title: "Insurance is the strongest question", text: "If the policy against theft by insiders does not cover this person, every owner carries the risk. That is true in every state, whatever the bylaws say." },
        law(a)
          ? { title: "Your state has a rule on this", text: a.state === "Texas" ? "In Texas the board has to be handed written evidence from a law enforcement record. A news story is not enough. The Texas Department of Public Safety runs a public search for conviction records. Attach the paper to the letter." : "The letter names it. Attach the court record." }
          : { title: "Most states leave it to the bylaws", text: "We found a rule for association boards in seven places. Elsewhere look in the bylaws and election rules. Owners can also vote to add one for future elections." },
        { title: "No answer, or the board shrugs?", text: "Any owner can ask for the insurance policy and the bank records. Then the owners can vote: use Remove directors or call a vote. An honest director with an old record may well win it." },
      ],
  recipient: "Every director and the manager",
  fields: [
    { key: "who", kind: "choice", label: "Whose record is it?", about: "me when the person writing is the director or candidate with the record; other when it is about someone else", options: choicesOf({ other: "A director's or candidate's", me: "Mine" }), required: true, ask: "Is the record yours or someone else's?" },
    { ...STATE, required: false, ask: "Which state is the community in?" },
    { key: "condo", kind: "check", label: "Our community is a condominium.", about: "true if the community is a condominium", when: (a) => typeof a.state === "string" && a.state in CONVICTION_LAW && convictionSplit(a.state) },
    { key: "seat", kind: "choice", label: "Is this person on the board or running?", about: "director if already on the board, candidate if running", options: choicesOf({ director: "On the board", candidate: "Running for the board" }), when: (a) => !own(a) },
    { key: "record", kind: "text", label: "The conviction: crime, court, year (e.g. theft, county court, 2019)", about: "the conviction only: crime, court and year, as a short noun phrase, as said; no name, no excuses, no other accusations, nothing about family; leave empty if only an arrest or a rumor", required: true, ask: "What was the conviction, in which court and year?" },
    { key: "money", kind: "check", label: "This person signs checks, holds a card or can use the bank account.", about: "true if the person with the record handles the association's money now" },
    ...SIGN,
  ],
  subject: (a) => own(a) ? "Something you should hear from me" : "A question about eligibility and our insurance",
  watch: (a) => !own(a),
  letter: (a) => own(a) ? ownRecordLetter(facts(a)) : seatQuestionLetter(facts(a)),
};
