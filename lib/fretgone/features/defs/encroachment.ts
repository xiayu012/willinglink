import { ENCROACH_ON, encroachmentLetter } from "@/workers/gmail/property-line.mjs";
import { type Answers, choicesOf, SIGN, type FeatureManifest } from "../types";

// 邻居占用公共地或我的地（2026-12-18，车轮先碾后做）。没有后台流程，不引法条。
// 2026-12-23 读帖 10vqgx4：协会自己的牌子立在业主地上，两边都能用。董事会表决替不了业主同意；见 property-line.mjs。
const ours = (a: Answers) => a.on === "ours";
const byHoa = (a: Answers) => a.on === "byHoa";

export const encroachment: FeatureManifest = {
  id: "encroachment",
  title: "Something stands on land that is not theirs",
  what: "A neighbor's shed, fence, garden or driveway sits on the common area or over your property line, or blocks a shared path or easement: ask the board in writing whether it approved this, where the boundary is on the plat or survey, to look at it on site, and what it will do. Also when the association put a sign, light, fence or pipe on an owner's lot: the owner asks for the recorded right or its removal, and a board asks the owner for signed permission or moves it.",
  example: "The owner of 14 Elm built a shed that sits about two feet over the property line onto my lot, according to my 2021 survey, and the HOA says it knows nothing about it. I'm Ana Reyes, 12 Elm Street, Oak Hollow HOA.",
  pickNote: "When something a neighbor built or placed is on the common area, on the person's own land, or blocks a shared path or easement. Also for a board that placed something (a road sign, a light) on an owner's lot and wants to keep it there, and for that owner. Not for noise, parking or other conduct (use the neighbor rules tool), and not for the person's own project needing approval.",
  audience: "both",
  card: { group: "approvals", button: "Something on the wrong land", text: "A neighbor's shed or fence over the line, or the association's sign on an owner's lot? Ask who allowed it and where the boundary is. On the board: ask the owner for signed permission." },
  steps: (a) => ours(a) ? [
    { title: "Look at the plat first", text: "If the spot is common property or inside a street right-of-way, tell the owner so and attach the page. An easement for pipes, wires and cables does not mention signs." },
    { title: "Ask the owner, not the board", text: "A board vote cannot give the association a place on someone else's lot. A recorded right or this owner's signature can." },
    { title: "Keep other matters out of it", text: "If there is a separate dispute with this owner, do not mention it here. Mixed together, it looks like payback." },
    { title: "No answer means move it", text: "Common property a few feet away does the same job. For speeding, ask the city or county for a speed count too, if the streets are public." },
  ] : byHoa(a) ? [
    { title: "Start from a document", text: "Your survey or the recorded plat shows whether the spot is yours, common, or part of a street right-of-way." },
    { title: "Three ways to settle it", text: "They show the recorded right, move the item, or ask you to sign a short permission that you can end." },
    { title: "Leave the item alone", text: "Do not remove or damage it. That would give them a complaint against you." },
  ] : [
    { title: "Start from a document", text: "The plat, your survey, or the site plan. Say what you are relying on; the letter asks the board for what it relies on." },
    { title: "Ask what the board approved", text: "It asks whether this was approved, where the boundary is, for someone to look on site, and what the association will do." },
    { title: "It takes no side", text: "The letter does not accuse the neighbor. It asks the board to say where the line is and what it allowed. It cites no law." },
  ],
  recipient: "Board and manager emails (the owner's email, if you are the board)",
  fields: [
    { key: "on", kind: "choice", label: "Where is it?", about: "common if on the common area; mine if on the person's own property; path if blocking a shared path or easement; byHoa if the association itself put it on the person's lot; ours if the person is on the board and the association's item stands on an owner's lot", options: choicesOf(ENCROACH_ON as Record<string, string>) },
    { key: "what", kind: "text", long: true, label: "What it is (e.g. a shed about two feet over the line, or a slow down sign by the road)", about: "what the neighbor built or placed and how far it extends, short", required: true, ask: "What was built or placed there?" },
    { key: "who", kind: "text", label: "Whose it is, or whose lot it stands on (e.g. the owner of 14 Elm), optional", about: "which neighbor placed it, or for ours the owner of the lot, by address or unit, if said" },
    { key: "proof", kind: "text", label: "What you rely on (e.g. my 2021 survey), optional", about: "the document the person relies on for the boundary, if said" },
    ...SIGN,
  ],
  subject: (a) => (ours(a) ? "May this stay on your lot? Your choice" : byHoa(a) ? "Request: the association's item on my property" : "Request: boundary and approval question"),
  letter: (a) => encroachmentLetter({ ...a, on: typeof a.on === "string" ? a.on : "" }),
};
