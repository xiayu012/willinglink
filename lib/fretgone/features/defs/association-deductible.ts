import { DEDUCTIBLE_LAW, deductibleToBoard, deductibleToOwnInsurer, deductibleToTenant } from "@/workers/gmail/association-deductible.mjs";
import { STATE } from "../common";
import { type Answers, checks, type FeatureManifest, SIGN, texts } from "../types";

const parts = (a: Answers) => ({ ...texts(a, "state", "happened", "when", "amount", "said", "claim", "ownDeductible", "tenantName", "hoaName", "name", "home"), ...checks(a, "waiting", "shared", "billed", "tenant", "noPolicy"), condo: a.condo === true || a.homeKind === "condo" });
const toTenant = (a: Answers) => a.who === "tenant";
const can = (a: Answers) => (typeof a.state === "string" ? DEDUCTIBLE_LAW[a.state]?.can : undefined);

// 协会的保险赔了修理，协会那份保单的自付额要业主出（2026-12-23，r/HOA 1imphp6）。
// 和 account-dispute 分开：那里争的是账上一笔不该有的钱；这里的钱可能真该他出，重点是凭哪一条、实际扣了多少，再让自己的保险或租客的保险来付。
// 和 insurance-request 分开：那里还没出事，只想看懂保单。
// 三封信一次最多出两封：董事会＋自己的保险公司；给租客的单独选（租客是另一种人，不该看到写给董事会的话）。
export const associationDeductible: FeatureManifest = {
  id: "association-deductible",
  title: "The HOA wants you to pay its insurance deductible",
  what: "After a fire, leak or storm the association's insurance pays for repairs, and the association asks you for its deductible. One letter asks the board to keep the repairs moving, show the section or resolution that makes it yours and show what the insurer really subtracted, with your state's law where we have read one. A second letter asks your own insurer to pay it. If you rent the home out, a third asks your tenant for their renters insurance.",
  example: "My tenant's candle started a fire in my condo on December 4 and only my unit was damaged, about $30,000. The HOA's insurance is covering the drywall and wiring, and the manager wants me to pay the association's $5,000 deductible. My own deductible is $1,000. Can the tenant's insurance pay? I'm Dana Reed, Unit 14, Pecan Row Condominiums in Texas.",
  pickNote: "When a loss already happened, the association's own insurance is or may be paying, and the question is who pays that policy's deductible: they were asked for it, billed for it, or expect to be. Use insurance-request when nothing has happened and they want to understand the policy, repair when the association is not fixing the damage, and special-assessment letters when every owner is charged a share.",
  audience: "owner",
  card: { group: "money", button: "Sort out the deductible", text: "The association's insurance pays for the repair and you are asked for its deductible? Ask for the rule and the real amount, then ask your own insurer or your tenant's to pay it." },
  steps: (a) => toTenant(a)
    ? [
        { title: "Ask your tenant for the insurance, not the blame", text: "The letter asks for the renters insurance company and a claim number. Its liability coverage may pay both deductibles. A tenant who feels accused may stop answering." },
        { title: "Pass it on", text: "Give the claim number to your own insurer and to the association's. They can ask the tenant's insurer to pay them back." },
        { title: "Leave the deposit alone for now", text: "Every state has its own rules and deadlines for keeping a deposit. Wait until you know what insurance pays." },
      ]
    : [
        { title: "Get the repairs moving", text: "Who pays the deductible can be settled while the work goes on. The letter to the board says so first." },
        { title: "Ask for the rule and the real number", text: "The board should point to a section of the documents or a dated resolution, and show what the insurer actually subtracted. It may well be right that you owe it." },
        ...(can(a) ? [{ title: "What your state lets the association do", text: can(a) as string }] : []),
        a.noPolicy === true
          ? { title: "No policy of your own", text: "If you do owe it, ask for a payment plan in writing. For the future, a condo owner policy usually costs far less than one deductible. Ask that it covers the association's deductible." }
          : { title: "Tell your own insurer before you pay", text: "Many owner policies pay an association's deductible, under the building or loss assessment coverage. An insurer may refuse a payment you made without asking. The second letter asks it." },
        ...(a.tenant === true ? [{ title: "Your tenant's insurance", text: "Choose \"My tenant\" at the top for a short letter that asks for the renters insurance. It may pay both deductibles." }] : []),
        { title: "Going to a call or a meeting?", text: "You do not have to agree to an amount on the spot. Say you will answer when you have the section, the policy page and your insurer's reply." },
      ],
  recipient: "Board and manager emails, or your tenant's",
  fields: [
    { key: "who", kind: "choice", label: "Who is this letter for?", about: "board for the association, with a second letter to the person's own insurer; tenant only for the separate letter to the person renting the home from them. Draft board first", options: [{ id: "board", label: "The board, and my own insurer" }, { id: "tenant", label: "My tenant" }] },
    STATE,
    { key: "condo", kind: "check", label: "My home is a condominium.", about: "true if the home is a condominium", when: (a) => !toTenant(a) },
    { key: "happened", kind: "text", long: true, label: "What happened (e.g. A fire damaged the kitchen and attic of my unit)", about: "what happened and what was damaged, one neutral sentence without a date; no words about whose fault it was, and never that the person or their tenant caused it", required: true, ask: "What happened, and what was damaged?" },
    { key: "when", kind: "text", label: "When (e.g. December 4)", about: "when it happened" },
    { key: "amount", kind: "text", exact: true, label: "The association's deductible (e.g. $5,000)", about: "the deductible on the association's policy, not the person's own" },
    { key: "ownDeductible", kind: "text", exact: true, label: "The deductible on your own policy (e.g. $1,000)", about: "the deductible on the person's own policy, if said", when: (a) => a.noPolicy !== true },
    { key: "said", kind: "text", long: true, label: "What the board or manager said about it", about: "what the board or manager said about who pays the deductible, one short clause; leave out if nothing yet", when: (a) => !toTenant(a) },
    { key: "billed", kind: "check", label: "It is already on my account.", about: "true only if the deductible was already billed or added to their account", when: (a) => !toTenant(a) },
    { key: "waiting", kind: "check", label: "The repairs have not started.", about: "true only if they said the association's part of the repairs has not started or is on hold", when: (a) => !toTenant(a) },
    { key: "shared", kind: "check", label: "Other homes or shared areas were damaged too.", about: "true only if they said other homes or common areas were damaged in the same event", when: (a) => !toTenant(a) },
    { key: "tenant", kind: "check", label: "I rent this home out.", about: "true if a tenant lives in the home", when: (a) => !toTenant(a) },
    { key: "noPolicy", kind: "check", label: "I have no insurance of my own on this home.", about: "true only if they said they have no policy of their own", when: (a) => !toTenant(a) },
    { key: "claim", kind: "text", exact: true, more: true, label: "Your own claim number (optional)", about: "their own claim number, if said", when: (a) => !toTenant(a) && a.noPolicy !== true },
    { key: "tenantName", kind: "text", exact: true, label: "Your tenant's name", about: "the tenant's name, if said", when: toTenant },
    ...SIGN,
  ],
  subject: (a) => (toTenant(a) ? "Please send me your renters insurance details" : "Who pays the association's insurance deductible: please send the basis"),
  watch: (a) => !toTenant(a),
  second: (a) => {
    const body = toTenant(a) ? null : deductibleToOwnInsurer(parts(a));
    return body ? { title: "To your own insurer: please pay the association's deductible", recipient: "Your own insurer or adjuster", subject: "Does my policy pay the association's deductible?", body, watch: false } : null;
  },
  letter: (a) => (toTenant(a) ? deductibleToTenant(parts(a)) : deductibleToBoard(parts(a))),
};
