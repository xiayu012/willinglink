import { ACCOUNT_STATES, KIND_STATES, PROBLEMS, accountLawLines, collectorLetter, courtWarning, summonsWarning, escrowNote, letterText, newOwnersNote } from "@/workers/gmail/account-dispute.mjs";
import { fineDebt, foundLetter } from "@/workers/gmail/fine-debt.mjs";
import { oldDuesStep } from "@/workers/gmail/old-dues.mjs";
import { collectorPaidLetter } from "@/workers/gmail/account-cleared.mjs";
import { STATE } from "../common";
import { type Answers, choicesOf, lists, SIGN, texts, type FeatureField, type FeatureManifest } from "../types";

const has = (a: Answers, ...ids: string[]) => Array.isArray(a.problems) && ids.some((p) => (a.problems as string[]).includes(p));
const toCollector = (a: Answers) => a.sendTo === "collector" && has(a, "collection", "lawsuit") && !(has(a, "cleared") && !has(a, "lawsuit"));
/* 文件已经寄来、他对出了不符的地方：写第二封（2026-12-23 读帖 1xt8kcc，那位业主就是靠这一封把罚款撤掉的）。 */
const foundOf = (a: Answers) => (has(a, "collection", "lawsuit") && !cleared(a) ? texts(a, "found").found.trim() : "");
const cleared = (a: Answers) => has(a, "cleared") && !has(a, "lawsuit");
const asksKind = (a: Answers) => typeof a.state === "string" && (KIND_STATES as string[]).includes(a.state);
// 聊天里说了是公寓的（homeKind），哪个州都按公寓算：俄亥俄公寓的信引过只管独栋小区的 §5312.10（2026-12-23 读帖 15kqdjf）。
const kindOf = (a: Answers) => ((asksKind(a) && a.condo === true) || a.homeKind === "condo" ? "condo" : "hoa");

