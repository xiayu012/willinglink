import { CONTRACTOR_SITUATIONS, CONTRACTOR_SUBJECTS, contractorLetter } from "@/workers/gmail/contractor-letter.mjs";
import { choicesOf, lists, SIGN, type FeatureManifest } from "../types";

// 没有后台流程：业主从自己的邮箱发给承包商（对方看到的是一位真实的业主），所以不带我们的抄送和追踪编号。
// 2026-12-24：信本身照旧；业主寄出后自己告诉我们一声（只发给我们的另一封信），14 天后给业主第二封。
export const contractor: FeatureManifest = {
  id: "contractor",
  title: "Stop a contractor bothering you",
  what: "Crew starting at 6 a.m., working on your lot, or blocking your driveway? Email them and copy the association. Not for damage a contractor caused to your property: use a free letter for that.",
  example: "Starting Monday, March 9, a roofing crew from Ridgeline Exteriors has been arriving at 6 a.m. and parking across my driveway at 214 Cedar Hollow Lane in Mobile, Alabama. Their trucks blocked me in twice this week, and I have a 7 a.m. shift at the hospital. I'd like them to start after 8 a.m. and keep the driveway clear. My name is Denise Harmon, 214 Cedar Hollow Lane, Cedar Hollow Homeowners Association.",
  audience: "owner",
  order: 140,
  card: { group: "repairs", button: "Email the contractor", text: "Crew starting at 6 a.m., working on your lot, or blocking your driveway? The contractor can fix it fastest. Email them yourself and copy your board for the record." },
  steps: [
    { title: "Email the crew", text: "Their email is usually on the truck or the work notice." },
    { title: "Copy your board", text: "Add the manager or the board, so it's on record if it happens again." },
  ],
  recipient: "Contractor email, then the manager or board (copy)",
  fields: [
    { key: "situations", kind: "choices", label: "What is happening? Tick all that apply", about: "every one that applies: noise if the work starts too early or runs too late; lot if they work on the person's own lot without notice; access if they block the driveway, parking or mailbox", options: choicesOf(CONTRACTOR_SITUATIONS), required: true, ask: "Is the crew working too early or late, working on your lot, or blocking your way in?" },
    { key: "what", kind: "text", long: true, label: "What happened, with dates (e.g. Your crew has started at 6 a.m. since March 9 and blocked my driveway twice)", about: "what the crew did, with dates, in one or two full sentences addressed to the crew (Your trucks blocked my driveway on March 9)" },
    { key: "hours", kind: "text", label: "Working hours you ask for (e.g. 8 a.m. to 5 p.m.)", about: "only the working hours the person asks the crew to keep (8 a.m. to 5 p.m., or after 8 a.m.); not their own work schedule", when: (a) => Array.isArray(a.situations) && a.situations.includes("noise") },
    ...SIGN,
    { key: "phone", kind: "text", exact: true, label: "Your phone", about: "the person's own phone number, only if they typed it" },
  ],
  subject: (a) => (Array.isArray(a.situations) && a.situations.length === 1 && (CONTRACTOR_SUBJECTS as Record<string, string>)[a.situations[0]]) || "Your work near my home",
  watch: "remind",
  letter: (a) => contractorLetter({ ...a, situations: lists(a, "situations").situations }),
};
