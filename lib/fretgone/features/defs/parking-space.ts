import { SPOT_PROBLEMS, parkingSpaceLetter } from "@/workers/gmail/property-line.mjs";
import { choicesOf, SIGN, type FeatureManifest } from "../types";

// 我的固定车位被占或被收回（2026-12-18，车轮先碾后做）。没有后台流程，不引法条。
export const parkingSpace: FeatureManifest = {
  id: "parking-space",
  title: "Your assigned parking space was taken",
  what: "Someone keeps parking in your assigned or deeded space, or the HOA reassigned it, removed it or started charging for it: ask the board in writing to confirm which space is yours and the document that assigns it, to mark it and deal with the vehicle, or to show the decision that changed it.",
  example: "My condo's parking space 27 is listed in my deed, but the board just told me it is reassigning it to another unit and giving me one across the lot. I want them to show me what allows that and leave my space alone until then. I'm Ana Reyes, Unit 4B, Oak Hollow Condominium Association.",
  pickNote: "Only when the problem is the person's own assigned, reserved or deeded parking space. Street parking bans, towing charges and a neighbor's general parking conduct each have their own tool.",
  audience: "owner",
  card: { group: "approvals", button: "Get your space back", text: "Someone in your assigned space, or the HOA moved or charges for it? Ask the board to confirm in writing which space is yours and what it will do." },
  steps: [
    { title: "Say how the space is yours", text: "Deed, declaration, a lease from the association, or a written assignment. The letter asks the board for the document it relies on." },
    { title: "Ask for the space to be confirmed", text: "It asks the board to confirm the assignment in writing and to mark the space or act on the vehicle." },
    { title: "If the HOA changed it", text: "It asks for the provision and the dated board decision that allow the change, and for the space to stay as it was until then. It cites no law." },
  ],
  recipient: "Board and manager emails",
  fields: [
    { key: "problem", kind: "choice", label: "What happened?", about: "taken if someone else parks in it; reassigned if the HOA reassigned or removed it; charged if the HOA now charges for it", options: choicesOf(SPOT_PROBLEMS as Record<string, string>) },
    { key: "space", kind: "text", exact: true, label: "Space number, if it has one", about: "the number or label of the parking space, if said" },
    { key: "basis", kind: "text", label: "How the space is yours (e.g. it is in my deed)", about: "why the space belongs to the person: deed, declaration, written assignment, if said" },
    { key: "details", kind: "text", long: true, label: "Anything else (optional)", about: "other short facts about the parking space problem, if said" },
    ...SIGN,
  ],
  subject: "Request: my assigned parking space",
  letter: (a) => parkingSpaceLetter({ ...a, problem: typeof a.problem === "string" ? a.problem : "" }),
};
