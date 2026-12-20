import { receiverNoticeLetter, RECEIVER_STATES } from "@/workers/gmail/receiver-notice.mjs";
import { SIGN, texts, type FeatureManifest } from "../types";

// 董事会跑光、凑不齐法定人数：任何业主（马里兰要三户）寄法定通知，期限内不补齐就可请法院派接管人。没有后台流程。
export const receiverNotice: FeatureManifest = {
  id: "receiver-notice",
  title: "The board has too few members to act",
  what: "Board seats sit empty, directors quit or vanished, nobody can approve repairs or answer: give the statutory notice that you will ask a court to appoint a receiver to run the association unless the seats are filled (Florida, Maryland, Oregon).",
  example: "All but one director of Sandpiper Cove HOA in Florida quit and nothing gets done; the pool is closed and nobody answers. My name is Dana Holt, 12 Sandpiper Way.",
  states: RECEIVER_STATES,
  pickNote: "Only when the board lacks a quorum. If owners do not attend or nobody volunteers, do not stop to ask: draft director-record with sendTo owners, which states both consequences. A board that exists but does not meet or answer is open-meetings or hold-meeting.",
  audience: "owner",
  card: { group: "board", button: "Give receivership notice", text: "Directors quit and nobody is left to run things? In Florida, Maryland and Oregon you can give notice that you will ask a court to put a receiver in charge unless the seats are filled." },
  steps: (a) => {
    const state = a.state;
    return [
      {
        title: state === "Oregon" ? "Mail it certified or registered, and post a copy" : state === "Maryland" ? "Three owners mail it to the board and every owner" : "Certified mail or hand delivery, posted, and to every owner",
        text:
          state === "Oregon"
            ? "Mail the notice to the association and post it where owners will see it, at least 45 days before going to court. Email alone does not count."
            : state === "Maryland"
              ? "At least three lot or unit owners mail the notice to the board and give every owner a copy (a condominium also posts it on the property), at least 30 days before filing. Email alone does not count."
              : "Send it to the association and to every owner by certified mail or personal delivery, and post it in a conspicuous place, at least 30 days before filing. Email alone does not count.",
      },
      { title: "The board fills the seats, or you file", text: "If the seats are still empty when the notice period ends, you can petition the circuit court. A receiver has the powers of the board, and the association pays for the receiver." },
      { title: "Tell the neighbors what it costs them", text: "Because every owner pays for a receiver, this notice is often what gets someone to volunteer for the board." },
    ];
  },
  paper: true,
  recipient: "The association and owner emails (a copy; the statute requires paper)",
  fields: [
    { key: "state", kind: "state", label: "Select your state", about: "US state of the home, full name", states: RECEIVER_STATES, required: true, ask: "Which state is the home in?" },
    { key: "condo", kind: "check", label: "This is a condominium", about: "the home is a condominium unit", when: (a) => a.state === "Florida" || a.state === "Maryland" },
    ...SIGN,
    { key: "others", kind: "text", long: true, exact: true, label: "The other two or more owners (one per line: name, address)", about: "names and addresses of the other owners joining the notice", when: (a) => a.state === "Maryland" },
  ],
  subject: "Notice of intent to apply for a receiver",
  letter: (a) => receiverNoticeLetter({ ...texts(a, "state", "hoaName", "name", "home", "others"), condo: a.condo === true }),
};
