import { EXCEPTION_KINDS, exceptionAboutMoney, exceptionJointItems, exceptionRequestLetter } from "@/workers/gmail/exception-request.mjs";
import { STATE } from "../common";
import { checks, choicesOf, SIGN, texts, type FeatureManifest } from "../types";

// 请董事会给一个例外（2026-12-18，车轮找到的缺口）：豁免、宽限、分期、认回以前的同意。没有后台流程；只有德州的分期付款请求引 §209.0062；业主从自己的邮箱发出。
export const exceptionRequest: FeatureManifest = {
  id: "exception-request",
  title: "Ask the board for an exception",
  what: "The rule is clear but your situation is different, or you cannot pay an assessment or dues right now: ask the board in writing for an exception (a variance), more time, a payment plan with the late fee waived once, or to confirm an approval you were given earlier, with what you offer in return, and to hold fines while it decides.",
  example: "Our HOA bans vehicles over 20 feet overnight, but I drive a 22 foot work truck for my job and have nowhere else to park it. I'd like an exception to park it in my own driveway until June 2027, and I will keep it clean and off the street. I'm Marcus Hill, 48 Cedar Court, Cedar Ridge HOA.",
  pickNote: "Never when they already hold an approval and the board now disputes or has no record of it (use change-request). Anything needed because of a disability (even a bin or a parking space), or a demand for medical records about it: use change-request with disability ticked, which carries the fair housing law. When the person accepts that the rule or the amount exists and wants the board to make an exception, give more time, allow payments over time, or honor an earlier informal approval; also when their documents contain a hardship or variance clause, even if they already applied and got no decision. Also when they cannot pay a special assessment or dues right now and need more time, payments over time or a late fee waived, even if they also have questions about the amount. Otherwise not when they say the rule or charge is wrong, and not for a change to the home that needs approval (use the approval tool).",
  audience: "owner",
  card: { group: "approvals", button: "Ask for an exception", text: "The rule is clear, but your situation is different? Ask the board for an exception, more time, or a payment plan, in writing, and for its decision by a date." },
  steps: [
    { title: "Say what you ask for and why", text: "One request, the reason, and how long you need it. Boards say yes more easily to a request with an end date." },
    { title: "Offer something in return", text: "Say what you will do so that the exception bothers nobody. The letter asks the board to decide and to answer in writing. If your documents have a hardship or variance clause with a time limit, the letter quotes it and holds the board to its own time. Attach what proves your reason, such as a transfer letter from work." },
    { title: "If the board says no", text: "The letter asks for the reason and whether a different arrangement would work. It does not dispute the rule. If it is money you cannot pay yet, the letter also asks for the late fee to be waived once, asks what happens if you pay late, and asks for the written payment and late fee policy. A Texas payment plan request cites the Texas payment plan law." },
  ],
  recipient: "Board email",
  fields: [
    { key: "kind", kind: "choice", label: "What are you asking for?", about: "variance if an exception to a rule; time if more time to fix or comply; plan if paying an amount over time; earlier if the board or manager approved it before, informally or verbally", options: choicesOf(EXCEPTION_KINDS as Record<string, string>), required: true, ask: "What are you asking the board for: an exception to a rule, more time, a payment plan, or to honor an earlier approval?" },
    { key: "what", kind: "text", long: true, label: "What exactly you ask for", about: "exactly what the person wants the board to allow, in their own words", required: true, ask: "What exactly do you want the board to allow?" },
    { key: "why", kind: "text", long: true, label: "Why your situation is different", about: "why the person's situation is different or why they need this, if said" },
    { key: "offer", kind: "text", label: "What you will do in return (optional)", about: "what the person offers to do in return or to reduce the impact, if said" },
    { key: "until", kind: "text", label: "Until when (optional, e.g. June 2027)", about: "until when the person needs the exception, if said" },
    { key: "clause", kind: "text", long: true, exact: true, label: "The words in your documents that allow an exception, if there are any", about: "the sentence of the association's documents that allows an exception (hardship, variance), copied word for word from what the person quoted; leave out if they did not quote it" },
    { key: "decideIn", kind: "text", exact: true, label: "How long the documents give the board to decide (e.g. thirty days)", about: "the time the documents give the board to answer an application, only the length as the person quoted it, such as thirty (30) days" },
    { key: "applied", kind: "text", label: "If you already applied, when (e.g. June 3)", about: "when the person already sent the board this request, only the date or time words; leave out if they gave none" },
    { key: "denied", kind: "check", label: "The board already said no to this request.", about: "true if the board already refused this same request" },
    { key: "managerSaid", kind: "check", label: "The manager told me the answer will probably be no, but the board has not decided.", about: "true if a manager or one director said the answer will likely be no and the board itself has not decided" },
    { key: "hold", kind: "check", label: "Ask them to hold fines and late fees while the board decides.", about: "true if the person faces a fine, late fee or deadline on this matter" },
    { ...STATE, required: false, ask: undefined, label: "Your state (optional; Texas owners asking for a payment plan get the Texas payment plan law)" },
    ...SIGN,
  ],
  subject: (a) => exceptionAboutMoney(texts(a, "kind", "what")) ? "Request to the board: time to pay" : "Request to the board: an exception for my situation",
  letter: (a) => exceptionRequestLetter({ ...a, kind: typeof a.kind === "string" ? a.kind : "", ...checks(a, "denied", "managerSaid", "hold") }),
  joint: (a) => exceptionJointItems(texts(a, "kind", "what")),
  // 问的是他自己家客人的打算（“朋友哪天到”），董事会答不了，不进信（2026-12-23，fjsgzi 线上实测）。
  covers: () => [/^(what|when|how long|does|will|is|are)\b.*\b(friend|guest|visitor|relative|son|daughter|parents?|tenant)(s|'s|’s)?\b.*\b(arriv\w*|depart\w*|need|stay|plan)\b/i],
};
