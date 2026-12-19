import { WATER_FROM, drainageLetter } from "@/workers/gmail/property-line.mjs";
import { choicesOf, SIGN, type FeatureManifest } from "../types";

// 公共地或隔壁的水流到我家（2026-12-18，车轮先碾后做）。室内漏水另有两个功能。没有后台流程，不引法条。
export const drainage: FeatureManifest = {
  id: "drainage",
  title: "Water runs onto your lot from next door or common land",
  what: "Runoff, grading, a drain or sprinklers on the common area or a neighboring lot send water onto your yard or against your home: ask the board in writing for an on-site inspection, who is responsible for that drainage, what will be done and when, and put the damage on record.",
  example: "Since October, runoff from my neighbor's new patio floods my side yard every time it rains and my fence posts are rotting. The HOA approved the patio. I'm Ana Reyes, 12 Elm Street, Oak Hollow HOA.",
  pickNote: "For water outdoors: runoff, grading, drains, irrigation onto the person's lot. A leak inside a building from a neighbor's unit or a common pipe has its own tools.",
  audience: "owner",
  card: { group: "repairs", button: "Report the water", text: "Runoff or sprinklers from common land or next door flooding your yard? Ask the board to inspect, say who is responsible, and fix it." },
  steps: [
    { title: "Say where the water comes from", text: "The common area, a neighboring lot, or you are not sure. Add since when and what it has damaged." },
    { title: "Ask for an inspection and an answer", text: "The letter asks for an on-site visit, who is responsible for the drainage there, and what will be done by when." },
    { title: "Put it on record", text: "It asks the association to keep the letter as notice of the problem. Keep dated photos. It cites no law." },
  ],
  recipient: "Board and manager emails",
  fields: [
    { key: "from", kind: "choice", label: "Where does the water come from?", about: "common if from the common area; neighbor if from a neighboring lot; unsure if the person does not know", options: choicesOf(WATER_FROM as Record<string, string>) },
    { key: "what", kind: "text", long: true, label: "What happens (e.g. runoff from the new patio floods my side yard)", about: "what the water does and where, short", required: true, ask: "What does the water do, and where?" },
    { key: "since", kind: "text", label: "Since when (optional)", about: "since when it has been happening, if said" },
    { key: "damage", kind: "text", label: "Damage so far (optional)", about: "what has been damaged, if said" },
    { key: "passedTo", kind: "text", label: "Optional: who else says it is not theirs to fix? (e.g. the city and the builder)", about: "who else the owner asked that said it is not theirs to fix: the city, the county, the builder, another association, a utility; names only, such as: the city and the builder" },
    ...SIGN,
  ],
  subject: "Notice: water running onto my property",
  letter: (a) => drainageLetter({ ...a, from: typeof a.from === "string" ? a.from : "" }),
};
