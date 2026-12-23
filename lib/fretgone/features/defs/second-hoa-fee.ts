import { closingLetter, secondHoaLetter } from "@/workers/gmail/second-hoa-fee.mjs";
import { type Answers, type FeatureManifest, SIGN, texts } from "../types";

// 过户后才冒出来的第二个协会和它的费用（2026-12-23 读帖 1pp8jm1，同类 1x12jud、1644274、1fchqho）。几边的道理和没引的法见 second-hoa-fee.mjs。
// 一次性的摊派、买之前就有的贷款走 bought-before-assessment；这里是一直要交的会费。
const facts = (a: Answers) => texts(a, "fee", "told", "closingDate", "how", "hoaName", "home", "name");

export const secondHoaFee: FeatureManifest = {
  id: "second-hoa-fee",
  title: "An HOA nobody told you about when you bought",
  what: "After closing, a second association or an HOA fee turned up that the seller, the agents and the title company never mentioned. One letter asks all of them where the mistake happened, has the closing company report it to its insurer, and asks what each will do about the cost. A second letter asks the association to prove the home is in it and what the fee covers.",
  example: "We closed on a house in Florida in September. We were told the HOA fee was $100 a month, and that is what the closing papers say. A few days later the title company emailed that she forgot to tell us about a second HOA that charges $1,200 a month. I called them and never heard back. Do we have any recourse?",
  pickNote: "For a buyer who learned after closing that a second association exists or that the regular fee is much higher than what they were told. For a one time special assessment or loan from before the purchase, use bought-before-assessment. For someone who has not closed yet, use before-you-buy.",
  audience: "owner",
  card: { group: "money", button: "Ask who left out the fee", text: "A second HOA or a far higher fee turned up after you closed? Ask the closing company, the seller and the agents together, and make the association show the fee is real." },
  steps: [
    { title: "Read your title papers first", text: "Look for a second declaration of covenants in the title commitment or policy. If it is listed there, the others may say you could have seen it. If it is not, that points to the title search. Check too whether the amount is per month, quarter or year." },
    { title: "Send both letters the same day", text: "Attach any email where someone admits it was missed. Asking everyone at once means nobody can point at a person you have not asked." },
    { title: "Do not skip the fee", text: "If the home is in that association, the fee goes with the home, whoever made the mistake. Unpaid fees can become a lien. Pay what its papers show you owe, and keep the receipts: they are what you ask to get back." },
    { title: "Talk to a real estate lawyer now, not later", text: "Whether you can undo the sale or claim the cost has deadlines, and waiting can weaken it. Bring the purchase contract, the title papers and the email. Ask whether the contract requires mediation first." },
    { title: "If the closing company or an agent stays silent", text: "Both hold state licenses. The office that issued the license takes written complaints for free. Attach your letter." },
  ],
  recipient: "The closing company, the seller's agent and your agent (ask the agent to forward it to the seller)",
  fields: [
    { key: "fee", kind: "text", label: "The fee you were not told about (e.g. $1,200 a month)", about: "the undisclosed fee, with how often it is charged, as said", required: true, ask: "How much is the fee you were not told about, and is it monthly, quarterly or yearly?" },
    { key: "told", kind: "text", label: "What you were told before closing (e.g. $100 a month to one association)", about: "the fee and association they were told about before closing, as a short phrase" },
    { key: "closingDate", kind: "text", exact: true, label: "Closing date (e.g. September 12, 2026)", about: "the date the purchase closed, as said" },
    { key: "how", kind: "text", long: true, label: "How you found out, in a sentence (e.g. The title company emailed me that it forgot to mention it)", about: "how they learned of the fee and anything the title company, seller or agent admitted, in one full sentence" },
    ...SIGN.map((f) => (f.key === "hoaName" ? { ...f, label: "Name of the association you were not told about", about: "name of the second association, the one they were not told about, if said" } : f)),
  ],
  subject: "Association fee left out of my closing",
  second: (a) => ({ title: "To the second association: show me the fee", recipient: "The second association's board or manager", subject: "New owner: please show what I owe and why", body: secondHoaLetter(facts(a)), watch: false }),
  letter: (a) => closingLetter(facts(a)),
};
