import { projectOversightLetter, PROJECT_ASKS } from "@/workers/gmail/project-oversight.mjs";
import { choicesOf, lists, SIGN, type FeatureManifest } from "../types";

// 协会要做大工程：先看合同、报价、承包商资质和付款（2026-12-17，语义聚类约 250 个帖子）。没有后台流程、不引法条：只要求开发商书面说明移交的安排，并索要业主有权看的基本文件；业主从自己的邮箱发。
export const projectOversight: FeatureManifest = {
  id: "project-oversight",
  title: "The HOA is starting a big project and owners will pay",
  what: "A roof, a facade, a pipe replacement and a big bill coming: ask the board in writing for the contract and scope, the bids, the contractor's license and insurance, the engineer's report and the payment schedule, and for a meeting before work starts.",
  example: "The board of Stonegate Village HOA in Texas plans to replace the roofs on all 36 units this fall, and we were told each owner will be billed about $4,800. I want the contract, the bids, the contractor's license and insurance, the engineer's report and the payment schedule before any work starts, plus a meeting with owners. My name is Tom Kessler, 219 Stonegate Circle, Stonegate Village HOA.",
  // 2026-12-21 线上实测：业主两次要屋顶合同没人理，AI 却用了这封，信里变成“协会正计划换屋顶”，两次没回的事也丢了。
  pickNote: "Only for a big project that is still ahead, when they want its papers and a meeting. For one contract or other record, above all one they already asked for, use records.",
  audience: "owner",
  card: { group: "money", button: "Ask to see the project", text: "A roof, a facade, a pipe replacement and a big bill coming? Ask the board in writing for the contract and scope, the bids, the contractor's license and insurance, the engineer's report and the payment schedule, and for a meeting before the work starts. It cites no law." },
  steps: [
    { title: "Ask to see the basics before you pay", text: "The letter asks for the signed contract and scope, the bids and why this contractor was chosen, the license and insurance, the engineer's report, and the payment schedule with lien waivers. Tick only what you want, or leave all unticked for everything." },
    { title: "Ask for a meeting before the work or the bill", text: "It asks the board to explain the project, the cost and any special assessment at a board meeting and to let owners ask questions first. It cites no law and accuses no one." },
    { title: "Do it together", text: "Several owners asking carries more weight: invite your neighbors with the \"Do it together\" card." },
  ],
  recipient: "Board and manager emails",
  fields: [
    { key: "asks", kind: "choices", label: "Documents to ask for (none ticked means all of them)", about: "which documents the person wants; leave out for all", options: choicesOf(PROJECT_ASKS as Record<string, string>) },
    { key: "project", kind: "text", label: "The project (e.g. roof replacement)", about: "what the project is, short, in the person's words", required: true, ask: "What is the project (for example a roof replacement)?" },
    { key: "cost", kind: "text", label: "The cost you were told (e.g. $900,000)", about: "the cost the person was told, if said" },
    ...SIGN,
  ],
  subject: "Request: the project documents and a meeting before work starts",
  letter: (a) => projectOversightLetter({ ...a, ...lists(a, "asks") }),
};