// 账单和欠费。2026-12-19 从手写页面改成说明书功能：以前 AI 在聊天和邮件里写不出这封信。
// 寄给董事会的那封主题带 [FG-AC-…]，抄送我们就立案，30 天没回音发跟进信（workers/gmail/account-dispute.mjs）；寄给催收方的是另一封（要求核实债务），不立案。
export const accountDispute: FeatureManifest = {
  id: "account-dispute",
  pickNote: "Not for a fine given for breaking a rule; that is a fine dispute. When a lien is already recorded on a home in Florida or Indiana, offer contest-lien too.",
  title: "Dispute an HOA bill",
  what: "Something on the account is wrong: a payment they say they never got, a payment put on the wrong charge, late fees, a repair charge, a cleanup or damage charge for something you did not do, a new fee, years of dues never billed, the previous owner's debt, a disputed charge at closing, they claim your home belongs to the HOA and you do not believe it does, money of yours they are holding (a credit balance, an overpayment or a deposit), dues they took after you sold the home, it went to collection or court, or you already paid the collector and nobody confirms it is closed. Ask for an itemized statement, the correction, or a payment plan.",
  example: "My name is Kevin Alvarez, and I live at 5530 Desert Iris Way in Henderson, Nevada, in the Desert Iris HOA. The association charged me a $75 late fee in August even though I paid my $420 dues on August 1, and now I've received a collection notice. I need to dispute these charges and get my account corrected.",
  /* 被冤枉的那种，信里已经要了证据、发票和依据，换个说法再问一遍的不收（2026-12-23 读帖 15kqdjf）。 */
  covers: (a) => (has(a, "blamed") ? [/\b(?:who (?:reported|accused|saw|ordered)|invoice|evidence|proof|photos?)\b/i, /\b(?:rule|provision|section|handbook|notices?)\b[^?]{0,80}\b(?:allow|authoriz|let|require|charge)/i, /\b(?:decision|remove the charge)\b/i] : []),
  audience: "owner",
  order: 60,
  card: { group: "money", button: "Dispute an HOA bill", text: "Wrong charges, a payment they say they never got, late fees, a repair bill, a payment plan, or court papers over dues." },
  steps: (a) => {
    const facts = typeof a.state === "string" ? (accountLawLines(a.state, kindOf(a)) as string[]) : [];
    return [
      ...(has(a, "sold") ? [{ title: "Stop the automatic payment today", text: "Do it at your bank and on the association's payment site, so next month's dues stay with you." }] : []),
      { title: "Say what is wrong", text: `Tick everything that fits and give the amounts and dates.${has(a, "chargeback") ? " Photograph the spot today, with the date." : ""}` },
      ...(has(a, "blamed") ? [{ title: "Ask anyone who saw it for one line", text: "A neighbor who saw what happened, or who knows you were not there, can write one sentence with the date and sign it. Attach it with any message or photo you have from that day." }] : []),
      { title: "Send it to the board and the manager", text: has(a, "sold") ? "Attach the page of your closing papers that shows the sale and its date. Cover any account numbers." : "Attach the receipt or the notice if you have one. Keep paying what you don't dispute." },
      ...(has(a, "unbilled") ? [oldDuesStep(typeof a.state === "string" ? a.state : "", kindOf(a) === "condo" || a.condo === true)] : []),
      ...(cleared(a) ? [{ title: "Get the paid letter from the collector", text: "The second letter below asks the collection agency to confirm in writing that the account is paid and closed. Attach your receipt, and keep its answer: you may need it when you sell or refinance." }] : has(a, "collection", "lawsuit") ? [{ title: "Write to the collector too", text: "Choose the collector below for a second letter that asks them to prove the debt. Send it within 30 days of their first notice." }] : []),
      ...(has(a, "collection", "lawsuit") && !cleared(a) && !foundOf(a) ? [{ title: "When their papers arrive, compare them", text: "Check that each notice is dated before the hearing or the charge it is about, that the rule and the photo match what they say, that each fine is on the schedule in force that day, that the interest adds up, and that every payment you made is there. Come back with what does not match, one per line, and this page writes the letter that asks them to correct it." }] : []),
      { title: "If nobody answers", text: `Keep the copy to contact@fretgone.com on your email. No answer in ${has(a, "sold", "blamed") ? "15" : "30"} days, and we send you a follow-up.` },
      ...(facts.length ? [{ title: `In ${a.state}`, text: facts.join(" ") }] : []),
    ];
  },
  recipient: "Board and manager (or collector) emails",
  fields: [
    { ...STATE, states: ACCOUNT_STATES as readonly string[] } as FeatureField,
    { key: "condo", kind: "check", when: asksKind, label: "My home is a condominium.", about: "true if the home is a condominium or condo unit" },
    { key: "problems", kind: "choices", label: "What is wrong?", about: "what is wrong with the account, every one that applies; blamed when they say the damage, dumping or mess they are charged for was not theirs, whatever the HOA calls the charge; always include collection when a law firm or collection company has written to them, so the second letter to the collector is offered; cleared when they already paid the collector in full and only need it confirmed, not when more is still being asked for", options: choicesOf(PROBLEMS as Record<string, string>) },
    { key: "sendTo", kind: "choice", when: (a) => has(a, "collection", "lawsuit") && !cleared(a), label: "Who is this letter for?", about: "collector only when the person wants the letter to the collection agency or the law firm; otherwise leave out", options: [{ id: "board", label: "The board and the manager" }, { id: "collector", label: "The collection agency or law firm" }] },
    { key: "details", kind: "text", long: true, label: "What is wrong (amounts and dates)", about: "what is wrong on the account, with the amounts and dates the person gave", required: true, ask: "Which charge is wrong, how much is it, and when did it show up?" },
    { key: "found", kind: "text", long: true, more: true, when: (a) => has(a, "collection", "lawsuit") && !cleared(a), label: "If they already sent you the papers: what does not match? One per line (e.g. The hearing notice is dated after the hearing)", about: "what does not match in the papers they were sent, if said" },
    { key: "exempt", kind: "check", label: "They say the association is exempt from the state's HOA law.", about: "true only if the association, its manager or its lawyer says the state's HOA law does not apply to it (too small, or dues too low)" },
    { key: "soldOn", kind: "text", when: (a) => has(a, "sold"), label: "Date the sale closed", about: "Date the sale closed" },
    { key: "amount", kind: "text", when: (a) => has(a, "sold"), label: "Amount taken after the sale", about: "Amount taken after the sale" },
    ...SIGN,
  ],
  // 格式由收信程序认（parseDirectAccountSubject），别改。
  subject: (a, ref) => (foundOf(a) ? "Errors in my account: please correct and send a final amount" : toCollector(a) ? "Debt verification request" : ref && a.state ? `Account dispute — ${a.state} ${kindOf(a) === "condo" ? "condo" : "HOA"} [FG-AC-${ref}]` : "Account dispute"),
  cc: "contact@fretgone.com",
  watch: (a) => toCollector(a) || !!foundOf(a),
  // 收到法院文书时，最要紧的是答辩期限，不是这封信。
  note: (a) => (has(a, "lawsuit") && typeof a.state === "string" ? (courtWarning(a.state) as string[]).join(" ") : typeof a.state === "string" && summonsWarning(a.state, texts(a, "details").details) ? summonsWarning(a.state, texts(a, "details").details) : has(a, "sold") ? "Stop the automatic payment today and attach the closing page that shows the sale date. A bank dispute is meant for payments you did not authorize, and you set this one up, so ask for the refund first." : has(a, "closing") ? "Send this one to the title or closing agent too." : has(a, "prior") ? "Tell the title or closing company that handled your purchase now too. They worked from the association's payoff statement, and they may have to deal with this." : null),
  // 律所或催收公司已经来信：真正在收钱的是它，30 天内书面异议它就得先停手（2026-12-23 康州帖：网站只给了董事会那封，最要紧的一封没出）。
  second: (a) => {
    if (cleared(a)) return { title: "To the collection agency: confirm it is paid and closed", recipient: "The collection agency", subject: "Please confirm this account is paid in full", body: collectorPaidLetter(texts(a, "hoaName", "home", "name")), watch: false };
    /* 房子已卖：第二封给新业主，这笔会费本来是他们那段时间的，免得同一个月付两遍。 */
    if (has(a, "sold") && !has(a, "collection", "lawsuit")) return { title: "To the new owners: a dues payment for your home", recipient: "The new owners, or the agent who can pass it on", subject: "A dues payment I made for your home by mistake", body: newOwnersNote(texts(a, "home", "name", "amount")), watch: false };
    /* 过户在即：第二封给过户公司，带各方能签的暂扣条件（2026-12-23 读帖 1bec1co）。已有律所的，那一封更要紧。 */
    if (has(a, "closing") && !has(a, "collection", "lawsuit")) return { title: "To the title or closing agent: hold the amount so the sale can close", recipient: "Your title or closing agent", subject: "Disputed association amount: please hold it in escrow at closing", body: escrowNote(texts(a, "details", "home", "hoaName", "name")), watch: false };
    if (!has(a, "collection", "lawsuit") || toCollector(a) || foundOf(a)) return null;
    const v = texts(a, "state", "details", "hoaName", "home", "name");
    return { title: "To the law firm or collector: prove the debt (send within 30 days of their first notice)", recipient: "The law firm or collection agency", subject: "Debt verification request", body: collectorLetter({ ...v, kind: kindOf(a), problems: lists(a, "problems").problems }) };
  },
  letter: (a) => {
    const v = texts(a, "state", "details", "hoaName", "home", "name", "soldOn", "amount");
    const p = { ...v, details: v.details.replace(/\s+/g, " ").trim(), kind: kindOf(a), exempt: a.exempt === true, home_kind: a.condo === true ? "condo" : typeof a.homeKind === "string" ? a.homeKind : "", problems: lists(a, "problems").problems };
    if (foundOf(a)) return foundLetter({ ...v, found: foundOf(a), condo: p.kind === "condo", fines: fineDebt(`${v.details} ${foundOf(a)}`) });
    return toCollector(a) ? collectorLetter(p) : letterText(p);
  },
};
