import { AMENDMENT_CONDO_ONLY, amendmentLaw } from "@/workers/gmail/amendment-recorded.mjs";
import { rentalOldBanJointItems, rentalOldBanLetter, rentalVotePage } from "@/workers/gmail/rental-old-ban.mjs";
import { rentalRequestLetter } from "@/workers/gmail/rental-request.mjs";
import { rentalChargeJointItems, rentalChargeLetter, rentalChargeNeighbors } from "@/workers/gmail/rental-deposit.mjs";
import { STATE } from "../common";
import { type Answers, checks, type FeatureManifest, SIGN, texts } from "../types";

// 租了多年才被告知有一条旧禁令（2026-12-23）：给董事会一封，给每一户一页，业主自己表决。写法和理由在 rental-old-ban.mjs。
const already = (a: Answers) => a.already === true && a.rejected !== true;
const old = (a: Answers) => ({ ...texts(a, "since", "office", "ban", "threat", "reason", "state", "hoaName", "name", "home"), ...checks(a, "condo") });
const twoLaws = (state: string) => AMENDMENT_CONDO_ONLY.includes(state) || amendmentLaw(state, true)?.cite !== amendmentLaw(state)?.cite;

// 想出租房子，HOA 有租赁上限或不让租（2026-12-16，覆盖地图缺口五）。没有后台流程：业主从自己的邮箱发给董事会和物业。加州多一段读过原文的 §4740、§4741；其他州只要书面规则、目前租赁数、候补名单、困难例外。
// 2026-12-23（读帖 jvkswg）：协会要出租的业主押一笔钱。填了 charge 就换成问授权、专户、退款的信，不知道州也写得出；再给其他业主一封。
const charged = (a: Answers) => typeof a.charge === "string" && a.charge !== "" && a.rejected !== true;
const money = (a: Answers) => texts(a, "charge", "adopted", "state", "hoaName", "name", "home");

