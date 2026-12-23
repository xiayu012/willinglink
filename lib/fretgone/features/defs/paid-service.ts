import { paidServiceJointItems, paidServiceLetter } from "@/workers/gmail/paid-service.mjs";
import { checks, type FeatureManifest, SIGN, texts } from "../types";

// 会费里包的日常服务没做（2026-12-23，r/fuckHOA 153dcfd 草坪养护）。设计理由在 workers/gmail/paid-service.mjs 开头。不引法条。
const KEYS = ["service", "seen", "since", "history", "stopped", "promised", "share", "hoaName", "name", "home"];
export const paidService: FeatureManifest = {
  id: "paid-service",
  title: "Get the service your dues pay for",
  what: "Lawn care, snow removal, trash, pool or cleaning that your dues pay for is skipped or was changed without a decision. One letter asks for the page of the contract, the dates it was done, who may give the contractor instructions, and missed visits made up or taken off the bill. Neighbors can sign it.",
  example: "Our dues pay for full lawn care, mowing and fertilizing, but my lawn has been clover all season. I reported it 5 weeks ago. At the board meeting it turned out a neighbor who is allergic told the crew to stop fertilizing, and they stopped for all of us. The manager promised to write to us with a plan and hasn't.",
  pickNote: "For a regular service paid by dues (mowing, fertilizing, snow, trash, pool, cleaning) that is skipped, done badly or changed by someone. Something broken that needs fixing: repair. Snow or trash the owner does not want to pay for: shared-bill. A crew that damaged something: crew-damage.",
  audience: "owner",
  card: { group: "repairs", button: "Ask for the service", text: "Dues pay for mowing, snow or cleaning, and it is not being done? Ask for the contract page, the dates, and missed visits made up or credited." },
  steps: [
    { title: "Start with the contract", text: "Most of these disputes come from guessing what was bought. The letter asks for the page that says what is done and how often." },
    { title: "Let the other homes sign", text: "A skipped service is rarely one home. Use the button under the letter, so that the board sees which homes are affected." },
    { title: "Leave room for a neighbor with a real problem", text: "If someone asked the crew to stop for a health reason, the letter asks for a separate arrangement at that home. You do not have to argue about it with your neighbor." },
    { title: "Keep paying your dues", text: "Holding back dues usually brings late fees and collection. Ask for the credit in writing instead." },
  ],
  recipient: "Board and manager emails",
  fields: [
    { key: "service", kind: "text", label: "The service your dues pay for (e.g. full lawn care, including fertilizing)", about: "the regular service, as a short noun phrase that fits after 'our dues pay for'", required: true, ask: "Which service is not being done?" },
    { key: "seen", kind: "text", long: true, label: "What you see (e.g. my lawn has been clover all season)", about: "what the person sees that shows it is not done, as a short clause" },
    { key: "since", kind: "text", label: "When you first reported it", about: "when they first told the association, if said" },
    { key: "history", kind: "text", long: true, label: "What they answered, one per line", about: "what the board or manager said or did since, one short line each, only what was said" },
    { key: "stopped", kind: "text", label: "Why it stopped, if you know (optional)", about: "who or what stopped or changed the service, as a neutral clause without a name, if said" },
    { key: "health", kind: "check", label: "A neighbor asked them to stop for a health reason", about: "true if someone asked the crew to stop because of an allergy or other health reason" },
    { key: "promised", kind: "text", label: "What they promised to send or do (optional)", about: "an answer or plan they promised and have not sent, as a noun phrase, if said" },
    { key: "share", kind: "text", label: "What it costs (e.g. 23 percent of our dues)", about: "the cost or share of dues, if said" },
    ...SIGN,
  ],
  subject: (a) => `Service our dues pay for: ${texts(a, "service").service || "please confirm the schedule"}`,
  covers: () => [/contract/i, /missed|credit|refund/i, /schedule|dates/i],
  joint: (a) => paidServiceJointItems({ ...texts(a, ...KEYS), ...checks(a, "health") }),
  letter: (a) => paidServiceLetter({ ...texts(a, ...KEYS), ...checks(a, "health") }),
};
