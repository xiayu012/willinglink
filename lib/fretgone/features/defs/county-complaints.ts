import { countyLetter, countySteps, noticedHomesNote } from "@/workers/gmail/county-complaints.mjs";
import { type Answers, checks, type FeatureManifest, SIGN, texts } from "../types";

// 有人一再向县市投诉他家，协会可能早就没了（2026-12-23，r/HOA x84y4t）。设计理由和没查的法条在 workers/gmail/county-complaints.mjs 开头。
const facts = (a: Answers) => ({ ...texts(a, "office", "about", "since", "often", "latest", "reply", "others", "name", "home"), ...checks(a, "checked", "clean", "exHoa") });
export const countyComplaints: FeatureManifest = {
  id: "county-complaints",
  title: "Someone keeps reporting you to the county or city",
  what: "Complaint after complaint goes to the county, the city or code enforcement about your home, and the notices keep coming though nothing is wrong. One letter asks that office for a written result on every complaint, one visit with you there, and a look at the last result before the next notice goes out. A second letter finds the other homes that get the same notices. If your old HOA was dissolved, it also shows how to check whether its recorded rules ended too.",
  example: "Our HOA was dissolved six years ago. Now a few former members complain to the county about my cars and equipment trailers about once a month, and a dozen other homes get the same notices. The county has never found a violation. How do I make it stop? I'm Ana Ruiz, 18 Linden Way.",
  pickNote: "When the notices come from a government office because people complained to it, with or without an HOA. A notice from the HOA itself: violation-response. The person wants to report someone else: report-hazard or neighbor-rules.",
  audience: "owner",
  card: { group: "money", button: "Ask for a written result", text: "The county keeps sending notices because someone keeps complaining? Ask for a written result on each one, and for the next complaint to be checked against it first." },
  steps: (a) => countySteps(facts(a)),
  recipient: "The code enforcement office's email",
  watch: "remind",
  // 收信的是县市，不是协会：不让程序往信里补一句管协会的法。各地执法条例没有查，信里不引。
  lawSwept: true,
  fields: [
    { key: "office", kind: "text", exact: true, label: "Who sends the notices (e.g. Clark County Code Enforcement)", about: "the government office that sends the notices, if said" },
    { key: "about", kind: "text", label: "What the complaints are about (e.g. the number of cars and trailers)", about: "what the complaints are about, as a noun phrase that fits after 'They are about'" },
    { key: "often", kind: "text", label: "How often the notices come (e.g. about once a month)", about: "how often the notices come, as it fits after 'I get notices' (about once a month), if said" },
    { key: "since", kind: "text", label: "Since when (e.g. March 2026)", about: "when the complaints started, a date or month, if said" },
    { key: "clean", kind: "check", label: "No violation has been found.", about: "true if the person says they are not in violation or the office found none" },
    { key: "checked", kind: "check", label: "An inspector has already been here.", about: "true only if the person says an inspector or officer came and looked" },
    { key: "latest", kind: "text", exact: true, label: "The date on the latest notice", about: "the date on the latest notice, if said" },
    { key: "reply", kind: "text", exact: true, label: "The date it asks you to answer or fix something by, if any", about: "the deadline on the latest notice, if said" },
    { key: "others", kind: "text", long: true, label: "Addresses of other homes that agreed to be named (add them after they say yes)", about: "addresses of other homes only if the person says those owners agreed to be named" },
    { key: "exHoa", kind: "check", label: "We used to have an HOA, and it was dissolved.", about: "true if the person says the association was dissolved or no longer exists" },
    ...SIGN.filter((f) => f.key !== "hoaName"),
  ],
  subject: "Complaints about my property: request for a written result on each one",
  covers: () => [/\b(?:code|ordinance|section|rule)\b/i, /\b(?:inspect\w*|visit)\b/i, /\b(?:closed?|open|result|finding)\b/i, /\bassociation|HOA\b/i],
  second: (a) => ({ title: "To the other homes that get these notices", recipient: "The other owners' emails", subject: "Do you keep getting notices of complaints too?", body: noticedHomesNote(facts(a)), watch: false }),
  letter: (a) => countyLetter(facts(a)),
};
