import { finedNeighborsNote, FINES_STEPS, finesForAllJointItems, finesForAllLetter } from "@/workers/gmail/fining-power.mjs";
import { STATE } from "../common";
import { checks, type FeatureManifest, SIGN, texts } from "../types";

// 协会罚了很多户，章程可能没给这个权力（2026-12-23，r/fuckHOA 1xll4hi）。设计理由和法条范围在 workers/gmail/fining-power.mjs 开头。
const KEYS = ["rules", "since", "found", "budget", "meeting", "state", "hoaName", "name", "home"];
export const finesForAll: FeatureManifest = {
  id: "fines-for-all",
  title: "Stop fines your documents don't allow",
  what: "The board fines many homes, and you cannot find anything in the recorded documents that lets it. One letter for everyone asks for the section that allows fines, a stop until the board answers, and, if there is none, a vote to cancel them and pay back what was collected. A second letter collects the numbers from neighbors, who can sign too.",
  example: "I'm in Illinois in an 800-home HOA with about $70,000 a year in dues. Two years ago the board adopted a big manual of rules and started fining people daily. I haven't been fined, but other owners have. Our covenant gives the association no power to fine. I want them to stop and refund everyone.",
  pickNote: "When fines hit several homes and the question is whether the association may fine at all, also when the writer was not fined. One person's own fine: fine-dispute as well. How a rule was adopted, with no fines yet: rules-vote.",
  audience: "owner",
  lawSwept: true,
  card: { group: "money", button: "Ask for everyone at once", text: "Many homes fined, and nothing in your documents allows it? Ask for the section, a stop, and refunds for every home." },
  steps: FINES_STEPS,
  recipient: "Every director and the manager",
  fields: [
    { key: "rules", kind: "text", label: "The rules behind the fines (e.g. the rules manual adopted two years ago)", about: "the rules the fines are based on, as a short noun phrase that fits after 'under', if said" },
    { key: "since", kind: "text", label: "Since when (e.g. spring 2025)", about: "when the fines started, if said" },
    { key: "found", kind: "text", long: true, label: "What your documents say about it (e.g. the covenant allows a lien for unpaid dues and does not mention fines)", about: "what the person found in the recorded documents about fines, rules or changes, as plain facts, only what was said" },
    { ...STATE, required: false, ask: undefined, label: "Your state (optional; some states say the power to fine must be in your documents)" },
    { key: "condo", kind: "check", label: "My home is a condominium.", about: "true if the home is a condominium" },
    { key: "budget", kind: "text", label: "All dues for one year, for the whole community (e.g. about $70,000)", about: "the total yearly dues of the whole community, if said", when: (a) => a.state === "Illinois" && a.condo !== true },
    { key: "meeting", kind: "text", label: "The next board meeting, if you know it", about: "the date of the next board meeting, if said" },
    ...SIGN,
  ],
  subject: "Fines: the section that allows them, for every home",
  covers: () => [/section|provision|authority|power to fine/i, /adopted|vote/i, /refund|return|credit/i, /lawyer|attorney|legal/i],
  second: (a) => ({ title: "To your neighbors: who was fined, and how much", recipient: "Your neighbors' emails", subject: "Were you fined by our HOA?", body: finedNeighborsNote(texts(a, "hoaName", "name", "home")), watch: false }),
  joint: () => finesForAllJointItems,
  letter: (a) => finesForAllLetter({ ...texts(a, ...KEYS), ...checks(a, "condo") }),
};
