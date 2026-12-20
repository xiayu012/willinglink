import { rentalRequestLetter } from "@/workers/gmail/rental-request.mjs";
import { STATE } from "../common";
import { checks, SIGN, type FeatureManifest } from "../types";

// 想出租房子，HOA 有租赁上限或不让租（2026-12-16，覆盖地图缺口五）。没有后台流程：业主从自己的邮箱发给董事会和物业。加州多一段读过原文的 §4740、§4741；其他州只要书面规则、目前租赁数、候补名单、困难例外。
export const rentalRequest: FeatureManifest = {
  id: "rental-request",
  title: "Rent out your home despite a limit",
  what: "The HOA caps rentals or will not let you rent, or rejected the tenant you chose: ask for the rule, the count and your place on the list in writing, or for the list itself when it is not being followed; California owners get the statute that protects them.",
  example: "The Saguaro Ridge HOA in Arizona has capped rentals at 5 homes, and on May 9, 2025 the board told me I cannot lease my house. I bought the home on August 14, 2019, and I need to rent it because my job is moving me to another city; my prospective tenant is Ana Ruiz, 480-555-0142. My name is Gregory Holt, 3307 Saguaro Ridge Parkway, Saguaro Ridge HOA.",
  audience: "owner",
  card: { group: "approvals", button: "Rent out your home", text: "The HOA caps rentals or says no? Ask for the rule, the count and your place on the list, in writing. In California, a rule that came after you bought cannot stop you, and we cite it." },
  steps: (a) => {
    const state = a.state;
    const ca = state === "California";
    return [
      { title: "Ask for the rule in writing", text: "The rule on renting, when it took effect, how many homes are rented, the limit, and the waiting list." },
      { title: ca ? "California protects most owners" : state === "Florida" ? "Florida: newer rental limits may not reach you" : state === "Texas" ? "Texas: the HOA cannot approve or screen your tenant" : "Ask about exceptions", text: state === "Texas" ? "For a property owners' association (Property Code chapter 209): it may not require your tenant to be approved by it, or demand a credit report or the rental application; it may ask for the residents' contact details and the lease dates. It can still have leasing restrictions. We cite it." : state === "Florida" ? "For a homeowners' association (chapter 720): a rental rule adopted after July 1, 2021 only binds owners who bought after it took effect or who agreed to it, except limits on rentals shorter than 6 months or more than three a year. We cite it, and you give the date you acquired title. Condominiums fall under a different chapter that we have not cited." : ca ? "A rule that took effect after you bought cannot stop you from renting, and a cap cannot be below 25 percent. We cite both, and you give the date you acquired title." : "Ask whether there is a hardship exception and where you are on the waiting list." },
    ];
  },
  recipient: "Board and manager emails",
  fields: [
    STATE,
    { key: "rejected", kind: "check", label: "The HOA rejected the tenant I chose", about: "true if the association rejected or refused to approve the owner's prospective tenant or applicant" },
    { key: "reason", kind: "text", label: "Why you want to rent (optional, e.g. I am moving for work)", about: "why the owner needs to rent, if said" },
    { key: "place", kind: "text", label: "Something wrong with the waiting list? (e.g. I was number 11 and now I am number 35)", about: "what is wrong with the rental waiting list or the rental permits, in one or two sentences: the person moved down, one owner holds several, a free spot was not passed on, no list is kept; leave out if nothing is wrong" },
    { key: "acquired", kind: "text", label: "The date you acquired title (from your deed or closing papers)", about: "when the owner acquired title", when: (a) => a.state === "California" || a.state === "Florida" },
    { key: "tenantName", kind: "text", exact: true, label: "Your tenant's name, if you have one", about: "the tenant's name, if said", when: (a) => a.state === "California" },
    { key: "tenantContact", kind: "text", exact: true, label: "Your tenant's phone or email", about: "the tenant's phone or email, if said", when: (a) => a.state === "California" },
    ...SIGN,
  ],
  subject: "Request: renting out my home",
  letter: (a) => rentalRequestLetter({ ...a, ...checks(a, "rejected") }),
};
