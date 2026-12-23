import { boardDuesNoticeLetter, collectorMotion, collectorQuestions, lenderNotice, paymentAgreement, secondDuesNotice } from "@/workers/gmail/board-dues-notice.mjs";
import { costNote } from "@/workers/gmail/collection-costs.mjs";
import { duesNotes, duesRule } from "@/workers/gmail/dues-notice-rules.mjs";
import { smallClaimsText } from "@/workers/gmail/violation-rules.mjs";
import { STATE } from "../common";
import { type Answers, SIGN, type FeatureManifest, texts } from "../types";

/* 2026-12-23（读帖 14shrmz）：提醒没人理之后的第二封，正式通知。各州规定的寄法、天数、固定用语在 dues-notice-rules.mjs。 */
const second = (a: Answers) => a.stage === "second";
const plan = (a: Answers) => a.stage === "plan";
/* 2026-12-23（读帖 12hsqcd）：第二封也过了日子，交给催收公司或律师：一份动议，一封给每家的同样问题。 */
const hand = (a: Answers) => a.stage === "hand";
const kindOf = (a: Answers) => (a.condo === true || a.homeKind === "condo" ? "condo" : "hoa");
const facts = (a: Answers) => ({ ...texts(a, "owner", "unit", "amount", "period", "made", "approved", "plan", "howToPay", "payments", "firstDay", "sent", "agency", "homes", "contact", "hoaName", "name", "role", "state"), kind: kindOf(a), late60: a.late60 === true });

