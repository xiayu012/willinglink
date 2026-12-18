import { authorityRequestLetter } from "@/workers/gmail/authority-request.mjs";
import { checks, SIGN, type FeatureManifest } from "../types";

// 这个 HOA 凭什么管我、我必须加入付费吗（2026-12-17，覆盖地图缺口约 270 帖）。没有后台流程，不引法条：只要求书面出示权力来源，并请求出示前不记录留置权。业主从自己的邮箱发出。
export const authorityRequest: FeatureManifest = {
  id: "authority-request",
  title: "Is this HOA even valid? Do you have to pay?",
  what: "Never agreed to an HOA, or it started after you bought: ask in writing for the recorded document that gives it power over your home and the provision for your assessment, and for it to hold off on liens and collections until it answers.",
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
    { key: "amount", kind: "text", exact: true, label: "The amount they ask for (a number, e.g. 1250)", about: "the amount the HOA asks for, a plain number" },
    ...SIGN,
  ],
  subject: "Request: the association's authority over my home",
  letter: (a) => authorityRequestLetter({ ...a, ...checks(a, "noDeed", "newlyFormed") }),
};
