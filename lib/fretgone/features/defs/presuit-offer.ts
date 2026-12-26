import { answerDue, FL_CONDO_TOPICS, FL_TOPICS, isCondo, PRESUIT_STATES, presuitBlanks, presuitLetter, presuitRule } from "@/workers/gmail/presuit-offer.mjs";
import { parseDate } from "@/workers/gmail/court-date.mjs";
import { human } from "@/workers/gmail/dates.mjs";
import { type Answers, choicesOf, type FeatureField, type FeatureManifest, texts } from "../types";

/** 勾了公寓，或聊天里他自己说了是公寓（homeKind 由代码认）。 */
const condoOf = (a: Answers) => a.condo === true || a.homeKind === "condo";
const facts = (a: Answers): Record<string, string> & { condo: boolean } => Object.assign(texts(a, "state", "role", "party", "topic", "condoTopic", "dispute", "authority", "want", "mediators", "accept", "dates", "county", "demandDate", "hoaName", "hoaAddress", "name", "home", "signer", "phone"), { condo: condoOf(a) }) as Record<string, string> & { condo: boolean };
const is = (a: Answers, ...states: string[]) => states.includes(String(a.state ?? ""));
const sending = (a: Answers) => a.role !== "reply";

// 栏位给 AI 的说明（about）直接用页面上的字，不另写一套：jimmy 2026-12-22 定，给模型读的文字没有他点头不新增。
// 没写 pickNote，也没有内行卡，理由同上；什么时候带出它由代码定，见 lib/fretgone/brain/first-step.ts。
type Row = FeatureField extends infer F ? (F extends FeatureField ? Omit<F, "about"> : never) : never;
const field = (f: Row) => ({ ...f, about: f.label }) as FeatureField;

