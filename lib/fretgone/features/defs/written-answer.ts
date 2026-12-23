import { ANSWER_KINDS, writtenAnswerLetter } from "@/workers/gmail/written-answer.mjs";
import { INQUIRY_STATES, inquiryRule, mustCertify } from "@/workers/gmail/owner-inquiry.mjs";
import { ROAD_STEPS, roadContractorNote, roadJob } from "@/workers/gmail/road-care.mjs";
import { checks, choicesOf, SIGN, texts, type Answers, type FeatureManifest } from "../types";

// 请董事会把答复写下来（2026-12-18，车轮找到的最大一类缺口）：规则什么意思、适不适用于我、归谁管、做之前能不能做。
// 2026-12-23（1q6wn3x）：董事会从来不回信的，按州引“必须书面答复”的法条（全美查过，见 owner-inquiry.mjs）；佛州公寓和华盛顿要寄挂号信才开始计时。
const where = (a: Answers) => ({ state: typeof a.state === "string" ? a.state : "", notCondo: a.notCondo === true || a.homeKind === "hoa" });

// 问的是施工大车压坏路谁赔（road-care.mjs，2026-12-23 读帖 1xujhw9）：多一张给自己承包商的条子。
const road = (a: Answers) => roadJob(`${a.question ?? ""} ${a.told ?? ""}`);

export const writtenAnswer: FeatureManifest = {
  id: "written-answer",
  title: "Get the HOA's answer in writing",
  what: "Not sure what a rule means, whether it applies to you, who is responsible, or whether something is allowed before you do it, and you only get verbal or conflicting answers: ask the board and manager to answer in writing, point to the exact provision, and hold any fine until they do. Also when the board never answers emails or letters: in a Florida condominium or a Washington association, the letter goes by certified mail and the law gives the board 30 days to answer.",
  example: "The manager told me by phone that the cleanliness rule covers spider webs on my porch, but a board member said it does not, and I cannot find it in the rules. I want the board's answer in writing and no fine until they answer. I'm Ana Reyes, 12 Elm Street, Oak Hollow HOA.",
  pickNote: "First choice when the board itself never answers what the person writes, above all in a Florida condominium or in Washington. Otherwise a last choice: pick it only when no other tool in this list covers the subject: street parking, towing, rentals, fines and warnings, uneven enforcement, records, repairs, approvals, bills and neighbors each have their own tool, and that tool comes first and alone. Unless the board never answers, do not add this one next to another tool. Use it when the person simply needs the association's own reading of a rule, or who is responsible, and nothing more specific fits.",
  audience: "owner",
  card: { group: "approvals", button: "Ask for a written answer", text: "Verbal answers, or two people telling you two different things? Ask the board to answer in writing and point to the exact rule, so you can rely on it." },
  steps: (a) => {
    const rule = inquiryRule(where(a));
    if (rule) return [
      { title: "Put every question in one letter", text: "Short questions about how the association is run: who approved a payment, what a rule means, why it is enforced for some homes." },
      { title: mustCertify(where(a)) ? "Mail it certified, return receipt" : "Send it and keep a copy", text: rule.step },
      { title: "If the time passes", text: "Show the letter and the proof of delivery to the other owners and ask for it at the next board meeting. Do not write a second letter about the same questions." },
    ];
    return [
    { title: "Ask one clear question", text: "Say what you need to know: what the rule means, whether it applies to you, who is responsible, or whether you may do something." },
    { title: "Ask for the provision", text: "The letter asks for the answer, the exact document and section it relies on, and whether the board or the manager is answering." },
    ...(road(a) ? ROAD_STEPS : []),
    { title: "Keep the reply", text: "A written answer is something you can rely on later. The letter accuses no one." },
    ];
  },
  paper: (a) => mustCertify(where(a)),
  recipient: "Board and manager emails",
  fields: [
    { key: "kind", kind: "choice", label: "What do you need to know?", about: "meaning if the person asks what a rule means; applies if whether a rule applies to their situation; responsible if who must do or pay for something; allowed if whether they may do something they have not done yet", options: choicesOf(ANSWER_KINDS as Record<string, string>) },
    { key: "question", kind: "text", long: true, label: "Your question, in one or two sentences", about: "the person's question to the association, in their own words", required: true, ask: "What exactly do you want the board to answer?" },
    { key: "told", kind: "text", label: "What you have been told so far, and by whom (optional)", about: "what the person was already told about this and by whom, if said" },
    { key: "hold", kind: "check", label: "Ask them not to fine me until they answer.", about: "true if the person fears a fine or wants no action until the association answers" },
    { key: "silent", kind: "check", label: "I have written to them before and got no answer.", about: "I have written to them before and got no answer." },
    { key: "notCondo", kind: "check", label: "My home is not a condominium (townhouse, single-family or other HOA).", about: "true only if the person said their home is a townhouse, single-family home or another non-condominium community; leave out when unknown or a condominium" },
    { key: "state", kind: "state", label: "State (optional)", about: "US state of the home, full name", states: INQUIRY_STATES },
    ...SIGN,
  ],
  subject: "Request: a written answer from the association",
  second: (a) => (road(a) ? { title: "To your own roofer or mover, before the delivery date is set", recipient: "Your contractor", subject: "Before we schedule the delivery", body: roadContractorNote(texts(a, "name", "home")), watch: false } : null),
  letter: (a) => writtenAnswerLetter({ ...a, kind: typeof a.kind === "string" ? a.kind : "", ...checks(a, "hold", "silent"), ...where(a) }),
};
