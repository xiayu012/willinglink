import { rentalRequestLetter } from "@/workers/gmail/rental-request.mjs";
import { rentalChargeJointItems, rentalChargeLetter, rentalChargeNeighbors } from "@/workers/gmail/rental-deposit.mjs";
import { STATE } from "../common";
import { checks, SIGN, texts, type Answers, type FeatureManifest } from "../types";

// 想出租房子，HOA 有租赁上限或不让租（2026-12-16，覆盖地图缺口五）。没有后台流程：业主从自己的邮箱发给董事会和物业。加州多一段读过原文的 §4740、§4741；其他州只要书面规则、目前租赁数、候补名单、困难例外。
// 2026-12-23（读帖 jvkswg）：协会要出租的业主押一笔钱。填了 charge 就换成问授权、专户、退款的信，不知道州也写得出；再给其他业主一封。
const charged = (a: Answers) => typeof a.charge === "string" && a.charge !== "" && a.rejected !== true;
const money = (a: Answers) => texts(a, "charge", "adopted", "state", "hoaName", "name", "home");

export const rentalRequest: FeatureManifest = {
  id: "rental-request",
  title: "Rent out your home despite a limit",
  what: "The HOA caps rentals or will not let you rent, or rejected the tenant you chose: ask for the rule, the count and your place on the list in writing, or for the list itself when it is not being followed; California owners get the statute that protects them. Also when the association wants owners who rent to pay it a deposit or a fee: ask which recorded section allows it, where the money is held and when it comes back, with a second letter to the other owners.",
  example: "The Saguaro Ridge HOA in Arizona has capped rentals at 5 homes, and on May 9, 2025 the board told me I cannot lease my house. I bought the home on August 14, 2019, and I need to rent it because my job is moving me to another city; my prospective tenant is Ana Ruiz, 480-555-0142. My name is Gregory Holt, 3307 Saguaro Ridge Parkway, Saguaro Ridge HOA.",
  pickNote: "Use this, with charge filled, when a board makes owners who lease pay the association a deposit or fee, even by a new rule or motion; not rules-vote, and never put it in place, which is only for a waiting list.",
  audience: "owner",
  card: { group: "approvals", button: "Rent out your home", text: "The HOA caps rentals or says no? Ask for the rule, the count and your place on the list, in writing. In California, a rule that came after you bought cannot stop you, and we cite it." },
  steps: (a) => {
    const state = a.state;
    const ca = state === "California";
    if (charged(a)) return [
      { title: "Ask what allows it", text: "The letter asks for the recorded section, the motion and the vote, where the money is held, what it may be used for and when it comes back. It asks the association not to collect it until then." },
      { title: "Ask the other owners", text: "Send them the second letter. It reaches anyone who may need to rent one day, and leaves room for owners who like the idea. Others can sign the same request with the button under the letter." },
      { title: "Let all owners decide", text: "If the declaration does not provide for it, it belongs in front of every owner. Ask every owner what they prefer counts the answers. If the board shows a clear section, a separate account and a refund date, those are the terms to keep in writing." },
    ];
    return [
      { title: "Ask for the rule in writing", text: "The rule on renting, when it took effect, how many homes are rented, the limit, and the waiting list." },
      { title: ca ? "California protects most owners" : state === "Florida" ? "Florida: newer rental limits may not reach you" : state === "Texas" ? "Texas: the HOA cannot approve or screen your tenant" : "Ask about exceptions", text: state === "Texas" ? "For a property owners' association (Property Code chapter 209): it may not require your tenant to be approved by it, or demand a credit report or the rental application; it may ask for the residents' contact details and the lease dates. It can still have leasing restrictions. We cite it." : state === "Florida" ? "For a homeowners' association (chapter 720): a rental rule adopted after July 1, 2021 only binds owners who bought after it took effect or who agreed to it, except limits on rentals shorter than 6 months or more than three a year. We cite it, and you give the date you acquired title. Condominiums fall under a different chapter that we have not cited." : ca ? "A rule that took effect after you bought cannot stop you from renting, and a cap cannot be below 25 percent. We cite both, and you give the date you acquired title." : "Ask whether there is a hardship exception and where you are on the waiting list." },
    ];
  },
  recipient: "Board and manager emails",
  fields: [
    { ...STATE, requiredWhen: (a) => !charged(a) },
    { key: "rejected", kind: "check", label: "The HOA rejected the tenant I chose", about: "true if the association rejected or refused to approve the owner's prospective tenant or applicant" },
    { key: "charge", kind: "text", label: "What they want owners who rent to pay (e.g. a deposit equal to one month's rent, returned when the renting ends)", about: "a deposit or fee the association wants from owners who rent out their homes, as a noun phrase with the amount and when it is returned, if said" },
    { key: "adopted", kind: "text", label: "How it was decided (e.g. a board motion last week)", about: "how and when the deposit or fee was adopted, as a noun phrase, if said", when: charged },
    { key: "reason", kind: "text", label: "Why you want to rent (optional, e.g. I am moving for work)", about: "why the owner needs to rent, if said" },
    { key: "place", kind: "text", label: "Something wrong with the waiting list? (e.g. I was number 11 and now I am number 35)", about: "what is wrong with the rental waiting list or the rental permits, in one or two sentences: the person moved down, one owner holds several, a free spot was not passed on, no list is kept; leave out if nothing is wrong" },
    { key: "acquired", kind: "text", label: "The date you acquired title (from your deed or closing papers)", about: "when the owner acquired title", when: (a) => a.state === "California" || a.state === "Florida" },
    { key: "tenantName", kind: "text", exact: true, label: "Your tenant's name, if you have one", about: "the tenant's name, if said", when: (a) => a.state === "California" },
    { key: "tenantContact", kind: "text", exact: true, label: "Your tenant's phone or email", about: "the tenant's phone or email, if said", when: (a) => a.state === "California" },
    ...SIGN,
  ],
  subject: (a) => (charged(a) ? "Request: the payment asked of owners who rent" : "Request: renting out my home"),
  second: (a) => (charged(a) ? { title: "To the other owners: should renting cost extra?", recipient: "The other owners' emails", subject: "A payment for owners who rent: what do you think?", body: rentalChargeNeighbors(money(a)), watch: false } : null),
  joint: (a) => (charged(a) ? rentalChargeJointItems(String(a.charge)) : []),
  covers: (a) => charged(a) ? [/\b(?:provision|section|authori[sz]\w*|bylaws?|declaration)\b/i, /\b(?:minutes|motion|vote)\b/i, /\b(?:escrow|account|interest|refund\w*|return\w*)\b/i, /\bdamages?\b/i] : [],
  letter: (a) => charged(a) ? rentalChargeLetter(money(a)) : rentalRequestLetter({ ...a, ...checks(a, "rejected") }),
};
