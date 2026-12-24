import { REFUND_WHY, vendorLicenseInquiry, vendorRefundLetter } from "@/workers/gmail/vendor-refund.mjs";
import { smallClaimsText } from "@/workers/gmail/violation-rules.mjs";
import { STATE } from "../common";
import { type Answers, choicesOf, SIGN, type FeatureManifest, texts } from "../types";

// 供应商欠协会退款、不回信（2026-12-23，r/HOA 12hsqcd）。设计理由在 vendor-refund.mjs。
const facts = (a: Answers) => texts(a, "vendor", "amount", "why", "story", "papers", "tries", "payTo", "license", "hoaName", "name", "role");

export const vendorRefund: FeatureManifest = {
  id: "vendor-refund",
  title: "You are on the board: get money back from a vendor",
  what: "An elevator, landscaping, roofing or management company owes the association a refund or was paid for work it did not do, and does not answer. A final request gives the amount, the records and a last date, and says what the board does next: small claims court, a lawyer or collector. A second letter asks the office that licenses the trade about a complaint and a bond.",
  example: "We are a 12-unit self-managed condo in Seattle. Cascade Elevator owes us a $1,840 refund on the service contract we cancelled in May and doesn't answer our letters and calls. I'm Ann Lee, the president of Fir Court.",
  pickNote: "For a director or manager when a contractor or vendor owes the association money. An owner behind on dues: board-dues-notice. An owner who was billed by a contractor: contractor-bill. A service that owners see is skipped: paid-service. Getting money and papers back from a management company that was let go: board-manager comes first.",
  audience: "board",
  card: { group: "money", button: "Ask for the refund", text: "A vendor owes your association money and does not answer? Send a final request with the amount, the records and a last date, and ask its licensing office about a complaint and a bond." },
  steps: (a) => [
    { title: "Check the contract first", text: "Look for the refund, cancellation and notice clauses, and use the address the contract gives for notices. Attach the contract, the invoice and proof of payment." },
    { title: "Send it so you can prove it", text: "Email it, and mail a copy by certified mail to the contract address and to the company’s registered agent. Your secretary of state’s business page shows the agent." },
    { title: "Ask the licensing office", text: "Many trades, elevator work among them in many places, need a license, and some licenses need a bond. The second letter asks whether that helps here. Search the company’s name in your state’s license list first." },
    { title: "If the date passes", text: `The board votes on the next step. ${typeof a.state === "string" && a.state ? smallClaimsText(a.state) : "Small claims court is often the cheapest one. Choose the state above to see who may appear for the association."} Check that the amount is under the court’s limit.` },
    { title: "A collection agency comes last", text: "It usually keeps a share of what it recovers, and it has no more power than you have before a judgment. If you want one, “Remind an owner about unpaid dues” has the questions to ask each agency; most of them fit here too.", href: "/#board-dues-notice-preview" },
  ],
  recipient: "The vendor’s owner or accounts email",
  fields: [
    { key: "vendor", kind: "text", exact: true, required: true, ask: "Which company owes the money?", label: "The company", about: "the name of the vendor that owes the money, or its trade if no name was given" },
    { key: "amount", kind: "text", exact: true, label: "Amount owed to the association (e.g. 1840)", about: "the amount of the refund as a plain number, if said" },
    { key: "why", kind: "choice", label: "Why is it owed?", options: choicesOf(REFUND_WHY as Record<string, string>), about: "why the money is owed; leave out when they did not say" },
    { key: "story", kind: "text", long: true, label: "What happened, with dates (e.g. we cancelled on May 2 and the contract was paid through December)", about: "what happened, one or two plain sentences with the dates they gave; no accusations" },
    { key: "papers", kind: "text", long: true, label: "Your records (e.g. the service contract, invoice 2207, the canceled check)", about: "the papers they say they have" },
    { key: "tries", kind: "text", label: "How you already asked (e.g. two letters since June and several calls)", about: "how the board already asked, with dates if said, as a noun phrase" },
    { key: "payTo", kind: "text", exact: true, label: "How they should pay (e.g. by check to 400 Fir Street, Seattle)", about: "how the refund should be paid, if said" },
    { key: "license", kind: "text", exact: true, label: "Their license number, if you have it", about: "the vendor's license number, if said" },
    { ...STATE, required: false, ask: undefined },
    ...SIGN.filter((f) => f.key !== "home"),
    { key: "role", kind: "text", label: "Your role (e.g. President)", about: "the sender's role, if said" },
  ],
  // 收信的是供应商和政府部门，不是协会：信里的编号是三条出路，不接别的追问，也不出写给协会的跟进信。
  watch: "remind",
  noAsks: true,
  subject: "Final request: refund owed to our association",
  second: (a) => ({ title: "To the office that licenses the trade", recipient: "Your state’s licensing office for this trade", subject: "Question about a licensed company: complaint and bond", body: vendorLicenseInquiry(facts(a)), watch: false }),
  letter: (a) => vendorRefundLetter(facts(a)),
};
