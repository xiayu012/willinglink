import { certificateLetter, insuranceOffJointItems } from "@/workers/gmail/insurance-certificate.mjs";
import { INSURANCE_WORRIES, insuranceRequestLetter, ownInsurerLetter } from "@/workers/gmail/insurance-request.mjs";
import { STATE } from "../common";
import { type Answers, choicesOf, type FeatureManifest, lists, SIGN } from "../types";

const worried = (a: Answers, ...ids: string[]) => lists(a, "worries").worries.some((w) => ids.includes(w));

// 想看清协会的总保险单：保了什么、自负额怎么摊、单元里面保不保、续保和取消的通知。业主从自己的邮箱发。
// 2026-12-23（1hq3vh6）：断过保没人说、快断保、只赔折旧价这三种引本州法律（insurance-lapse.mjs，56 个辖区查过）；其余仍不引，也不问州。
// 2026-12-23（1i4nngv）：联排屋分不清屋顶外墙由谁保，信问条款和烧了谁重建，另写一封给业主自己的保险公司；不引法条，答案在小区文件里。
// 2026-12-23（1itn42b）：今天就没有保险、过户卡住：给董事会的信改成两天内先把保险接上；第二封直接找协会的保险经纪要证明，很多州业主有这个权利（insurance-certificate.mjs，56 个辖区查过）。
export const insuranceRequest: FeatureManifest = {
  id: "insurance-request",
  title: "Understand the HOA's insurance",
  what: "Dues or assessments jumped because of insurance, or you cannot tell what the association's policy covers: ask the board in writing for the master policy's declarations page, the deductible rules, whether it covers the inside of your unit, the renewal and any cancellation notice. If there is no coverage today, for example a lender refused your buyer, an urgent letter gives the board two days to put it back, and a second one asks the association's insurance agent for the certificate directly. If the policy lapsed and nobody told owners, or it pays only a depreciated amount that lenders refuse, it asks for the dates, a notice to every owner and the insurance agent's written path back to full coverage, and cites your state's law where we have read one. Or you own a townhouse and nobody can say who insures the roof and outside walls: it asks for the exact section, and a second letter asks your own insurer to confirm what your policy covers. Also when your mortgage company wants proof of the association's master or flood policy, or your own insurer needs the association's papers for a loss assessment claim.",
  example: "Our HOA's insurance share of the dues went from $85 to $140 a month this year and I cannot tell from our documents whether the master policy covers the inside of my condo or how the deductible is split. The policy renews on March 1. I'm Priya Nair, 22 Birchwood Lane Unit 4, Birchwood Condominium Association, in Illinois.",
  pickNote: "Only when the person's own question is about the association's insurance policy, its cost or what it covers. Never as an add-on to a leak, damage or repair problem, and not for the owner's own insurance claim, except the papers a loss assessment claim needs from the association. If they suspect an insurance agent or broker misled the board or hid a commission, also tell them every state has an insurance department that licenses agents and takes consumer complaints (California: Department of Insurance, insurance.ca.gov); it is a separate step from asking the board. Tick off when they say there is no fire or property coverage today or the association cannot say whether there is, never when only the flood policy is missing: that letter gives the board two days, so do not tick lapsed beside it. Tick shell for a townhouse or attached home when the question is whether the association or the owner insures the building; inside is about the interior of a condo unit. Tick lapse only when they fear a coming lapse; tick lapsed when it already lapsed, was cancelled or was cut back; tick cashvalue when it pays only actual cash value or is not replacement cost. When a sale or loan has already failed over it, resale-docs goes to every owner and comes first.",
  audience: "owner",
  card: { group: "money", button: "Ask to see the insurance", text: "Premium jump, or unsure what the policy covers? Ask the board in writing for the policy, the deductibles and what it covers." },
  steps: (a) => worried(a, "off") ? [
    { title: "Send both letters today", text: "The board or the manager can fix this in days if a payment was missed. The association's insurance agent often answers faster than the manager, and in many states must give an owner a certificate who asks for one in writing." },
    { title: "What hazard insurance means", text: "It is the lender's name for insurance on the building itself: fire, wind and similar damage. A liability policy, or a policy for wind and hail alone, is not enough. A policy that still shows on the website may already have been canceled." },
    ...(a.selling === true ? [{ title: "Keep the sale alive", text: "Ask your real estate agent today to request a later closing date in writing, and to get the lender's list of exactly what it needs and whether a binder is enough at first. Before you give up any protection in the contract for your next home, ask your agent or a lawyer what it lets you do." }] : []),
    { title: "Protect your own home", text: "Call your own insurer today. Tell it the building may have no coverage and ask what your policy would pay after a fire, and whether you can add building coverage until this is fixed." },
    { title: "Tell your neighbors", text: "Every owner is exposed, not only you. The button under the letter lets them sign the same requests. If the board does not act, owners can call a special meeting. Keep paying your dues: the premium comes out of them." },
  ] : [
    { title: "Ask for the policy itself", text: "The letter asks for the declarations page and certificate of the master policy, the limits and deductibles, and how the deductible is divided among owners." },
    { title: "Ask what covers the inside of your unit", text: "It asks in plain words whether the policy covers interiors or only the building as built, and the limit of any loss assessment coverage. Then you can tell your own insurer what to cover." },
    { title: "Ask about renewal", text: "It asks for the renewal date, the premium before and after, and any notice of cancellation or non-renewal." },
    { title: "Townhouse: who insures the building?", text: "The board may well be right that owners do. The association can be the one that repairs a roof without being the one that insures it. What decides it is how your declaration defines common area and where the lot lines are. Keep your own policy at full rebuilding cost until you have the answer in writing, and send the second letter to your insurance agent." },
    { title: "It lapsed, or lenders refuse it?", text: "The letter asks for the dates without coverage, a notice to every owner, and the insurance agent's written list of who declined, why, and when full replacement cost coverage can start. Where your state's law requires a notice or an amount of coverage, it says so." },
    { title: "Only need papers for your lender or insurer?", text: "Tick just that one and the letter becomes short: proof of the master and flood policies for your mortgage company, or the statement, minutes and claim details your own insurer needs." },
  ],
  recipient: "Board and manager emails",
  fields: [
    { key: "worries", kind: "choices", label: "What worries you (tick all that apply)", about: "what the person is worried about regarding the association's insurance; lender when their mortgage company asks for proof of it; ownclaim when their own insurer needs papers about a special assessment; only the ones that fit", options: choicesOf(INSURANCE_WORRIES as Record<string, string>) },
    { ...STATE, about: "US state of the home, full name; only needed when there is no coverage, it lapsed, may lapse or pays only actual cash value, or a mortgage company needs proof", when: (a) => Array.isArray(a.worries) && a.worries.some((w) => ["off", "lapse", "lapsed", "cashvalue", "lender"].includes(String(w))) },
    { key: "lender", kind: "text", label: "Your mortgage company (optional)", about: "the name of the mortgage company, only if said; never a loan number", when: (a) => Array.isArray(a.worries) && a.worries.includes("lender") },
    { key: "needBy", kind: "text", label: "When they need it by (e.g. January 15)", about: "the date the mortgage company or insurer needs the papers by, if said", when: (a) => Array.isArray(a.worries) && ["off", "lender", "ownclaim"].some((w) => (a.worries as string[]).includes(w)) },
    { key: "selling", kind: "check", label: "My sale or refinance is held up by this.", about: "true only if a sale or refinance of their home is waiting on the association's insurance", when: (a) => worried(a, "off") },
    { key: "heard", kind: "text", long: true, label: "What you were told, and by whom (e.g. The manager said coverage stopped three weeks ago)", about: "what the lender, manager or board said about the coverage, one factual sentence; no guess about who is to blame", when: (a) => worried(a, "off") },
    { key: "renewal", kind: "text", label: "When the policy renews, if you know (e.g. March 1)", about: "when the association's insurance policy renews, if said" },
    { key: "premium", kind: "text", label: "The new premium or your new share, if you know (e.g. $140 a month)", about: "the new premium or the owner's new insurance share, if said" },
    ...SIGN,
  ],
  subject: (a) => (worried(a, "off") ? "URGENT: is the association insured today?" : "Request: the association's insurance policy and coverage"),
  second: (a) => ownInsurerLetter({ ...a, ...lists(a, "worries") }) ?? certificateLetter({ ...a, ...lists(a, "worries") }),
  joint: (a) => insuranceOffJointItems(lists(a, "worries").worries),
  letter: (a) => insuranceRequestLetter({ ...a, ...lists(a, "worries") }),
};
