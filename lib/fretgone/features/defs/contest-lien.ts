import { CONTEST_STATES, lienBlanks, lienNotice, lienRule } from "@/workers/gmail/contest-lien.mjs";
import { type Answers, texts, type FeatureManifest } from "../types";

const facts = (a: Answers) => ({ ...texts(a, "state", "county", "hoaName", "hoaAddress", "filedOn", "book", "page", "instrument", "name", "home"), condo: a.condo === true });

// 协会登记了留置权、业主认为不对：填好法定通知，说清怎么登记或寄出，之后按送达日期跟到底（2026-12-23）。
// 第一步先说代价再说做法：这份通知可能招来起诉。只剩一小笔自己也认的钱时，付清拿解除证明更省，所以把它写在最前面。
// 金额对不对是另一封信（account-dispute），这里不替他论证，通知里也不加法条格式以外的话。
export const contestLien: FeatureManifest = {
  id: "contest-lien",
  title: "Contest a lien the HOA recorded on your home",
  what: "The association already recorded a lien on the home and the owner disputes it. Prepares the statutory notice that makes the association sue within a set time or lose the lien (Florida: 90 days; Indiana: one year, or 30 days for a condominium), explains how to record or mail it, and follows the deadline to the end.",
  example: "I'm Dana Holt, 12 Sandpiper Way, Tampa, Hillsborough County, Florida, in the Sandpiper Cove HOA. I paid the full $152.90 their website showed in June, and on July 29, 2026 they still recorded a lien, Official Records Book 1234, Page 567, over a $40 collection fee that was never on the screen.",
  states: CONTEST_STATES,
  pickNote: "Only after a lien was recorded, not for a warning that one may come (account-dispute). Offer account-dispute with it, so the board also gets the dispute about the amount in writing. If they already have court papers, the notice is too late: account-dispute with the lawsuit box and a lawyer.",
  audience: "owner",
  card: { group: "money", button: "Contest the lien", text: "The HOA recorded a lien you do not agree with? In Florida and Indiana one notice makes it sue within a set time or lose the lien. We prepare it and watch the deadline." },
  steps: (a) => {
    const florida = a.state !== "Indiana";
    const condo = a.condo === true;
    const span = lienRule(florida ? "Florida" : "Indiana", condo)?.span ?? "";
    return [
      {
        title: "Decide first: this can bring a lawsuit",
        text: `The notice makes the association choose: sue within ${span} or lose the lien. It does not erase what you owe, and the association can still ask a court for the money. ${florida ? "If it sues and wins, it can recover its reasonable attorney's fees from you." : "Check whether your documents make you pay its attorney's fees if it wins."}${florida && condo ? " For a condominium, recording the notice also counts as the 45-day warning the association normally has to send you before it forecloses. A condominium lien also ends by itself one year after it was recorded if no suit is filed." : ""}${!florida && !condo ? " It also lets the association sue sooner than the usual 90 days after recording." : ""} If all that is left is a small amount you accept, paying it in full and getting the lien released costs less than a lawsuit.`,
      },
      { title: "Dispute the amount in writing too", text: "Send the board our bill dispute letter the same day. It asks for every charge and payment, so you know what the lien is really about, and it may settle the matter without a court." },
      ...(florida
        ? [
            { title: "Sign it and record it with the county", text: "Copy the date, book and page from the recorded lien. Take the signed notice to the clerk of the circuit court in the county where the home is (the official records office). Ask first about the fee, the page format and whether they want a notary. The clerk, not you, then mails it to the association by certified mail and writes the mailing date on it." },
          ]
        : [
            { title: "Sign it and mail it certified", text: "Send it by certified mail with a return receipt to the association's address exactly as printed on the recorded lien. Keep a copy and the green return card: you need both later." },
            ...(condo ? [{ title: "For a condominium, check with a lawyer first", text: "The 30 days comes from reading two Indiana laws together: condominium liens are foreclosed under the mechanics' lien laws, and those give 30 days. We found no court decision that confirms it." }] : []),
          ]),
      { title: "Give us the date and we watch the deadline", text: florida ? "When you get the notice back with the clerk's mailing date, enter it below. We write to you before the 90 days end and right after." : "When the return card comes back, enter the day the association received it below. We write to you before the time ends and right after." },
      { title: "If they do not sue", text: florida ? "The lien is void. We send you the letter that asks the association to record a release, so a buyer or lender does not trip over it." : "The lien is void. We send you the affidavit you sign and record with the county recorder, which releases the home from the lien." },
    ];
  },
  block: "lien-deadline",
  recipient: "Board and manager emails (a copy; email alone does not count)",
  // 佛州由书记官寄，用不着他自己寄挂号信。
  paper: (a) => a.state === "Indiana",
  watch: false,
  fields: [
    { key: "state", kind: "state", label: "Select your state", about: "US state of the home, full name", states: CONTEST_STATES, required: true, ask: "Which state is the home in?" },
    { key: "condo", kind: "check", label: "This is a condominium", about: "the home is a condominium unit" },
    { key: "filedOn", kind: "text", exact: true, label: "Date the lien was recorded", about: "the date the association's lien was recorded, as printed on it", required: true, ask: "What does the recorded lien show: the date, the county, and the book and page or instrument number?" },
    { key: "county", kind: "text", exact: true, label: "County", about: "the county where the lien was recorded" },
    { key: "book", kind: "text", exact: true, label: "Book number", about: "Official Records Book number on the recorded lien" },
    { key: "page", kind: "text", exact: true, label: "Page number", about: "page number on the recorded lien" },
    { key: "instrument", kind: "text", exact: true, label: "Instrument number, if it shows one", about: "instrument or document number on the recorded lien" },
    { key: "hoaName", kind: "text", exact: true, label: "Association's name, as printed on the lien", about: "name of the association as on the recorded lien" },
    { key: "hoaAddress", kind: "text", exact: true, label: "Association's address, as printed on the lien", about: "the association's mailing address as on the recorded lien" },
    { key: "name", kind: "text", exact: true, label: "Your name", about: "the owner's name" },
    { key: "home", kind: "text", exact: true, label: "Your address or unit", about: "the owner's street address or unit" },
  ],
  note: (a) => {
    const blank = lienBlanks(facts(a));
    return blank.length ? `Still blank on the notice: ${blank.join(", ")}. All of it is on the recorded lien. No copy? Search your name in the county's official records.` : null;
  },
  subject: (a) => (a.state === "Indiana" ? "Copy: notice to file an action on your lien" : "Copy: notice of contest of lien"),
  letter: (a) => lienNotice(facts(a)),
};
