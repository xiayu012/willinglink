import { TREE_WHERE, treeHazardLetter, treeRoadFireLetter } from "@/workers/gmail/home-rules.mjs";
import { choicesOf, SIGN, type FeatureManifest } from "../types";

// 公共地或邻居的树威胁我家（2026-12-18，车轮先碾后做）。书面通知是关键：出事后责任往往取决于协会事先知不知道。没有后台流程，不引法条。
export const treeHazard: FeatureManifest = {
  id: "tree-hazard",
  title: "A tree threatens your home",
  what: "A dead, leaning or overgrown tree, or its roots, on the common area or a neighboring lot threatens your home, driveway or pipes and the HOA does nothing: put the board on written notice, ask for an arborist inspection by a date, who is responsible, and what will be done. Or branches hang low over a community road or hide a street sign: ask the board for a measured clear height, and ask the fire department what height its trucks need.",
  example: "There is a dead oak on the HOA common area leaning toward my roof, and in November one of its limbs broke my gutter. I have asked the manager twice by phone and nothing has happened. I'm Ana Reyes, 12 Elm Street, Oak Hollow HOA.",
  pickNote: "Only for a tree or its roots that threaten or damage the person's home or lot, or (where: road) for branches over a road, walkway or street sign in the community; a director can send that too. Wanting to remove or plant a tree on the person's own lot goes to the approval tool; general landscaping upkeep goes to the repair tool.",
  audience: "owner",
  card: { group: "repairs", button: "Put the tree on record", text: "A dead or leaning tree on common land or next door, and nobody acts? Put the board on written notice and ask for an arborist inspection by a date." },
  steps: (a) => a.where === "road" ? [
    { title: "Photograph and measure", text: "Take dated photos with something of known height under the lowest branch, such as a parked van. If a branch is broken or already blocks the road, call the city or the fire department's non-emergency number today." },
    { title: "Ask the fire department for a number", text: "How low is too low is their call, not the board's or a neighbor's. Send them the second letter with the photos. If the street is public, the city or county may trim it or tell the owner to." },
    { title: "Let the manager give the order", text: "Crews take direction from whoever hired them. Get the height into the work order instead of telling the crew on the street, even if you are a director." },
    { title: "Measure again when they finish", text: "If it is still too low, send one photo and the number to the board and the manager. That makes it unfinished work under the order. If nothing happens, ask the fire department to write to the association itself." },
  ] : [
    { title: "Written notice matters", text: "If the tree falls, what the association knew beforehand matters a great deal. This letter is that notice, with a date." },
    { title: "Ask for an arborist", text: "The letter asks for a qualified inspection by a date, the result, who is responsible for the tree, and what will be done." },
    { title: "Keep photos", text: "Take dated photos now and after storms. The letter cites no law." },
  ],
  recipient: "Board and manager emails",
  fields: [
    { key: "where", kind: "choice", label: "Where is the tree?", about: "road if branches hang over a community road or walkway or hide a street sign; common if on the common area; neighbor if on a neighbor's lot; unsure if the person does not know whose land it is on", options: choicesOf(TREE_WHERE as Record<string, string>) },
    { key: "what", kind: "text", long: true, label: "What you see (e.g. a dead oak leaning toward my roof)", about: "what is wrong with the tree, short", required: true, ask: "What is wrong with the tree?" },
    { key: "damage", kind: "text", label: "Damage so far (optional)", about: "damage the tree has already caused, if said" },
    ...SIGN,
  ],
  subject: (a) => a.where === "road" ? "Tree branches over the road: a measured height, please" : "Written notice: a hazardous tree",
  second: (a) => a.where === "road" ? { title: "To the local fire department", recipient: "Your city or county fire marshal or fire prevention office", subject: "What clear height do your trucks need under these trees?", body: treeRoadFireLetter(a), watch: false } : null,
  letter: (a) => treeHazardLetter({ ...a, where: typeof a.where === "string" ? a.where : "" }),
};
