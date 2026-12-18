import { ENCROACH_ON, encroachmentLetter } from "@/workers/gmail/property-line.mjs";
import { choicesOf, SIGN, type FeatureManifest } from "../types";

// 邻居占用公共地或我的地（2026-12-18，车轮先碾后做）。没有后台流程，不引法条。
export const encroachment: FeatureManifest = {
  id: "encroachment",
  title: "A neighbor is using common land or your land",
  what: "A neighbor's shed, fence, garden or driveway sits on the common area or over your property line, or blocks a shared path or easement: ask the board in writing whether it approved this, where the boundary is on the plat or survey, to look at it on site, and what it will do.",
  example: "The owner of 14 Elm built a shed that sits about two feet over the property line onto my lot, according to my 2021 survey, and the HOA says it knows nothing about it. I'm Ana Reyes, 12 Elm Street, Oak Hollow HOA.",
  pickNote: "When something a neighbor built or placed is on the common area, on the person's own land, or blocks a shared path or easement. Not for noise, parking or other conduct (use the neighbor rules tool), and not for the person's own project needing approval.",
  audience: "owner",
  card: { group: "approvals", button: "Ask where the line is", text: "A neighbor's shed, fence or driveway on common land or over your line? Ask the board whether it approved this and where the boundary is." },
  steps: [
    { title: "Start from a document", text: "The plat, your survey, or the site plan. Say what you are relying on; the letter asks the board for what it relies on." },
    { title: "Ask what the board approved", text: "It asks whether this was approved, where the boundary is, for someone to look on site, and what the association will do." },
    { title: "It takes no side", text: "The letter does not accuse the neighbor. It asks the board to say where the line is and what it allowed. It cites no law." },
  ],
  recipient: "Board and manager emails",
  fields: [
    { key: "on", kind: "choice", label: "Where is it?", about: "common if on the common area; mine if on the person's own property; path if blocking a shared path or easement", options: choicesOf(ENCROACH_ON as Record<string, string>) },
    { key: "what", kind: "text", long: true, label: "What it is (e.g. a shed about two feet over the line)", about: "what the neighbor built or placed and how far it extends, short", required: true, ask: "What did the neighbor build or place there?" },
    { key: "who", kind: "text", label: "Whose it is (e.g. the owner of 14 Elm), optional", about: "which neighbor placed it, by address or unit, if said" },
    { key: "proof", kind: "text", label: "What you rely on (e.g. my 2021 survey), optional", about: "the document the person relies on for the boundary, if said" },
    ...SIGN,
  ],
  subject: "Request: boundary and approval question",
  letter: (a) => encroachmentLetter({ ...a, on: typeof a.on === "string" ? a.on : "" }),
};