export const rentalRequest: FeatureManifest = {
  id: "rental-request",
  title: "Rent out your home despite a limit",
  what: "The HOA caps rentals or will not let you rent, or rejected the tenant you chose: ask for the rule, the count and your place on the list in writing, or for the list itself when it is not being followed; California owners get the statute that protects them. Also when the association wants owners who rent to pay it a deposit or a fee: ask which recorded section allows it, where the money is held and when it comes back, with a second letter to the other owners. Also if you have rented for years and are now told an old vote bans it: ask for the recorded amendment, ask that homes already rented may stay rented, and give every owner a page to choose how the rule should change.",
  example: "The Saguaro Ridge HOA in Arizona has capped rentals at 5 homes, and on May 9, 2025 the board told me I cannot lease my house. I bought the home on August 14, 2019, and I need to rent it because my job is moving me to another city; my prospective tenant is Ana Ruiz, 480-555-0142. My name is Gregory Holt, 3307 Saguaro Ridge Parkway, Saguaro Ridge HOA.",
  pickNote: "Use this, with charge filled, when a board makes owners who lease pay the association a deposit or fee, even by a new rule or motion; not rules-vote, and never put it in place, which is only for a waiting list.",
  audience: "owner",
  card: { group: "approvals", button: "Rent out your home", text: "The HOA caps rentals or says no? Ask for the rule, the count and your place on the list, in writing. In California, a rule that came after you bought cannot stop you, and we cite it." },
  steps: (a) => {
    if (already(a)) return [
      { title: "Send the letter before the lease renewal", text: "It asks for the recorded amendment and for how the documents are changed. Do not tell your tenants to leave yet, and tell them in writing that you are working on it." },
      { title: "Look in the county records yourself", text: "The county recorder can show whether the rental ban was ever recorded, and when. Search the community's name." },
      { title: "Get the page to every owner", text: "Owners change the rule, not the president. Print the second page for every door, and mail it to owners who live elsewhere. Write down each answer, the noes too." },
      { title: "If enough owners agree", text: "“Change your HOA’s rules” writes the request to the board and the page owners sign. The change must be written up and recorded to count.", href: "/amendment" },
      { title: "If the board will not call a meeting", text: "The documents say how many owners can call one themselves. “Remove directors or call a vote” gives them a page to sign and counts the homes.", href: "/#special-meeting-preview" },
    ];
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
    // 新栏位给 AI 的说明直接用页面上的字，不另写一套。
    { key: "already", kind: "check", label: "I have rented it out for years, and now they say an old rule bans it", about: "I have rented it out for years, and now they say an old rule bans it", when: (a) => a.rejected !== true },
    { key: "since", kind: "text", label: "How long you have rented it out (e.g. more than 10 years)", about: "How long you have rented it out (e.g. more than 10 years)", when: already },
    { key: "ban", kind: "text", label: "The year of the old vote or rule (e.g. 1992)", about: "The year of the old vote or rule (e.g. 1992)", when: already },
    { key: "office", kind: "text", long: true, label: "What the HOA or its manager did about your leases (e.g. The management office renewed our leases and charged us for it)", about: "What the HOA or its manager did about your leases (e.g. The management office renewed our leases and charged us for it)", when: already },
    { key: "threat", kind: "text", long: true, label: "What they say will happen (e.g. Tenants must leave at the next renewal, then a $100 monthly fine)", about: "What they say will happen (e.g. Tenants must leave at the next renewal, then a $100 monthly fine)", when: already },
    { key: "condo", kind: "check", label: "My home is a condominium.", about: "true if the home is a condominium or condo unit", when: (a) => already(a) && typeof a.state === "string" && twoLaws(a.state) },
    { key: "reason", kind: "text", label: "Why you want to rent (optional, e.g. I am moving for work)", about: "why the owner needs to rent, if said" },
    { key: "place", kind: "text", label: "Something wrong with the waiting list? (e.g. I was number 11 and now I am number 35)", about: "what is wrong with the rental waiting list or the rental permits, in one or two sentences: the person moved down, one owner holds several, a free spot was not passed on, no list is kept; leave out if nothing is wrong", when: (a) => !already(a) },
    { key: "acquired", kind: "text", label: "The date you acquired title (from your deed or closing papers)", about: "when the owner acquired title", when: (a) => a.state === "California" || a.state === "Florida" },
    { key: "tenantName", kind: "text", exact: true, label: "Your tenant's name, if you have one", about: "the tenant's name, if said", when: (a) => a.state === "California" },
    { key: "tenantContact", kind: "text", exact: true, label: "Your tenant's phone or email", about: "the tenant's phone or email, if said", when: (a) => a.state === "California" },
    ...SIGN,
  ],
  subject: (a) => (charged(a) ? "Request: the payment asked of owners who rent" : already(a) ? "Rentals: please send the recorded amendment and let owners vote" : "Request: renting out my home"),
  second: (a) => (charged(a) ? { title: "To the other owners: should renting cost extra?", recipient: "The other owners' emails", subject: "A payment for owners who rent: what do you think?", body: rentalChargeNeighbors(money(a)), watch: false }
    : already(a) ? { title: "One page for every owner: which rule would you vote for?", recipient: "Every owner in the community", subject: "Rentals in our community: how would you vote?", body: rentalVotePage(old(a)), watch: false } : null),
  joint: (a) => (charged(a) ? rentalChargeJointItems(String(a.charge)) : already(a) ? rentalOldBanJointItems() : []),
  // 信里已经要了的，AI 不用换个说法再要一遍。
  covers: (a) => (charged(a) ? [/\b(?:provision|section|authori[sz]\w*|bylaws?|declaration)\b/i, /\b(?:minutes|motion|vote)\b/i, /\b(?:escrow|account|interest|refund\w*|return\w*)\b/i, /\bdamages?\b/i]
    : already(a) ? [/\b(?:record(?:ed|ing)|amendment)\b/i, /\b(?:vote (?:count|record)|votes? (?:needed|required))\b/i, /\b(?:approved|handled|renewed|renewal)\b[^.]{0,60}\bleases?\b|\blease renewal\b/i] : []),
  letter: (a) => (charged(a) ? rentalChargeLetter(money(a)) : already(a) ? rentalOldBanLetter(old(a)) : rentalRequestLetter({ ...a, ...checks(a, "rejected") })),
};