// 董事会这一侧：给逾期业主的礼貌提醒（2026-12-17，抽检发现的缺口）。没有后台流程、不引法条：只要求开发商书面说明移交的安排，并索要业主有权看的基本文件；业主从自己的邮箱发。
export const boardDuesNotice: FeatureManifest = {
  id: "board-dues-notice",
  title: "You are on the board: remind an owner about unpaid dues",
  what: "For a board member or manager with an owner behind on dues or a special assessment. First a courteous reminder. If the owner does not answer, a second, formal notice: what the amount is made of, a date, three ways to settle it (pay, a payment plan, say what is wrong), what the board may do next, and the wording and mailing the state requires before a lawyer or collector. When they agree on installments, a payment agreement with every date and amount for both to sign. When the last date has passed, a motion the board can vote on to hand the account to a collection agency or lawyer, whether the cost can be charged to the owner in that state, and the same questions to send to each agency you are comparing.",
  example: "Hi Carol, our records show $230 unpaid for July 1 through September 30 on your unit at 14 Maple Crossing. You can pay by check to the address on your statement or through the owner portal, and if these records are wrong, send me your proof of payment and we will correct them. We can also set up a payment plan if that helps, and you can reach me at treasurer@cedarpointehoa.org or 503-555-0142. Robert Kim, Treasurer, 90 Cedar Pointe Way, Cedar Pointe HOA.",
  audience: "board",
  card: { group: "money", button: "Write to an owner who is behind", text: "A courteous first reminder, or a formal second notice when nobody answers: the amount, a payment plan, a last date, and what your state requires before a lawyer or collector." },
  steps: (a) => hand(a) ? [
    { title: "Who pays the agency", text: costNote(typeof a.state === "string" ? a.state : "", kindOf(a)) },
    { title: "Finish the notices first", text: `${typeof a.state === "string" && duesNotes(a.state, kindOf(a)).length ? duesNotes(a.state, kindOf(a)).join(" ") : "The owner should have had the reminder and the formal second notice, with the last date in it."} If the second notice has not gone out, choose it above.` },
    { title: "Ask at least three firms the same questions", text: "Send the second letter to each. Ask other associations nearby, or the state chapter of a community association group, for names. Look each one up in your state’s license list and complaint records." },
    { title: "Vote, then sign", text: "The board votes on the motion at a meeting, in the closed part if your state and documents allow that for one owner’s account, and records the vote. Sign no contract that lets the agency sue without the board." },
    { title: "Stay the one who can settle", text: "If the owner calls you and agrees to pay, come back here and choose the payment plan. Tell the agency the same day." },
  ] : plan(a) ? [
    { title: "Vote on it, then both sign", text: "The board approves the agreement and records it in the minutes. The owner and an officer sign, and each keeps a copy." },
    { title: "Follow the dates", text: "Mark each payment in the ledger. If one is late, write first and give 10 days before anything else." },
    { title: "Close it in writing", text: "After the last payment, send a short note that the balance is paid in full. If a lien was filed or the lender was told, tell them as well." },
  ] : second(a) ? [
    { title: "Send it so you can prove it", text: `${typeof a.state === "string" && duesNotes(a.state, kindOf(a)).length ? duesNotes(a.state, kindOf(a)).join(" ") : "Use certified mail and regular mail, and keep the receipt. Check what your own documents say about notices and collection."} Attach the ledger.` },
    { title: "Keep the plan open", text: "When you agree on monthly payments, come back here and choose the payment plan above: it writes the agreement with each date and amount for both of you to sign. If a relative or helper contacts you, get the owner's written permission before you discuss the account." },
    { title: "If the date passes", text: `Come back here and choose “The last date passed” above: it writes the motion for the board and the questions for a collection agency or lawyer. ${typeof a.state === "string" && a.state ? smallClaimsText(a.state) : "Small claims court is often the cheapest step; choose the state above to see who may appear for the association."}${a.state === "Massachusetts" ? " Small claims there cover up to $7,000." : ""} A lien or foreclosure needs a lawyer.` },
    { title: "Treat every owner the same", text: "Use the same dates and the same letters for anyone who is late, directors included." },
  ] : [
    { title: "A courteous reminder first", text: "The letter states the amount and period, how to pay, offers a payment plan and asks for proof of payment if the owner thinks the records are wrong, with 14 days to answer." },
    { title: "No threats, no law", text: "It does not mention liens or lawyers and cites no law: it only says the board would rather settle this together before any further step under the governing documents. Check your documents and state rules before taking that further step." },
    { title: "Keep a record", text: "Send it from your own email, which keeps a dated record of the notice." },
    { title: "No answer after 14 days", text: "Come back here and choose the second, formal notice above. It offers a payment plan, sets a last date and adds what your state requires before a lawyer or collector." },
  ],
  recipient: "Owner email (for the vote: every director)",
  fields: [
    { key: "stage", kind: "choice", label: "Which notice is this?", about: "Which notice is this?", options: [{ id: "first", label: "The first reminder" }, { id: "second", label: "They did not answer: a second, formal notice" }, { id: "hand", label: "The last date passed: use a collection agency or a lawyer" }, { id: "plan", label: "We agreed on a payment plan: write it down" }] },
    { ...STATE, required: false, ask: undefined, when: (a) => second(a) || hand(a) },
    { key: "condo", kind: "check", when: (a) => second(a) || hand(a), label: "The community is a condominium.", about: "The community is a condominium." },
    { key: "late60", kind: "check", when: (a) => second(a) && a.condo === true && (a.state === "Massachusetts" || a.state === "Rhode Island"), label: "Part of the amount is at least 60 days late.", about: "Part of the amount is at least 60 days late." },
    { key: "owner", kind: "text", exact: true, label: "The owner's name, if you want it on the letter", about: "the owner's name, if said" },
    { key: "unit", kind: "text", exact: true, label: "The owner's unit or address", about: "the owner's unit or address, if said" },
    { key: "amount", kind: "text", exact: true, label: "Amount unpaid (e.g. 1800)", about: "the amount unpaid as they said it: a plain number for one total, or with its words if it is per month (180 each). Copy it, do not add it up" },
    { key: "period", kind: "text", label: "For what period (e.g. the last twelve months)", about: "for what period, if said" },
    { key: "made", kind: "text", long: true, when: (a) => second(a) || plan(a) || hand(a), label: "What the amount is made of (one per line)", about: "What the amount is made of (one per line)" },
    { key: "approved", kind: "text", when: second, label: "How a special assessment in it was approved, and when", about: "How a special assessment in it was approved, and when" },
    { key: "plan", kind: "text", when: second, label: "The payment plan you offer (e.g. six monthly payments)", about: "The payment plan you offer" },
    { key: "payments", kind: "text", when: plan, label: "How many monthly payments (e.g. 12)", about: "How many monthly payments (e.g. 12)" },
    { key: "firstDay", kind: "text", when: plan, label: "First payment date (e.g. February 1, 2027)", about: "First payment date (e.g. February 1, 2027)" },
    { key: "sent", kind: "text", long: true, when: hand, label: "What you already sent, and when (e.g. a reminder on September 3, a second notice on October 1)", about: "the notices the board already sent this owner, with dates, if said" },
    { key: "agency", kind: "text", exact: true, when: hand, label: "The agency or lawyer, if you have chosen one", about: "the name of the collection agency or lawyer, only if the board has already chosen one" },
    { key: "homes", kind: "text", exact: true, when: hand, label: "Number of homes (e.g. 12)", about: "how many homes are in the association, a plain number" },
    { key: "howToPay", kind: "text", when: (a) => !hand(a), label: "How to pay (e.g. by check to the HOA office or through the portal)", about: "how the owner can pay, if said" },
    { key: "contact", kind: "text", exact: true, label: "How the owner can reach you (an email or phone)", about: "how the owner can reach the board, if said" },
    ...SIGN.filter((f) => f.key !== "home"),
    { key: "role", kind: "text", label: "Your role (e.g. Treasurer)", about: "the sender's role such as Treasurer, if said" },
  ],
  defaults: { stage: "first" },
  /* 通用的催促信是业主催董事会用的（“我会要求列入下次会议、抄送每位董事”），由董事会寄给欠费的业主就说反了，还会把欠费摊开。没人理时由这里的第二封接上。第二封里的编号是三条出路，不接别的追问。 */
  watch: false,
  noAsks: true,
  subject: (a) => (hand(a) ? "For our vote: an unpaid account" : plan(a) ? "Payment agreement for your signature" : second(a) ? "Second notice: unpaid assessments" : "Reminder: unpaid assessments"),
  note: (a) => (second(a) && typeof a.state === "string" && duesRule(a.state, kindOf(a))?.mail ? `Email is not enough here: print it and send it by ${duesRule(a.state, kindOf(a))?.mail}.` : null),
  second: (a) => {
    if (hand(a)) return { title: "To each collection agency or lawyer", recipient: "One email to each firm you are comparing", subject: "Questions before we choose a collection firm", body: collectorQuestions(facts(a)), watch: false };
    if (!second(a)) return null;
    const body = lenderNotice(facts(a));
    return body ? { title: a.state === "Massachusetts" ? "To the first mortgage lender, if it gave you its name and address" : "To the first mortgage lender in the land records", recipient: "The first mortgage lender", subject: "Notice of unpaid common expenses", body, watch: false } : null;
  },
  letter: (a) => (hand(a) ? collectorMotion(facts(a)) : plan(a) ? paymentAgreement(facts(a)) : second(a) ? secondDuesNotice(facts(a)) : boardDuesNoticeLetter({ ...a })),
};