// 起诉前法律要求的那份书面要约，业主和协会都能发；收到的一方也从这里写回应（2026-12-23）。
// 第一步先说它管不管得到这件事、要花多少钱：追欠款、选举、紧急的事不走这条，发错了白等二十天。
// 五位调解员由他自己挑：我们没核实过任何人的资格和收费，只说去哪里找、要问什么。
export const presuitOffer: FeatureManifest = {
  id: "presuit-offer",
  title: "Make the offer the law requires before a lawsuit",
  what: "Some states let an owner or an association sue over the rules only after a written offer to mediate or meet. Prepares that offer in the form the law sets, or the answer when one arrives, and follows the deadline (Florida, California, Oregon, Indiana, and Wisconsin condominiums).",
  example: "The architecture committee in my Florida HOA, Sandpiper Cove, keeps denying my patio cover and never says why. It has been two years and I am ready to take them to court. I'm Dana Holt, 12 Sandpiper Way, Tampa.",
  states: PRESUIT_STATES,
  audience: "both",
  card: { group: "approvals", button: "Prepare the offer", text: "Ready to go to court over the rules? In five states a written offer comes first. We prepare it the way the law says and watch the deadline to answer." },
  steps: (a) => {
    const state = PRESUIT_STATES.includes(String(a.state)) ? String(a.state) : "Florida";
    const condo = isCondo({ state, condo: condoOf(a) });
    const rule = presuitRule(state, condo);
    const span = rule?.span ?? "";
    if (!sending(a)) return [
      { title: "Do not let it sit", text: { Florida: "You have 20 days from the day they mailed it. If you do not answer, do not accept any mediator, do not pay your half or do not show up, the law counts it as refusing. They can sue, ask you for what the attempt cost, and you cannot recover attorney's fees later even if you win.", California: "You have 30 days. No answer counts as a no, and a court may weigh an unreasonable refusal when it sets attorney's fees.", Oregon: "You have 10 days after you received it. After that they may go to court.", Wisconsin: "You have 10 business days after you received it to ask for a conference. If an owner asks, the association has to take part. An owner may say no when the association asks.", Indiana: "You have 10 business days after the date on the notice to ask for a meeting in writing. If you do not, they may move on to mediation or court." }[state] ?? "" },
      { title: "Saying yes is not giving in", text: "You agree to talk with a neutral person or to meet. You do not admit anything, and nobody can force you to accept a deal there." },
      { title: "Sign it and mail it", text: state === "Florida" ? "Pick at least one mediator from their list. Mail it certified with a return receipt, and a second copy by regular first-class mail, to the address on their offer. If the home has more than one owner, all of them sign." : "Mail it certified with a return receipt to the address on their paper and keep the receipt." },
      { title: "Give us the date", text: "Enter it below and we remind you before the time runs out." },
    ];
    return [
      { title: "Check that it fits", text: { Florida: condo ? "It covers what the board makes you do or not do with your unit, changes to common areas, meeting notices and records. It does not cover money owed, evictions, elections or a recall. For a condominium you may ask the state for arbitration instead ($50 to file)." : "It covers building or changing something on the lot, use of common areas, other rules, changes to the documents, meetings and records. It does not cover collecting dues or fines, elections or a recall.", California: "It is for a court order in the superior court, alone or with a small amount of money. It is not needed for small claims, and it does not cover disputes about assessments.", Oregon: "It comes before a lawsuit or an administrative case between an owner and the association. It is not needed to collect assessments, or when waiting would do harm that cannot be undone.", Wisconsin: "It comes before a circuit court case between a condominium owner and the association. It is not needed for unpaid assessments or an urgent court order. If your declaration has its own dispute process, follow that one.", Indiana: "It comes before a court case between an owner and the association. It is not needed for unpaid assessments or an urgent court order. Collecting a fine does need it." }[state] ?? "" },
      { title: "Know the price", text: { Florida: "Each side pays half of the mediator. The offer commits you to your half, so ask the hourly rate first. Three to four hours is common.", California: "The sides share the cost of the mediator.", Oregon: "Ask the program what it charges. Many are run by the county or a nonprofit.", Wisconsin: "The conference costs nothing. It can be by phone or video.", Indiana: "The meeting costs nothing. If it goes on to mediation, whoever asks for it pays the mediator." }[state] ?? "" },
      ...(state === "Florida" ? [{ title: "Pick five certified mediators", text: "The law wants five names with address, phone and hourly rate, all certified by the Florida Supreme Court for circuit court civil cases. The Florida Courts website, flcourts.gov, has the list under Alternative Dispute Resolution. Call each one and ask the rate and whether they know your association." }] : []),
      ...(state === "California" && a.party === "association" ? [{ title: "Enclose the law", text: "When the association sends it to a member, a copy of Civil Code sections 5925 to 5965 has to go in the envelope. Print it from leginfo.legislature.ca.gov." }] : []),
      { title: "Sign it and mail it", text: { Florida: "Mail it certified with a return receipt, and a second copy by regular first-class mail, to the address in the association's records.", Oregon: "Hand it over, or mail it certified with a return receipt, to the address in the association's records. Email does not count." }[state] ?? "Mail it certified with a return receipt to the address in the association's records. Keep the receipt." },
      { title: `They have ${span} to answer`, text: `${{ Florida: "It counts from the day you mail it. If they do not answer or do not take part, you may sue and ask for what the attempt cost you, and they cannot recover attorney's fees even if they win.", California: "If they do not accept, you may go to court with a certificate that says so. We prepare it.", Oregon: "It counts from the day they receive it. If they do not accept, you may go to court.", Wisconsin: "In that time either side may ask for a conference, which has to be held within 30 days. If nobody asks, or it does not settle, you may go to court. If you are the owner and add three dates below, you ask for it now and the association has to take part.", Indiana: "In that time they may ask to meet in person. If they do not, or it does not settle, either side has 10 days to ask for mediation, and after that you may go to court." }[state] ?? ""} Give us the date below and we watch it.` },
    ];
  },
  block: "presuit-deadline",
  recipient: "Their email (a copy; email alone does not count)",
  paper: true,
  paperExtra: (a) => (a.state === "Florida" ? "Florida also wants a second copy sent by regular first-class mail the same day. Ask for a certificate of mailing for it." : null),
  // 期限由下面的 [FG-PS] 跟，不再套通用的跟进。
  watch: false,
  // 56 个辖区的结论在 law-sweeps.mjs。
  lawSwept: true,
  fields: [
    { key: "state", kind: "state", label: "Select your state", about: "US state of the home, full name", states: PRESUIT_STATES, required: true, ask: "Which state is the home in?" },
    field({ key: "role", kind: "choice", label: "Did you get one, or are you sending one?", options: [{ id: "send", label: "We are sending it" }, { id: "reply", label: "We received one and want to answer" }] }),
    field({ key: "party", kind: "choice", label: "Who are you?", options: [{ id: "owner", label: "The owner" }, { id: "association", label: "The association" }] }),
    field({ key: "condo", kind: "check", label: "This is a condominium", when: (a) => is(a, "Florida", "Oregon", "Indiana") }),
    field({ key: "topic", kind: "choice", label: "What kind of dispute is it?", options: choicesOf(FL_TOPICS), when: (a) => is(a, "Florida") && !condoOf(a) && sending(a) }),
    field({ key: "condoTopic", kind: "choice", label: "What kind of condominium dispute is it?", options: choicesOf(FL_CONDO_TOPICS), when: (a) => is(a, "Florida") && condoOf(a) && sending(a) }),
    { ...field({ key: "dispute", kind: "text", long: true, label: "What happened, with dates, places and who was involved" }), required: true, ask: "What happened, when, and who was involved?" },
    field({ key: "authority", kind: "text", long: true, label: "The section of your documents it goes against, if you know it", when: sending }),
    field({ key: "want", kind: "text", long: true, label: "What would settle it", when: sending }),
    field({ key: "mediators", kind: "text", exact: true, long: true, label: "Five certified mediators, one per line: name, address, phone, hourly rate", when: (a) => is(a, "Florida") && sending(a) }),
    field({ key: "demandDate", kind: "text", exact: true, label: "Date of the offer or notice you received", when: (a) => !sending(a) }),
    field({ key: "accept", kind: "text", exact: true, long: true, label: "The mediator you accept from their list", when: (a) => is(a, "Florida", "California") && !sending(a) }),
    field({ key: "county", kind: "text", exact: true, label: "Oregon county", when: (a) => is(a, "Oregon") }),
    field({ key: "dates", kind: "text", exact: true, long: true, label: "Three dates and times to meet, one per line, 5 to 30 days after delivery", when: (a) => is(a, "Wisconsin") }),
    field({ key: "hoaName", kind: "text", exact: true, label: "Association's full name" }),
    field({ key: "hoaAddress", kind: "text", exact: true, label: "Association's mailing address" }),
    field({ key: "name", kind: "text", exact: true, label: "Owner's name" }),
    field({ key: "home", kind: "text", exact: true, label: "Owner's mailing address" }),
    field({ key: "signer", kind: "text", exact: true, label: "Name and title of the person signing for the association", when: (a) => a.party === "association" }),
    field({ key: "phone", kind: "text", exact: true, label: "Phone number for the signature block, if you want it there" }),
  ],
  defaults: { role: "send", party: "owner" },
  note: (a) => {
    const p = facts(a);
    const from = sending(a) ? null : parseDate(p.demandDate);
    const due = from ? answerDue(p.state, isCondo(p), from) : null;
    const blank = presuitBlanks(p);
    return [
      due ? `If ${human(from)} is ${presuitRule(p.state, isCondo(p))?.clock}, your answer is due by ${human(due)}.` : "",
      blank.length ? `Still blank on the paper: ${blank.join(", ")}. Fill it in here or by hand before you mail it.` : "",
    ].filter(Boolean).join(" ") || null;
  },
  subject: (a) => {
    const paper = presuitRule(String(a.state), condoOf(a))?.paper ?? "Presuit offer";
    return sending(a) ? `Copy: ${paper}` : `Copy: our answer to your ${paper}`;
  },
  letter: (a) => presuitLetter(facts(a)),
};
