import { authorityRequestLetter } from "@/workers/gmail/authority-request.mjs";
import { checks, SIGN, type FeatureManifest } from "../types";

// 这个 HOA 凭什么管我、我必须加入付费吗（2026-12-17，覆盖地图缺口约 270 帖）。没有后台流程，不引法条：只要求书面出示权力来源，并请求出示前不记录留置权。业主从自己的邮箱发出。
export const authorityRequest: FeatureManifest = {
  id: "authority-request",
  title: "Is this HOA even valid? Do you have to pay?",
  what: "Never agreed to an HOA, it started after you bought, or you want to know whether your home can leave it: ask in writing for the recorded document that gives it power over your home and the provision for your assessment, for the provision on withdrawing a lot if you ask about leaving, and for it to hold off on liens and collections until it answers.",
  example: "My deed and closing papers from when I bought on February 14, 2024 never mentioned any homeowners association, but the Willow Bend HOA started in September 2024 and is demanding $860 from me in Arkansas. I want the recorded document giving them power over my home and the provision for this assessment, and I want them to hold off on liens and collections until they answer. I'm Cole Patterson at 2271 Fox Run Road, Willow Bend HOA.",
  pickNote: "For one owner asking whether the HOA has power over their home, whether they must join or pay, or whether their own home can leave it. When several owners want to dissolve or change the whole association together, use the owners-together tool.",
  audience: "owner",
  card: { group: "money", button: "Ask them to prove it", text: "Never agreed to an HOA, or the association started after you bought? Ask in writing for the recorded document that gives it power over your home, and for them to hold off on liens and collections until they show it." },
  steps: [
    { title: "Ask them to show their authority", text: "An association can only charge what a recorded document gives it the right to charge. The letter asks for that document, the one that puts your home inside the association, and the provision that sets your assessment." },
    { title: "Ask them to hold off", text: "The letter asks them not to record a lien or send your account to collection until they answer, and treats the amount as disputed." },
    { title: "Check before you decide", text: "What they send tells you whether the association is real. This letter does not say you owe nothing or that you can stop paying." },
  ],
  recipient: "Board and manager emails",
  fields: [
    { key: "noDeed", kind: "check", label: "My deed and closing papers never mentioned the association.", about: "true if the person says their deed or closing papers never mentioned the association" },
    { key: "newlyFormed", kind: "check", label: "The association started after I bought my home.", about: "true if the association started after the person bought" },
    { key: "leave", kind: "check", label: "I want to know whether my home can leave the association.", about: "true if the person wants to leave the HOA, withdraw or de-annex their lot, or asks whether there is a way out" },
    { key: "amount", kind: "text", exact: true, label: "The amount they ask for (a number, e.g. 1250)", about: "the amount the HOA asks for, a plain number" },
    ...SIGN,
  ],
  subject: "Request: the association's authority over my home",
  letter: (a) => authorityRequestLetter({ ...a, ...checks(a, "noDeed", "newlyFormed", "leave") }),
};
