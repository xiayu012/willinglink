import { boardSeatsLetter, seatAppointment } from "@/workers/gmail/board-seats.mjs";
import { STATE } from "../common";
import { SIGN, texts, type Answers, type FeatureManifest } from "../types";

const director = (a: Answers) => a.who === "director";

/* 没人肯进董事会（2026-12-23，r/HOA 1wu0ry6）。设计理由在 workers/gmail/board-seats.mjs 开头，补席位的条文在 board-seats-law.mjs。 
 * 以前是手写页面：不知道还剩几位董事就不出信，也没有地方写每户要多花多少、什么时候走、教不教。 */
export const boardSeats: FeatureManifest = {
  id: "board-seats",
  title: "Fill empty board seats",
  what: "Nobody will serve, or too few directors are left: one letter to every owner with what it costs each home, a short list of jobs to pick from by number, and the day you need an answer. We count the replies. A second letter gets the people who say yes appointed.",
  example: "I'm Maria Sanchez at 1909 Brightwater Lane in Raleigh, North Carolina, and I'm an owner in the Brightwater Commons HOA. We only have two directors left out of the required three, and on April 5 the board deadlocked on the budget vote. I'd like to invite neighbors who are willing to serve and ask the board to appoint them to the empty seats.",
  pickNote: "For a director or an owner who needs neighbors to volunteer, including a director who will leave when the term ends and wants someone to take over. Not when no director is left at all (no-board-meeting), and not for a resignation letter by itself (board-role).",
  audience: "both",
  lawSwept: true,
  order: 110,
  card: { group: "board", button: "Fill empty board seats", text: "Nobody wants to serve? Show every owner what it costs them, let each pick one small job or a seat, and get the ones who say yes appointed." },
  steps: (a) => [
    { title: "Send it to every owner", text: "Each owner replies with a number. We count the replies and remind the ones who have not answered." },
    { title: "Speak to the ones who picked a number", text: "Agree the job and the day they start, and add their names here." },
    { title: "Get them into the seats", text: director(a) && a.alone === true ? "Saying yes does not make someone a director. The record below appoints them. Check the bylaws under “Vacancies” first: how many seats there are and who fills them." : "Saying yes does not make someone a director. The letter below asks the board to vote on it." },
    ...(director(a) ? [{ title: "Hand over before you leave", text: "Go through the bank access, the bills, the budget and the contracts with the new person, then have your name taken off the bank account and the state filing. Send your own letter with your last day." }] : []),
    { title: "If too few say yes", text: "Let every home choose on its own page: share the work, or pay a management company at a stated price per home. We remind them and count one answer per home.", href: "/owner-survey" },
  ],
  recipient: "Every owner's email",
  watch: () => "group",
  fields: [
    { key: "who", kind: "choice", label: "Are you on the board?", about: "director if the person is on the board or is an officer such as treasurer; owner otherwise", options: [{ id: "director", label: "Yes" }, { id: "owner", label: "No, I am an owner" }] },
    { ...STATE, required: false, ask: undefined, label: "Your state (for who can fill an empty seat)" },
    { key: "directors", kind: "text", label: "Directors left (for example 2)", about: "how many directors are left, only a number the person gave; one if they said they are the only director" },
    { key: "alone", kind: "check", label: "I am the only director in office.", about: "true only if the person says no other director is in office; not when others hold seats but do little", when: director },
    { key: "money", kind: "text", long: true, label: "What it costs each home (one per line)", about: "money facts owners should see, separated by semicolons: what dues are or will be, what more each home will need to pay and when, how far reserves fell; only figures the person gave, without blaming anyone" },
    { key: "waiting", kind: "text", label: "Repairs or decisions that are stuck", about: "repairs or decisions waiting because the board is short of people, separated by semicolons, only if the person said so" },
    { key: "reserves", kind: "text", more: true, label: "Reserves funded (for example 30%)", about: "how well the reserves are funded, only if the person said it and it is not already in money" },
    { key: "done", kind: "text", long: true, label: "What you have already done (one per line)", about: "what the person has already done for the association, as short facts separated by semicolons, such as raising the dues to break even or cutting a contract", when: director },
    { key: "leaving", kind: "text", label: "When you leave the board (e.g. when my term ends in May 2027)", about: "when the person will leave the board, worded to follow 'I am leaving the board', such as when my term ends next year; only if they said they will leave", when: director },
    { key: "help", kind: "text", label: "What you offer whoever takes over (e.g. I will train you)", about: "the help the person offers whoever takes over, as a full sentence starting with I; never add hours or amounts they did not say", when: director },
    { key: "jobs", kind: "text", long: true, label: "Jobs people can pick (one per line; we list three if you leave this empty)", about: "small jobs the person wants others to take, separated by semicolons, only if they named them", more: true },
    { key: "company", kind: "text", label: "Price of a management company, if you have one (e.g. $18 per home a month)", about: "the price a management company quoted, only if the person gave one", more: true },
    { key: "volunteers", kind: "text", label: "Who has said yes so far (names)", about: "names of owners who have agreed to serve on the board, separated by semicolons" },
    ...SIGN.slice(0, 2),
    { key: "role", kind: "text", label: "Your role (e.g. Treasurer)", about: "the person's board role, if said", when: director },
    ...SIGN.slice(2),
  ],
  subject: "Our board is short of people: please pick one",
  letter: (a) => boardSeatsLetter(texts(a, "who", "directors", "money", "waiting", "reserves", "done", "leaving", "help", "jobs", "company", "hoaName", "name", "role", "home")),
  second: (a) => seatAppointment({ ...texts(a, "who", "volunteers", "state", "hoaName", "name", "role", "home"), alone: a.alone === true }),
};
