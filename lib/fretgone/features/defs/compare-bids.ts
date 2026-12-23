import { boardBidNote, sameQuestionsLetter } from "@/workers/gmail/compare-bids.mjs";
import { type FeatureManifest, SIGN, texts } from "../types";

// 董事会这一侧：几份报价各做各的，没法比（2026-12-23，r/HOA jgzp9m 换电梯；同类 1xj6r74 铺路、17fkjmn、1qh5jk5、1k6z6b0）。
// 原来只能给自己的董事会写一份提案，真正要回答问题的投标人没人去问。
// 给每家发同一份问题；另一份给其他董事，定下不单独谈价、说明关系、开会投票记理由。不引法条：各州对投标的要求没有逐州查，步骤里只提醒看章程。
export const compareBids: FeatureManifest = {
  id: "compare-bids",
  title: "You are on the board: get bids you can compare",
  what: "The bids for a roof, elevator, paving or other big job each price different work. Send every bidder the same questions, so that the price, what is left out, the most it could grow, the days of work and the warranty line up. A second note gets the other directors to agree on one process: no side deals, ties disclosed, a recorded vote.",
  example: "I'm Jo Lind, president of a 24-unit condo building, Pine Court. We need to modernize our only elevator and have three bids from $70,000 to $88,000 that don't cover the same work. One bidder says the others left out electrical backup items the code requires. A former director wants us to pay a consultant $600 to compare them.",
  pickNote: "For a director or manager choosing a contractor or vendor: bids that differ, whether to hire a consultant, a director pushing one company. It writes to the bidders, so prefer it to board-proposal when the open question is what each bid covers. An owner who wants to see the board's bids: project-oversight. Insurance for the association: shop-insurance. Choosing a management company: board-manager (considering). Paying for the work: special-assessment-vote.",
  audience: "board",
  card: { group: "board", button: "Compare the bids", text: "Three bids, three different jobs? Send every bidder the same questions, and get the other directors to agree on how you will choose." },
  steps: [
    { title: "Agree with the other directors first", text: "Send them the second note. If your documents or state law set a number of bids, a spending limit or an owners' vote, that comes first." },
    { title: "Send every bidder the same letter on the same day", text: "Send it to each one separately, so that no bidder sees who else is bidding. Do not pass one company's bid to another." },
    { title: "Check the code claims with someone who sells nothing", text: "When one bidder says the others left out something the code requires, ask the city or state inspector who will approve the work. That call is usually free." },
    { title: "Read your current contract", text: "If a company already maintains the equipment, look for the end date, the notice period, the cost of leaving early and whether another company may do this work." },
    { title: "Plan for the people it affects", text: "Tell residents the dates early. If an elevator, ramp or entrance will be closed, ask now who cannot manage without it and what they need." },
    { title: "Vote, and write down why", text: "The lowest price is not always the best bid, but the minutes should say why you chose the one you did. Then sign a contract that includes the bidder's answers." },
  ],
  recipient: "Each bidder, separately",
  fields: [
    { key: "work", kind: "text", label: "The work (e.g. the modernization of our only elevator)", about: "the work the board is hiring for, as a short noun phrase that fits after 'a contractor for'", required: true, ask: "What work are the bids for?" },
    { key: "items", kind: "text", long: true, label: "What some bids include and others may not (e.g. a cab fan, new oil, electrical backup items)", about: "parts of the work that some bids include and others do not or may have left out, as a plain list, only what the person said; name no bidder" },
    { key: "outage", kind: "text", label: "What residents lose during the work (e.g. residents will have no elevator)", about: "what residents will be without during the work, as a clause that follows 'During the work,', if said" },
    { key: "bidders", kind: "text", exact: true, label: "The bidders (only your board sees this)", about: "the names of the bidders, exactly as said" },
    { key: "review", kind: "text", label: "A paid review someone proposed (e.g. the $600 consultant review)", about: "a consultant or paid review of the bids that someone proposed, as a short noun phrase starting with 'the', if said" },
    ...SIGN.filter((f) => f.key !== "home"),
    { key: "role", kind: "text", label: "Your role (e.g. President)", about: "the sender's role on the board or as manager, if said" },
  ],
  subject: "Your bid: the same questions for every bidder",
  noAsks: true,
  watch: false,
  second: (a) => ({ title: "To the other directors: how we choose", recipient: "The other directors and the manager", subject: "Comparing the bids before we vote", body: boardBidNote(texts(a, "work", "bidders", "review", "hoaName", "name", "role")), watch: false }),
  letter: (a) => sameQuestionsLetter(texts(a, "work", "items", "outage", "hoaName", "name", "role")),
};
