import { towNoticeLetter } from "@/workers/gmail/tow-notice.mjs";
import { STATE } from "../common";
import { checks, SIGN, type FeatureManifest } from "../types";

// HOA 把我的车拖走了（2026-12-16，覆盖地图缺口：拖车和停车权利）。没有后台流程：业主从自己的邮箱发给董事会和物业。加州多一段读过原文的 Vehicle Code §22658；其他州只要书面理由、依据的标牌和通知、拖车公司和授权。
export const towNotice: FeatureManifest = {
  id: "tow-notice",
  title: "The HOA towed your car",
  what: "Towed from the lot or threatened with it: ask in writing for the reason, the sign or notice relied on, the towing company and the authorization; California owners get the statute that sets the conditions.",
  example: "On July 12, 2025, at about 7:40 am, my silver Honda was towed from my assigned space at Spruce Hollow in Alaska, and I paid Northline Towing $285 in cash to get it back. There was no sign warning about towing in that lot, and I never got a violation notice before the tow. My name is Jenna Whitaker, 22 Spruce Hollow Loop, Spruce Hollow Homeowners Association.",
  audience: "owner",
  card: { group: "money", button: "The HOA towed my car", text: "Towed from the lot or threatened with it? Ask in writing for the reason, the sign or notice relied on, the towing company and the authorization. In California the law sets strict conditions and double charges when they were not met, and we cite it." },
  steps: (a) => {
    const state = a.state;
    const ca = state === "California";
    return [
      { title: "Ask for the reason in writing", text: "The reason for the tow, the sign or notice the association relied on, the towing company and the authorization." },
      { title: ca ? "California sets strict conditions" : state === "Florida" ? "Florida sets strict conditions" : state === "Texas" ? "Texas sets conditions for towing" : "Keep your evidence", text: ca ? "An association may tow only with a sign of the required size at every entrance, or after a 96-hour violation notice, or for an inoperable vehicle after 24 hours. If it did not comply, it owes double the towing and storage charges. We cite it." : state === "Texas" ? "Texas requires compliant signs, notice, and written verification to the towing company, where its parking law applies. We cite it." : state === "Florida" ? "A tow must follow Florida's notice, police report, fee and receipt rules. We cite them." : "Photograph the signs and the spot today, and keep your receipts." },
    ];
  },
  recipient: "Board, manager and towing company emails",
  fields: [
    STATE,
    { key: "noSign", kind: "check", label: "There was no sign at the entrance warning of towing.", about: "true only if the person says there was no sign warning of towing" },
    { key: "noNotice", kind: "check", label: "I never received a notice of a parking violation before the tow.", about: "true only if the person says they got no violation notice before the tow" },
    { key: "when", kind: "text", label: "When it was towed (e.g. December 10)", about: "when the car was towed" },
    { key: "where", kind: "text", label: "Where it was parked (e.g. the visitor lot)", about: "where it was parked" },
    { key: "company", kind: "text", exact: true, label: "The towing company, if you know it", about: "the towing company" },
    { key: "amount", kind: "text", exact: true, label: "What you paid to get it back (e.g. $480)", about: "what the owner paid to get the car back, with currency sign" },
    ...SIGN,
  ],
  subject: "Request: the basis for towing my vehicle",
  letter: (a) => towNoticeLetter({ ...a, ...checks(a, "noSign", "noNotice") }),
};
