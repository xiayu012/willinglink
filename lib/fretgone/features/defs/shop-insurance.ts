import { agentsLetter, ownersNote } from "@/workers/gmail/shop-insurance.mjs";
import { type FeatureManifest, SIGN, texts } from "../types";

// 董事会这一侧：给协会的总保险比价（2026-12-23，r/HOA 1ix8fun）。
// 和 compare-bids 分开：施工队可以各报各的，保险不行，两个经纪找同一家保险公司会互相挡住，所以要先收名单、分好再问。
// 不引法条：各州对董事会比价没有逐州查。
export const shopInsurance: FeatureManifest = {
  id: "shop-insurance",
  title: "You are on the board: get a better price on the HOA's insurance",
  what: "The master policy keeps going up and the board wants to know if the price is fair. The same letter goes to your current agent and to any other: send us the insurance companies you would ask first, wait until we divide them, then quote the same coverage. A second note tells owners, including anyone who objects, why the board is comparing and what will not change without a vote.",
  example: "I'm a trustee of a 20-unit self-managed condo, Mill Pond. Insurance is a third of our dues and went up 16% last year with no claims, and our agent expects more. We want another agency to give us a price, but two former trustees say showing our policy to another agency is unethical and our agent could retaliate. It renews on June 1. I'm Ann Cole.",
  pickNote: "For a director or manager who wants lower insurance cost for the association, wants quotes from another agent, or faces owners who say the board may not shop around. An owner asking to see the policy: insurance-request. Contractors: compare-bids. A percentage fee for handling a claim: board-manager.",
  audience: "board",
  card: { group: "board", button: "Compare insurance prices", text: "Insurance eating your budget? Ask every agent the same questions, without two agents blocking each other, and tell owners what you are doing." },
  steps: [
    { title: "Start three to four months before the renewal", text: "Insurance companies need time, and an old building may need an inspection. In the last few weeks you take what you are offered." },
    { title: "Send every agent the same letter, one at a time", text: "Your current agent gets it too. Tell that agent yourself first: a price check is normal, and the insurance company sets the premium, not the agent." },
    { title: "Divide the insurance companies", text: "Many companies give a quote only to the first agent who asks. Put the lists side by side, give each company to one agent, and leave the current insurer with the current agent. Then confirm in writing." },
    { title: "Do not sign a broker of record letter to get a price", text: "It moves your policy to a new agent. Sign it only after the board votes to change." },
    { title: "Check what the low price leaves out", text: "Look for actual cash value instead of replacement cost, a deductible counted per building, and limits on water or roofs. Buyers' lenders can refuse a building with weaker coverage. Ask whether reserves could pay the higher deductible." },
    { title: "Vote, and write down why", text: "Put the prices and differences in the minutes. Do not cancel the old policy until you hold written proof that the new one has started." },
  ],
  recipient: "Each insurance agent, separately",
  fields: [
    { key: "renewal", kind: "text", label: "When the policy renews (e.g. June 1)", about: "the date the association's insurance renews, if said", required: true, ask: "When does the master policy renew?" },
    { key: "homes", kind: "text", label: "Your community (e.g. 20 condo units in two buildings)", about: "the number and kind of homes and buildings, a short noun phrase, if said" },
    { key: "cost", kind: "text", long: true, label: "What owners should know about the cost (e.g. it takes a third of our dues and went up 16% last year)", about: "how much the insurance costs or rose, as a clause that follows 'one of our largest costs:'; goes only in the note to owners" },
    { key: "objection", kind: "text", long: true, label: "What people object to (e.g. showing our policy to another agency is unethical)", about: "the objection in neutral words, as a clause that follows 'We have heard this concern:'; never a name or who said it" },
    ...SIGN.filter((f) => f.key !== "home"),
    { key: "role", kind: "text", label: "Your role (e.g. Trustee)", about: "the sender's role on the board or as manager, if said" },
  ],
  subject: "Master insurance: please send your list of companies first",
  noAsks: true,
  watch: false,
  second: (a) => ({ title: "To all owners: why the board is comparing prices", recipient: "All owners", subject: "Our insurance: the board is comparing prices", body: ownersNote(texts(a, "renewal", "cost", "objection", "hoaName", "name", "role")), watch: false }),
  letter: (a) => agentsLetter(texts(a, "renewal", "homes", "hoaName", "name", "role")),
};
