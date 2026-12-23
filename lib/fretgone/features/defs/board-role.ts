import { boardRoleJointItems, boardRoleLetter, roleNote } from "@/workers/gmail/board-role.mjs";
import { STATE } from "../common";
import { SIGN, texts, type Answers, type FeatureManifest } from "../types";

const leaving = (a: Answers) => a.mode === "leave";

// 被硬塞去管协会，或者不想再当董事（2026-12-23，r/HOA er04qa）。设计理由在 workers/gmail/board-role.mjs 开头。
// 不引法条：能不能辞、有没有轮流，都看章程；信里请对方拿出条文。后面怎么办，用现成的“全体业主选一个办法”和联名信接上。
export const boardRole: FeatureManifest = {
  id: "board-role",
  title: "Say no to running the HOA, or step down",
  what: "Told it is your turn to run the association, or on the board and done with it: one letter to the board and all owners. It says plainly that you have not agreed, or that you are leaving and when, keeps your name off the bank, city and vendor lists, and gives owners ways to share the work.",
  example: "I bought a townhome in Mill Row HOA in November. Yesterday the couple who run it told me it is my turn to take over and I can't say no because all owners take turns. I work two jobs and never agreed. I'm afraid they'll give my name to the city and I'll get all the bills. I'm Ana Reyes, Unit 4.",
  pickNote: "For a person pushed to become a director, president or manager who does not want to, or a director or officer who wants to resign. Not for removing someone else (petition), not for filling seats when others are willing (board-seats), and not when every director has already left (no-board-meeting).",
  audience: "both",
  lawSwept: true,
  card: { group: "board", button: "Say no, or step down", text: "Told it is your turn to run the HOA, or want to leave the board? We write one letter to all owners that settles it, keeps your name off the accounts, and gives them ways to share the work." },
  steps: (a) => [
    leaving(a)
      ? { title: "Check two things first", text: "See what your bylaws say about resigning and notice. If you are the only director left, get a replacement or an owners' meeting set before your last day, and pay or pass on any bill that is due." }
      : { title: "Send it to everyone, not only to the person who told you", text: "When all owners read that you said no, no one can tell the city, the bank or a contractor otherwise without the others knowing." },
    { title: "Do not sign anything meanwhile", text: leaving(a) ? "Until the bank and the state filing show the change, keep proof of the day you sent this letter." : "No bank card, state form, contract or key handover. If a bill for the association comes to you, send it back to the board with a copy of this letter." },
    { title: "Let owners pick how the work gets done", text: "Every home gets its own link and chooses: a management company, splitting the jobs, or an elected volunteer. We remind the ones who have not answered and count one answer per home.", href: "/owner-survey" },
  ],
  recipient: "Board and owner emails",
  fields: [
    { key: "mode", kind: "choice", label: "Which one is it?", about: "refuse if someone tells the person they must take over or join the board and they do not want to; leave if the person is on the board now and wants to resign", options: [{ id: "refuse", label: "I was told to take over, and I do not want to" }, { id: "leave", label: "I am on the board and want to step down" }], required: true, ask: "Are you on the board now, or were you told to take it over?" },
    { key: "told", kind: "text", long: true, label: "What they told you (e.g. all owners have to take turns)", about: "what the person was told about having to serve, as a short plain sentence", when: (a) => !leaving(a) },
    { key: "when", kind: "text", label: "The day they told you (e.g. December 22)", about: "the date the person was told, only if they gave one", when: (a) => !leaving(a) },
    { key: "role", kind: "text", label: "Your role (e.g. president)", about: "the person's current board role", when: leaving },
    { key: "term", kind: "check", label: "I am staying until my term ends.", about: "true if the person will leave when the term ends or will not run again, rather than resign before that", when: leaving },
    { key: "last", kind: "text", label: "Your last day (e.g. January 31, or now)", labelFor: (a) => (a.term === true ? "The day your term ends, if you know it (e.g. May 1, 2027)" : "Your last day (e.g. January 31, or now)"), about: "the date the person's time on the board ends, only if they gave one; now if they said they are leaving at once", when: leaving, required: true, requiredWhen: (a) => leaving(a) && a.term !== true, ask: "What is your last day, or are you leaving now?" },
    { ...STATE, required: false, ask: undefined, label: "Your state (what happens when a term ends)", when: (a) => leaving(a) && a.term === true },
    { key: "handover", kind: "text", label: "What you will hand over (e.g. the check book, the insurance file, the mailbox key)", about: "the association's records, accounts or keys the person holds, if said", when: leaving },
    { key: "next", kind: "text", label: "Who could take it over, if you know", about: "the person who could take over, only if they named someone", when: leaving },
    // 家里、身体上的事不必告诉全小区：只有本人要写才写。
    { key: "why", kind: "text", long: true, more: true, label: "A reason, only if you want all owners to read it", about: "the reason the person asked to have in the letter, which all owners read; leave out if they did not ask" },
    ...SIGN,
  ],
  subject: (a) => (leaving(a) ? "I am stepping down from the board" : "I have not agreed to run the association"),
  joint: (a) => (leaving(a) ? [] : boardRoleJointItems()),
  note: (a) => (leaving(a) ? roleNote({ term: a.term === true, state: String(a.state ?? "") }) : null),
  letter: (a) => boardRoleLetter({ term: a.term === true, ...texts(a, "mode", "told", "when", "why", "role", "last", "handover", "next", "hoaName", "name", "home") }),
};
