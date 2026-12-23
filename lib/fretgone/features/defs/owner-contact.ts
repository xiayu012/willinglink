import { CONTACT_DAYS, doorPage, dutyLine, ownerContactLetter } from "@/workers/gmail/owner-contact.mjs";
import { STATE } from "../common";
import { type Answers, checks, SIGN, texts, type FeatureManifest } from "../types";

// 董事会这一侧：出事时找得到每一户（2026-12-23，r/HOA 16j433y，得州两百多户公寓）。
// 他问的是怎么改章程。网站只写了一封给董事会自己的提案，业主和租客谁都没收到，今年冬天水管照样会爆。
// 先收齐每一户的联系人和空房安排，再谈改章程：表决也要靠这份名单把选票送到外地房东手里。
// 步骤最后一步接现成的“Ask every owner what they prefer”，先问大家支持哪几项，再请律师写。
const facts = (a: Answers) => ({ ...texts(a, "why", "replyTo", "emergency", "state", "hoaName", "name", "role"), ...checks(a, "freeze", "insurance", "vehicles", "condo") });

export const ownerContact: FeatureManifest = {
  id: "owner-contact",
  title: "You are on the board: reach every home in an emergency",
  what: "Landlords who never update their phone number, tenants nobody can reach, an empty home without heat. One letter asks every owner who lives in the home, who has a key and who watches it when it is empty, with a date. A second page goes on every door for the people inside, tenants included, with what to do before a freeze.",
  example: "I'm on the board of Elm Court, a 210-unit condo in Texas with many landlords. In the last freeze pipes burst and residents had no water for days, and we could not reach half of the owners or their tenants. We want everyone's contact information and a plan for empty units before the next freeze. I'm Ana Reyes, president.",
  pickNote: "For a director or manager who cannot reach owners or tenants, has empty or unheated units, or wants to be ready before a freeze or storm. Also the first step when a board wants to amend old documents because landlords, contacts or frozen pipes are the problem: the letter works now, the amendment takes a vote. A leak happening right now: emergency. A letter to one new owner: board-welcome-letter.",
  audience: "board",
  lawSwept: true,
  card: { group: "board", button: "Reach every home", text: "A pipe bursts and nobody answers? Ask every owner who lives there, who has a key and who watches the home when it is empty. A second page goes on every door, for tenants too." },
  steps: [
    { title: "Send the letter to every owner", text: `Email it, and mail it to owners without an email. They get ${CONTACT_DAYS} days. No vote is needed to ask.` },
    { title: "Put the page on every door", text: "Do not count on a landlord to pass it on. The page tells whoever lives there what to do and how to give you a number." },
    { title: "Work the list of silent homes", text: "Mark each home as it answers. Split the rest among the directors and call or knock. For an owner you cannot find, the county's property tax record usually shows a mailing address." },
    { title: "Try it once", text: "Send one short test message to the whole list and see who does not get it. Agree now on who can shut off the water to each building." },
    { title: "Then take the lasting changes to the owners", text: "Your documents say what the board can set by rule and what owners must vote on. First use Ask every owner what they prefer, one line for each change, so that an unpopular one does not sink the others. Have a lawyer in your state write the final text. Put a change to all owners writes the letters and the ballot for every home on this list." },
  ],
  recipient: "Every owner's email",
  fields: [
    { key: "why", kind: "text", long: true, label: "What happened that you want to avoid (e.g. In the last freeze, pipes burst and residents had no water for days)", about: "one or two full sentences on what went wrong before because homes could not be reached or were not looked after; name no owner or unit" },
    { key: "freeze", kind: "check", label: "Freezing weather is one of the worries.", about: "true if freezing weather, burst pipes or homes without heat are part of the problem" },
    { key: "vehicles", kind: "check", label: "Also ask for vehicles and plates.", about: "true if parking is part of the problem" },
    { key: "insurance", kind: "check", label: "Also ask who insures the home.", about: "true if owners without enough insurance are part of the problem" },
    { key: "replyTo", kind: "text", exact: true, label: "Where owners send their answers (an email or form)", about: "the email address or form where owners should reply, if said" },
    { key: "emergency", kind: "text", exact: true, label: "Whom residents call in an emergency (name and phone)", about: "whom residents call in an emergency, with the phone number, if said" },
    { ...STATE, required: false, ask: undefined },
    { key: "condo", kind: "check", label: "Our community is a condominium.", about: "true if the community is a condominium" },
    ...SIGN.filter((f) => f.key !== "home"),
    { key: "role", kind: "text", label: "Your role (e.g. President or Community Manager)", about: "the sender's role, if said" },
  ],
  subject: "Please reply: how we reach you and the people in your home",
  watch: false,
  noAsks: true,
  note: (a) => { return dutyLine(texts(a, "state").state, a.condo === true) ? "Your state's law says owners give the association this kind of information, or lets you ask for it, and the letter says so." : null; },
  second: (a) => doorPage(facts(a)),
  letter: (a) => ownerContactLetter(facts(a)),
};
