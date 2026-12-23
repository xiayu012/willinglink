import { PAY, repairInsurerNote, twoHomeRepairLetter } from "@/workers/gmail/two-home-repair.mjs";
import { choicesOf, SIGN, texts, type FeatureManifest } from "../types";

// 只有两三户的协会，另一户不肯点头修公共部分（2026-12-23，r/HOA u5wjg9）。没有董事会可写，信直接给另一户，后面带一张两边签的纸。
// 业主从自己的邮箱发；第二封问协会的保险代理。大一点的小区请董事会修，用 repair。
export const twoHomeRepair: FeatureManifest = {
  id: "two-home-repair",
  title: "Agree on a repair when there are only two or three homes",
  what: "A tiny association where the other owner will not agree to fix something you share, such as a door, the roof or the stairs: a letter with the price, who pays and four clear answers to pick from, a one-page agreement for both to sign, and a question to the association's insurance agent.",
  example: "We are a two-unit condo. The door from our shared garage to the back yard is rotting and does not close, someone tried to break in through it, and the paint has lead in it. The new door costs $2,000. Our CC&Rs say both units must approve a repair over $500. I offered to pay all of it, and the neighbors just say they would rather wait. I'm Dana Li, Unit 1.",
  pickNote: "Only when the association has two to about four homes and another owner blocks or ignores a needed repair to a shared part. There is no separate board to write to, so do not use repair. A leak from the neighbor's own unit is neighbor-leak.",
  audience: "owner",
  card: { group: "money", button: "Get the other owner to agree", text: "Only two or three homes, and the other owner will not say yes to a repair you share? Send one clear offer with the price, who pays and a page you both sign." },
  steps: [
    { title: "Send the offer", text: "Attach photos and the written price. The other owner picks one of four answers, so waiting without a reason is not one of them." },
    { title: "Sign the page and book the work", text: "The agreement is under the letter. Do not start before both have signed if your documents need both votes." },
    { title: "Ask the insurance agent", text: "The second letter asks whether leaving it broken could affect the coverage. Share the answer with the other owner. It helps both of you decide." },
    { title: "Still no? Mediation", text: "A neutral mediator is quicker and cheaper than a lawsuit, and your documents may ask for it first. If there is a danger now, such as a door that does not lock or lead paint near a child, make it safe today and keep the receipts and photos." },
  ],
  recipient: "The other owner's email",
  fields: [
    { key: "what", kind: "text", label: "What needs repair (e.g. the door from the garage to the back yard)", about: "the shared part that needs repair, as a short noun phrase", required: true, ask: "What needs to be repaired?" },
    { key: "problem", kind: "text", long: true, label: "What is wrong with it (e.g. it does not close, and the wood is rotting)", about: "what is wrong and any danger, as a clause that fits after a colon; only what the person said" },
    { key: "cost", kind: "text", label: "The price you were given (e.g. $2,000)", about: "the amount of the estimate, if said" },
    { key: "contractor", kind: "text", exact: true, label: "The contractor, if you have one", about: "the contractor's name, if said" },
    { key: "pay", kind: "choice", label: "Who pays?", about: "mine if the person offers to pay all of it; advance if they would pay now and be paid back later; otherwise split", options: choicesOf(PAY as Record<string, string>) },
    { key: "approval", kind: "text", long: true, label: "What your documents say about approving it (e.g. both units must approve a repair over $500)", about: "what the governing documents say about who must approve or keep up shared parts, if said" },
    { key: "asked", kind: "text", label: "When you last asked (e.g. March 3)", about: "the date the person last asked the other owner, if said" },
    { key: "interim", kind: "text", more: true, label: "What you want to do until then, at your own cost (e.g. add a second lock)", about: "a temporary safety step the person wants to take, starting with a verb, if said" },
    { key: "neighbor", kind: "text", exact: true, label: "The other owner's name", about: "the other owner's name, if said" },
    ...SIGN,
  ],
  subject: "Our shared repair: a price and a plan",
  letter: (a) => twoHomeRepairLetter(texts(a, "what", "problem", "cost", "contractor", "pay", "approval", "asked", "interim", "neighbor", "hoaName", "name", "home")),
  second: (a) => ({ title: "To the association's insurance agent", recipient: "Insurance agent's email", subject: "A question about a shared repair", body: repairInsurerNote(texts(a, "what", "problem", "hoaName", "name", "home")), watch: false }),
};
