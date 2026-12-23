import { towCardDispute, towCourt, towNoticeLetter, towReport } from "@/workers/gmail/tow-notice.mjs";
import { STATE } from "../common";
import { checks, SIGN, type FeatureManifest } from "../types";

// HOA 把我的车拖走了（2026-12-16，覆盖地图缺口：拖车和停车权利）。没有后台流程：业主从自己的邮箱发给董事会和物业。加州多一段读过原文的 Vehicle Code §22658；其他州只要书面理由、依据的标牌和通知、拖车公司和授权。
export const towNotice: FeatureManifest = {
  id: "tow-notice",
  title: "The HOA towed your car",
  what: "Towed, or charged to get the car back: the papers you can file without the towing company's cooperation (a police or city attorney report, a card dispute, a tow hearing or small claims statement), or a letter to the HOA.",
  example: "On July 12, 2025, at about 7:40 am, my silver Honda was towed from my assigned space at Spruce Hollow in Alaska, and I paid Northline Towing $285 in cash to get it back. There was no sign warning about towing in that lot, and I never got a violation notice before the tow. My name is Jenna Whitaker, 22 Spruce Hollow Loop, Spruce Hollow Homeowners Association.",
  audience: "owner",
  card: { group: "money", button: "The HOA towed my car", text: "Towed and charged? The towing company may never answer. File a report, dispute the card charge, or take it to court: we write the papers from your facts." },
  steps: (a) => {
    const state = a.state;
    return [
      { title: "Put them on notice with the consequences", text: "The letter says what you will file next and what the law lets you recover. If they do not answer, the filing is ready on this page: a court filing, a report, or a card dispute." },
      {
        title: state === "Texas" ? "Texas: ask for a tow hearing within 14 days" : state === "California" ? "California: up to four times the charges" : state === "Florida" ? "Florida: the person who towed improperly pays" : "Keep your evidence",
        text: state === "Texas"
          ? "A justice court holds the hearing and notifies the towing company and the parking owner itself. The request is due before the 14th day after the tow, not counting weekends and holidays; if you were not told of this right, that deadline does not apply."
          : state === "California"
            ? "A tow without the required sign, authorization or police notice can cost the towing company or the association several times the charges. Ask small claims, and report it."
            : state === "Florida"
              ? "An improper removal makes them liable for towing, storage, damages, attorney's fees and court costs, and some violations are crimes."
              : "Photograph every entrance and the spot today, and keep the receipt and the call log.",
      },
    ];
  },
  recipient: "Where to send it (leave empty if you file it in person or online)",
  fields: [
    STATE,
    { key: "path", kind: "choice", label: "What do you want to file?", about: "letter unless the person asks otherwise; report if they want to report it; card if they paid by card and want the money back through the card; court if they want a hearing or small claims; letter to write to the association and towing company, stating what comes next", options: [{ id: "letter", label: "A letter to the HOA and towing company (says what comes next)" }, { id: "court", label: "A court filing (tow hearing or small claims)" }, { id: "report", label: "A report to police or the city attorney" }, { id: "card", label: "A dispute with my card company" }] },
    { key: "noAuth", kind: "check", label: "They did not show me the written authorization before I paid.", about: "true only if the person says they were not shown any written authorization" },
    { key: "nobodyThere", kind: "check", label: "Nobody from the HOA was there when it was towed.", about: "true only if the person says no one from the association was present" },
    { key: "notReleased", kind: "check", label: "I asked while the car was still there and they would not release it.", about: "true only if the person says they asked before it left and were refused" },
    { key: "noSign", kind: "check", label: "There was no sign at the entrance warning of towing.", about: "true only if the person says there was no sign warning of towing" },
    { key: "noNotice", kind: "check", label: "I never received a notice of a parking violation before the tow.", about: "true only if the person says they got no violation notice before the tow" },
    { key: "whose", kind: "text", label: "Whose vehicle, if it is not yours (e.g. my late mother's car)", about: "Whose vehicle, if it is not yours (e.g. my late mother's car)" },
    { key: "when", kind: "text", label: "When it was towed (e.g. December 10)", about: "when the car was towed" },
    { key: "where", kind: "text", label: "Where it was parked (e.g. the visitor lot)", about: "where it was parked" },
    { key: "company", kind: "text", exact: true, label: "The towing company, if you know it", about: "the towing company" },
    { key: "amount", kind: "text", exact: true, label: "What you paid to get it back (e.g. $480)", about: "what the owner paid to get the car back, with currency sign" },
    { key: "storage", kind: "text", label: "Where the car was stored (name and address)", about: "the storage lot", when: (a) => a.path === "court" },
    { key: "companyAddress", kind: "text", exact: true, label: "Towing company address and phone", about: "towing company address", when: (a) => a.path === "court" },
    { key: "phone", kind: "text", exact: true, label: "Your phone number", about: "the sender's phone", when: (a) => a.path === "court" || a.path === "report" },
    ...SIGN,
  ],
  defaults: { path: "letter" },
  subject: (a) => (a.path === "card" ? "Disputed charge: towing" : a.path === "court" ? "Tow hearing or claim" : a.path === "letter" ? "Request: the basis for towing my vehicle" : "Report: tow from private property"),
  // 交给警察、发卡行、法院的东西不需要我们盯回信。
  watch: (a) => a.path === "letter",
  letter: (a) => {
    const d = { ...a, ...checks(a, "noSign", "noNotice", "noAuth", "nobodyThere", "notReleased") };
    return a.path === "card" ? towCardDispute(d) : a.path === "court" ? towCourt(d) : a.path === "letter" ? towNoticeLetter(d) : towReport(d);
  },
};
