import { clerkStatusLetter, receiverLetter, receiverOwnersNotice } from "@/workers/gmail/end-receivership.mjs";
import { type Answers, choicesOf, type FeatureManifest, SIGN, texts } from "../types";

// 接管人不交权、不给账（2026-12-23 读帖 1xrc96k、1wol0g0、1q148pq）。两边的道理和为什么不引法条见 end-receivership.mjs。
const facts = (a: Answers) => texts(a, "role", "elected", "since", "missing", "own", "step", "motion", "heard", "caseName", "hoaName", "name", "home");
const owners = (a: Answers) => a.send === "owners";
const waiting = (a: Answers) => typeof a.heard === "string" && a.heard.trim() !== "";

export const endReceivership: FeatureManifest = {
  id: "end-receivership",
  title: "A court receiver still runs your HOA",
  what: "A court put a receiver in charge and now the accounts stay hidden, bills go to the receiver's own company, or the board that owners elected is not let in. A letter to the receiver and every lawyer asks for the orders, reports, bank statements and a dated handover plan for the court. If a hearing was held and no decision came, a second letter asks the clerk for the status. There is also a short notice to every owner.",
  example: "Our New Jersey townhomes have been under a court receiver since January. Owners elected a board in August and I'm the president, but the receiver won't show us the accounts, paid her second company, and wants a one-year contract. I filed a motion, the hearing was October 20, and there is still no decision. I'm Ana Reyes, Oak Hollow HOA.",
  pickNote: "Only when a court has already appointed a receiver, administrator or custodian over the association. No receiver yet and too few directors: receiver-notice or board-seats. A management company that will not hand over: board-manager. A developer still in control: developer-turnover.",
  audience: "both",
  card: { group: "board", button: "Ask for the handover", text: "A court receiver runs your HOA and will not show the accounts or let the elected board in? Ask for the papers and a handover plan the court can approve." },
  steps: (a) => [
    { title: "Get the court file first", text: "It is public. Ask the clerk's office, or the court's website, for the order that appointed the receiver and everything filed since. The order says what the receiver may do, when reports are due and how it ends. The court's own rules often set dates for reports too." },
    { title: "Send one letter to the receiver and every lawyer", text: "The association's lawyer now takes direction from the receiver, not from you, so ask in writing and keep it to papers and dates. Directors who disagree on everything else can still sign this one together." },
    waiting(a)
      ? { title: "Ask the clerk, not the judge", text: "Decisions can take weeks or months. The second letter asks only for the status, and every party gets a copy. Never write to a judge alone about the case." }
      : { title: "No answer? Ask the court for one thing", text: "File a short motion that asks for the missing accounts and a date to end the receivership. The court's self-help office can tell you which papers go with it. An hour with a lawyer who handles receiverships is money well spent here." },
    { title: "Show the judge a board that is ready", text: "This does more than any complaint. Hold a meeting, take minutes, name a president, a treasurer and two people to sign, get an insurance quote and a bookkeeper or manager, and write a budget. Attach that list to what you file." },
    { title: "Money that looks wrong", text: "Make one table: date, company, amount, what was done, court approval. Ask the court to review those lines when it approves the receiver's account and fees, because after that they are hard to reopen." },
    { title: "Think twice before you quit", text: "If the elected directors leave, there is nobody to hand the association back to, and the receivership goes on at the owners' cost." },
    { title: "Tell every home", text: "Come back here and pick the notice to owners. One page: who is in charge, where the court file is, what comes next. Then, when the court ends it, use Get bank access back for the accounts." },
  ],
  recipient: "The receiver, the association's lawyer and every other lawyer in the case",
  fields: [
    { key: "send", kind: "choice", label: "Who is this letter for?", about: "receiver unless the person wants to inform the neighbors", options: choicesOf({ receiver: "The receiver and the lawyers", owners: "Every owner" }) },
    { key: "role", kind: "choice", label: "You are", about: "director if the person was elected to the board, even if the receiver does not recognize it; otherwise owner", options: choicesOf({ director: "An elected director", owner: "An owner" }), required: true, ask: "Were you elected to the board, or are you writing as an owner?" },
    { key: "caseName", kind: "text", exact: true, label: "Court case name or docket number", about: "the case name or docket number, if said" },
    { key: "since", kind: "text", label: "Receiver since (e.g. January 2026)", about: "month and year the receiver started, only if said or clearly computable" },
    { key: "elected", kind: "text", label: "New board elected in (e.g. August 2026)", about: "month and year owners elected the new board, if they did" },
    { key: "missing", kind: "text", label: "Records you asked for and did not get", about: "records refused, as a short noun phrase, only if more than bank statements and reports", when: (a) => !owners(a) },
    { key: "own", kind: "text", long: true, label: "Payments you want explained (e.g. three landscaping bills from the receiver's second company)", about: "payments in doubt as a neutral noun phrase, without accusing anyone", when: (a) => !owners(a) },
    { key: "step", kind: "text", label: "A sale or long contract being planned", about: "a sale of land or a contract the receiver plans, as a noun phrase", when: (a) => !owners(a) },
    { key: "heard", kind: "text", exact: true, label: "Hearing held on (leave empty if there was none, or a decision came)", about: "date of a hearing that already happened with no decision yet; empty otherwise" },
    { key: "motion", kind: "text", label: "What you had filed (e.g. motion to intervene)", about: "the name of the motion the person filed themselves, in lower case", when: (a) => waiting(a) && !owners(a) },
    ...SIGN,
  ],
  subject: (a) => owners(a) ? "Who runs our association now, and what comes next" : "Records, reports and a handover plan",
  second: (a) => !owners(a) && waiting(a) ? { title: "To the clerk of the court: status only", recipient: "The clerk's office, with a copy to every party", subject: "Request for status of a pending decision", body: clerkStatusLetter(facts(a)), watch: false } : null,
  letter: (a) => owners(a) ? receiverOwnersNotice(facts(a)) : receiverLetter(facts(a)),
};
