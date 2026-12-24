import { FIDELITY, fidelitySplit, lossNoticeLetter, receiptsMemo } from "@/workers/gmail/missing-money.mjs";
import { STATE } from "../common";
import { type Answers, checks, type FeatureManifest, SIGN, texts } from "../types";

// 董事在协会账上看到像私人开销的钱（2026-12-23 读帖 1xiys5q）。为什么先写给保险、两边的道理和没写的东西见 missing-money.mjs；各州法条见 law-sweeps/fidelity-cover.mjs。
const facts = (a: Answers) => ({ ...texts(a, "charges", "total", "since", "treasurer", "policy", "state", "hoaName", "name", "role", "contact"), ...checks(a, "condo") });

export const missingMoney: FeatureManifest = {
  id: "missing-money",
  title: "You are on the board and association money pays for private things",
  what: "For a director or treasurer who finds payments in the bank records that look personal: subscriptions, meals, car insurance, cash withdrawals. The first letter gives notice to the association's insurer, which may pay the money back and look into it itself. The second goes to every director: a receipt for each payment, no card or cash until then, two approvals, and an outside accountant. Neither letter accuses anyone.",
  example: "I'm vice president of our townhome HOA in Virginia. The president holds the association's card and I found Netflix, car insurance, restaurants and cash withdrawals in the statements, about $500 a month. Two directors back the president and the treasurer was shouted down. I'm Ana Reyes, Oak Hollow HOA.",
  pickNote: "Only for someone on the board (director, treasurer, officer) who has seen the payments. An owner who suspects it asks for the records first (records), and in some states for an audit (hoa-audit). A director's company getting the contract is conflict-notice. A former director who will not hand over the accounts is board-manager.",
  audience: "board",
  lawSwept: true,
  card: { group: "board", button: "Report a possible loss", text: "On the board, and the association's card pays for someone's private bills? Tell the insurer before the deadline runs, then ask every director for the receipts." },
  steps: [
    { title: "Save the records first", text: "Download every bank and card statement as far back as you can, and keep a copy that only you control. Do this before you say anything to anyone." },
    { title: "Look for a simple answer", text: "Check the minutes and the budget for approved pay or refunds of expenses. An internet bill can belong to a gate or a camera. Strike those from your list." },
    { title: "Tell the insurer now", text: "Many associations have a policy that pays them back when someone inside takes money. It often has a short time limit that starts when a director finds out. One director can send this notice without a vote. The agent's name is on the policy papers or the budget. No claim number after a week? Send it again and call the insurer itself." },
    { title: "Report it to the police if the list still stands", text: "You do not need proof, only the statements and a one-page list. Ask for the unit that handles fraud. They can get records from the companies that were paid. Never offer to stay quiet in return for the money." },
    { title: "Then write to every director", text: "The second letter asks for receipts and five votes. If the majority says no, their names and reasons belong in the minutes." },
    { title: "The association's lawyer works for the association", text: "The lawyer does not work for the president. Write as a director and ask for a written answer to the whole board. If your own seat or name is at risk, talk to a lawyer of your own." },
    { title: "The owners decide in the end", text: "Owners can ask for the same bank records themselves, so nobody has to take your word. Fellow directors can often take away an office such as vice president, but a seat that owners voted for is usually for owners to take away. Check your bylaws. For that vote, use Remove directors or call a vote." },
    { title: "Change who controls the account", text: "Once the votes are there, use Get bank access back to name new signers and make the bank papers." },
  ],
  recipient: "The association's insurance agent (not the board)",
  fields: [
    { ...STATE, required: false, ask: undefined },
    { key: "condo", kind: "check", label: "Our community is a condominium.", about: "true if the community is a condominium", when: (a) => typeof a.state === "string" && a.state in FIDELITY && fidelitySplit(a.state) },
    { key: "charges", kind: "text", long: true, label: "The payments, one per line (what, date, amount)", about: "the payments that look personal, one per line, only as said, with date and amount where known; name the company or kind of payment, never the person suspected", required: true, ask: "Which payments did you find, with dates and amounts if you have them?" },
    { key: "total", kind: "text", exact: true, label: "About how much together (e.g. $500 a month)", about: "the total or monthly amount, as said" },
    { key: "since", kind: "text", label: "How far back they go (e.g. March 2026)", about: "since when the payments appear, as a date or month, only if said" },
    { key: "treasurer", kind: "text", label: "Another director who should get a copy (name)", about: "the name of a director who also sees the problem, only if a name was given" },
    { key: "policy", kind: "text", exact: true, more: true, label: "Insurer and policy number, if you have them", about: "the insurer's name or the policy number, if said" },
    { key: "contact", kind: "text", exact: true, label: "Your own email or phone for the answer", about: "the director's private email or phone, if said" },
    ...SIGN.filter((f) => f.key !== "home"),
    { key: "role", kind: "text", label: "Your role (e.g. Vice President)", about: "the sender's role on the board, if said" },
  ],
  subject: "Notice of a possible loss: crime or fidelity coverage",
  // 收信的是小区以外的保险代理人：不抄送我们。催它的办法写在步骤里。
  watch: "remind",
  note: () => "Save the bank statements before you send either letter. Send the first one to the insurance agent alone.",
  second: (a) => ({ title: "To every director: receipts, and five votes", recipient: "Every director", subject: "Payments we need to explain to owners", body: receiptsMemo(facts(a)) }),
  letter: (a) => lossNoticeLetter(facts(a)),
};
