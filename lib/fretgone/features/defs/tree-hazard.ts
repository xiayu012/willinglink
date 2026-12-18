import { TREE_WHERE, treeHazardLetter } from "@/workers/gmail/home-rules.mjs";
import { choicesOf, SIGN, type FeatureManifest } from "../types";

// 公共地或邻居的树威胁我家（2026-12-18，车轮先碾后做）。书面通知是关键：出事后责任往往取决于协会事先知不知道。没有后台流程，不引法条。
export const treeHazard: FeatureManifest = {
  id: "tree-hazard",
  title: "A tree threatens your home",
  what: "A dead, leaning or overgrown tree, or its roots, on the common area or a neighboring lot threatens your home, driveway or pipes and the HOA does nothing: put the board on written notice, ask for an arborist inspection by a date, who is responsible, and what will be done.",
  example: "There is a dead oak on the HOA common area leaning toward my roof, and in November one of its limbs broke my gutter. I have asked the manager twice by phone and nothing has happened. I'm Ana Reyes, 12 Elm Street, Oak Hollow HOA.",
  pickNote: "Only for a tree or its roots that threaten or damage the person's home or lot. Wanting to remove or plant a tree on the person's own lot goes to the approval tool; general landscaping upkeep goes to the repair tool.",
  audience: "owner",
  card: { group: "repairs", button: "Put the tree on record", text: "A dead or leaning tree on common land or next door, and nobody acts? Put the board on written notice and ask for an arborist inspection by a date." },
  steps: [
    { title: "Written notice matters", text: "If the tree falls, what the association knew beforehand matters a great deal. This letter is that notice, with a date." },
    { title: "Ask for an arborist", text: "The letter asks for a qualified inspection by a date, the result, who is responsible for the tree, and what will be done." },
    { title: "Keep photos", text: "Take dated photos now and after storms. The letter cites no law." },
  ],
  recipient: "Board and manager emails",
  fields: [
    { key: "where", kind: "choice", label: "Where is the tree?", about: "common if on the common area; neighbor if on a neighbor's lot; unsure if the person does not know whose land it is on", options: choicesOf(TREE_WHERE as Record<string, string>) },
    { key: "what", kind: "text", long: true, label: "What you see (e.g. a dead oak leaning toward my roof)", about: "what is wrong with the tree, short", required: true, ask: "What is wrong with the tree?" },
    { key: "damage", kind: "text", label: "Damage so far (optional)", about: "damage the tree has already caused, if said" },
    ...SIGN,
  ],
  subject: "Written notice: a hazardous tree",
  letter: (a) => treeHazardLetter({ ...a, where: typeof a.where === "string" ? a.where : "" }),
};
