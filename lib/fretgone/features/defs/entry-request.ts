import { entryRequestLetter } from "@/workers/gmail/entry-request.mjs";
import { checks, SIGN, texts, type FeatureManifest } from "../types";

// 董事会这一侧的进门通知（业主那一侧是 entry-notice）。设计理由和没引法条的原因见 workers/gmail/entry-request.mjs。
export const entryRequest: FeatureManifest = {
  id: "entry-request",
  title: "You are on the board: an owner will not let you in",
  what: "The board or manager needs into a home or needs its key (a leak, pests, a required repair or inspection) and the owner refuses or does not answer: a formal notice with times to choose from, who is coming, and what the board does next.",
  example: "I'm the president of our condo board in Florida. Unit 211 will not answer about a leak that is coming into the unit below, and we have knocked twice. Our bylaws section 9 gives the association access for repairs.",
  pickNote: "Only for a board member or manager who needs access to someone else's home. An owner whose HOA wants to come in is entry-notice.",
  audience: "board",
  card: { group: "board", button: "Send the access notice", text: "An owner will not let you in or hand over a key for a repair? Send a formal notice with times to choose from and what the board does next." },
  steps: [
    { title: "Say why, and give times", text: "The notice states what the work is, who it affects, who is coming and two times to choose from, and asks about pets, health needs and tenants." },
    { title: "Say what happens next", text: "No reply by the date: the board uses its access rights under your documents and state law, which may include asking a court. It cites no statute, so check your documents' access clause." },
    { title: "A real emergency", text: "Tick “doing damage right now” and the letter asks for a reply and access today instead of within a week. Do not wait for it: call the owner. Call emergency services, and follow what your documents allow for emergency entry." },
  ],
  recipient: "The owner's email (send a paper copy too)",
  fields: [
    { key: "home", kind: "text", exact: true, label: "The home (e.g. Unit 211)", about: "the address or unit number of the owner who will not let them in", required: true, ask: "Which home is it?" },
    { key: "reason", kind: "text", long: true, label: "Why you need to get in", about: "what needs doing or checking, short, in the person's words", required: true, ask: "What do you need to get in for?" },
    { key: "affects", kind: "text", label: "Who else it affects (optional)", about: "other homes or common areas affected, only if said" },
    { key: "tried", kind: "text", label: "What you have tried (optional)", about: "earlier notices, calls or visits and their dates, only if said" },
    { key: "rule", kind: "text", label: "Your documents' access clause (e.g. Declaration section 9.2)", about: "the provision of the governing documents about access, only if said or shown in an attached file" },
    { key: "urgent", kind: "check", label: "It is doing damage right now (we need in today)", about: "true only if they say damage is happening now or they need in today, such as water coming through a ceiling" },
    { key: "times", kind: "text", label: "Times you propose (optional)", about: "the visit times the person proposes, only if they gave them" },
    { key: "who", kind: "text", label: "Who is coming (e.g. ABC Plumbing and our manager)", about: "who will enter, only if said" },
    { key: "role", kind: "text", label: "Your role (e.g. President)", about: "the sender's role on the board, if said" },
    ...SIGN.filter((f) => f.key !== "home"),
  ],
  subject: "Notice: the association needs access to your home",
  letter: (a) => entryRequestLetter({ ...texts(a, "home", "reason", "affects", "tried", "rule", "times", "who", "role", "hoaName", "name"), ...checks(a, "urgent") }),
  order: 390,
};
