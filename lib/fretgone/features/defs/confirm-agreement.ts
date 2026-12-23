import { confirmAgreementLetter, confirmToCompany } from "@/workers/gmail/confirm-agreement.mjs";
import { checks, SIGN, texts, type Answers, type FeatureManifest } from "../types";

// 口头谈成了，写下来请对方确认（2026-12-23，r/fuckHOA 1cwvxm7）。不引法条、不问州；对方已经反悔的不用这一封。
const facts = (a: Answers) => ({ ...texts(a, "agreed", "about", "when", "withWhom", "payee", "work", "prevent", "hoaName", "name", "home"), ...checks(a, "mistake") });

export const confirmAgreement: FeatureManifest = {
  id: "confirm-agreement",
  title: "Get what the HOA promised in writing",
  what: "The board or manager agreed on the phone or in person to pay for something, waive dues or a fine, fix something or allow something: send one friendly email that lists what was agreed and asks for a one-word confirmation and an account statement that shows it. If another company will do the repair, a second letter tells it who pays.",
  example: "My HOA's worker cut my internet wire by mistake. On a call with Spectrum yesterday the HOA agreed to pay Spectrum for the repair and to waive two months of my dues, and I accepted. It was all on the phone and I want it in writing. I'm Marcus Bell, 18 Heron Way, Lakeside HOA.",
  pickNote: "When the association has already agreed out loud and the person is content with it. Use this alone, instead of unauthorized-work, crew-damage, damage or written-answer: those reopen what was just settled. When the association has gone back on its word or refuses, use the tool for the problem itself.",
  audience: "owner",
  card: { group: "money", button: "Write down what was agreed", text: "Did the board or manager agree to something on the phone? Send one friendly email that lists it, asks for a one-word confirmation, and asks to see any credit on your account." },
  steps: (a) => [
    { title: "Send it today", text: "Write it down while everyone remembers the call. The email thanks them, lists what was agreed and asks for a one-word reply." },
    ...(facts(a).payee ? [{ title: "Tell the company who pays", text: "Send the second letter before the visit, so the bill goes to the association and you get a record of where everything runs. Keep the appointment even if the association has not replied yet." }] : []),
    { title: "Check your account", text: "Keep paying as usual until your statement shows the credit. A skipped payment without a credit on the account can turn into late fees." },
    { title: "If they go back on it", text: "This email and any reply are your record of the agreement. You can then ask for the repair, dispute the charge or settle the damage with them." },
  ],
  recipient: "Board and manager emails",
  fields: [
    { key: "agreed", kind: "text", long: true, label: "What they agreed to, one thing per line (e.g. the association pays for the repair)", about: "each thing the association agreed to do, separated by semicolons, each as a full short sentence without 'I': 'the association pays Spectrum for the repair and any extra fees', 'two months of my dues are waived'. Only what they said was agreed, nothing added", required: true, ask: "What did they agree to do?" },
    { key: "about", kind: "text", label: "What it is about (e.g. my internet line that was cut)", about: "what happened, a short noun phrase that fits after 'This is about', without blame" },
    { key: "when", kind: "text", label: "When you agreed (e.g. on the phone on May 20)", about: "when and how it was agreed, a phrase such as 'on the phone on May 20'" },
    { key: "withWhom", kind: "text", exact: true, label: "Who you spoke with, if you know", about: "the name or role of the person who agreed, only if said" },
    { key: "payee", kind: "text", exact: true, label: "The company that will do the repair, if any (e.g. Spectrum)", about: "the outside company that will do the repair and that the association agreed to pay, only its name" },
    { key: "work", kind: "text", label: "How the repair should be done (e.g. the line runs where nobody sees it)", about: "how the company agreed to do the repair, a short sentence without 'they'", when: (a) => typeof a.payee === "string" && a.payee !== "" },
    { key: "mistake", kind: "check", label: "The association says its contractor or worker made a mistake.", about: "true if the association said a worker, contractor or the manager did it by mistake or miscommunication" },
    { key: "prevent", kind: "text", label: "What should happen next time (e.g. please contact me before anyone touches a line at my home)", about: "what the person wants done differently next time, a short request, only if they said it" },
    ...SIGN,
  ],
  subject: "Confirming what we agreed",
  note: (a) => (facts(a).payee ? "Keep the repair appointment; do not hold it up waiting for this reply. Keep paying dues as usual until the statement shows any credit." : "Keep paying as usual until the statement shows any credit."),
  second: (a) => (facts(a).payee ? { title: `To ${facts(a).payee}: the association pays`, recipient: String(facts(a).payee), subject: "Repair at my home: who to bill", body: confirmToCompany(facts(a)), watch: false } : null),
  covers: () => [/\bconfirm\w*\b/i, /\bpays?\b|\bpaid\b/i, /\b(?:waiv\w*|credit\w*|dues)\b/i],
  letter: (a) => confirmAgreementLetter(facts(a)),
};
