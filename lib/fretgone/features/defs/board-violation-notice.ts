import { recordedFineLaw, boardViolationNoticeLetter, noticeCureDays } from "@/workers/gmail/board-violation-notice.mjs";
import { hasSeparateCondoRule } from "@/workers/gmail/fine-dispute-states.mjs";
import { boardMadeRule, ruleFiling } from "@/workers/gmail/rules-recorded.mjs";
import { boardLimitStep } from "@/workers/gmail/too-late.mjs";
import { STATE } from "../common";
import { checks, SIGN, texts, type Answers, type FeatureManifest } from "../types";

const lawOf = (a: Answers) => (typeof a.state === "string" && a.state ? recordedFineLaw(a.state, a.condo === true) : null);
/* 规则是董事会自己定的，而该州规则要先登记或先发给业主才算数：页面先提醒，信不变（2026-12-23，得州帖 1au9l59）。 */
const filingOf = (a: Answers) => (typeof a.state === "string" && boardMadeRule(typeof a.section === "string" ? a.section : "") ? ruleFiling(a.state, a.condo === true) : null);

// 董事会这一侧：对一位业主的第一封书面违规通知（2026-12-22，研究发现董事会执行规矩的帖子几乎没有功能接，严格口径下约 2%）。
// 设计见 D:/tmp/hoa-cluster/expt2-design.txt 的“违规案卷”与听证一步，这里只做最小一片：第一封通知，有州法记录就按记录的原话（条件句）写出并提出听证。
export const boardViolationNotice: FeatureManifest = {
  id: "board-violation-notice",
  title: "You are on the board: handle an owner who breaks a rule, to the end",
  what: "A first written violation notice from a board member or manager to one owner (trash, parking, landscaping, noise): the rule and its section, what was observed and when, a cure period, and, where the state's recorded law requires notice and a hearing before a fine, the offer of that hearing. Neutral, no fine amount unless the board gave one. The board can also have the whole matter run from this page: each letter goes out when a director approves it, the owner answers on their own page, the owner and people who saw it send photos with a camera link, then an online hearing with votes, a written decision, a fine account both sides see, a settlement offer, a final request, and the small claims papers or a full record for a lawyer.",
  example: "I'm Dana Whitfield, president of Cedar Pointe HOA in Florida. On December 3 our manager saw the trash bins at 14 Maple Crossing left at the curb all week, which breaks section 4.2 of our rules (bins must be stored out of sight except on collection day). The board adopted that rule in 2022 and sent it to all owners. Please write the first notice to the owner, Mr. Lee, with 14 days to fix it.",
  pickNote: "Only for a board member or manager who wants to put one owner on written notice of a rule violation. An owner who received a notice uses the answer or dispute tools; an owner behind on dues uses the dues reminder.",
  audience: "board",
  card: { group: "board", button: "Handle a rule violation", text: "Write the notice, then let us run it: dates, photos, the owner's answer, an online hearing, the decision, the fine account and the court papers. You approve each letter." },
  steps: (a) => {
    const law = lawOf(a);
    const filing = filingOf(a);
    return [
      ...(filing ? [{ title: filing.kind === "record" ? "Record the rule first" : "Get the rule to owners first", text: filing.first }] : []),
      { title: "Check the rule first", text: "The notice only holds up if the board adopted the rule (and the fine schedule, if you will fine) and notified owners. The letter says so only if you tick that box; if you cannot, stop here and fix that first." },
      law
        ? { title: "Notice and hearing before any fine", text: `${law.law}: ${String(law.hearing).replace(/^Yes\.\s*/, "")} The letter offers the hearing. Who decides: ${law.who}` }
        : { title: "State law", text: "We have no recorded state law on notice and a hearing before a fine for this choice, so the letter says nothing about law. Check your governing documents and your state's rules before any fine." },
      ...boardLimitStep({ state: typeof a.state === "string" ? a.state : "", about: `${a.rule ?? ""} ${a.observed ?? ""}` }),
      { title: "Cure period", text: `The letter gives ${noticeCureDays(typeof a.state === "string" ? a.state : "", a.condo === true, a.cureDays)} days to fix it. If it is fixed, close the case in writing. If not, the next step is the hearing (where required), then the board's decision in writing.` },
      { title: "Send it, or let us run it", text: "Send it from your own email and keep the photo and the date. Or use the form under the letter: we send it when you approve, follow every date, and carry it through the hearing, the decision, the account and the court papers." },
    ];
  },
  recipient: "Owner email (copy the manager)",
  fields: [
    STATE,
    { key: "condo", kind: "check", label: "The community is a condominium.", about: "true if the community is a condominium", when: (a) => typeof a.state === "string" && hasSeparateCondoRule(a.state) },
    { key: "owner", kind: "text", exact: true, label: "The owner's name, if you want it on the letter", about: "the owner's name, if said" },
    { key: "unit", kind: "text", exact: true, label: "The owner's unit or address", about: "the owner's unit or address, if said" },
    { key: "rule", kind: "text", long: true, label: "The rule, in a sentence (e.g. trash bins must be stored out of sight except on collection day)", about: "the rule that was broken, in the board's words", required: true, ask: "Which rule was broken?" },
    { key: "section", kind: "text", exact: true, label: "Where the rule is written (e.g. Rules section 4.2)", about: "the section of the rules, declaration or bylaws where the rule is written, exactly as said", required: true, ask: "Which section of your rules or declaration is it in?" },
    { key: "observed", kind: "text", long: true, label: "What was observed", about: "what was observed, as plain facts: what, where, by whom if said", required: true, ask: "What was seen, and where?" },
    { key: "observedOn", kind: "text", label: "Date it was observed (e.g. December 3)", about: "the date it was observed", required: true, ask: "On what date was it seen?" },
    { key: "cureDays", kind: "text", label: "Days to fix it (blank: we use your state's record if it has one, otherwise 14)", about: "number of days the board gives to correct it, if said" },
    { key: "adopted", kind: "check", label: "The board adopted this rule (and the fine schedule, if any) and notified owners.", about: "true only if the person said the rule was adopted by the board and sent or published to owners" },
    { key: "fineAmount", kind: "text", exact: true, more: true, label: "Fine in your adopted schedule for this rule, if any (e.g. 50)", about: "the fine amount from the adopted fine schedule, only if the board gave one", when: (a) => a.adopted === true },
    { key: "manager", kind: "text", more: true, label: "Community manager to copy (name)", about: "the community manager's name, if said" },
    { key: "contact", kind: "text", exact: true, label: "How the owner can reach you (an email or phone)", about: "how the owner can reach the board, if said" },
    ...SIGN.filter((f) => f.key !== "home"),
    { key: "role", kind: "text", label: "Your role (e.g. President)", about: "the sender's role such as President or Manager, if said" },
  ],
  subject: "Notice of a possible rule violation",
  // 抄送管理公司由业主那边的邮箱客户端写在信里，不抄送 FretGone：这封信与我们无关。
  note: (a) => (a.adopted === true ? (filingOf(a)?.first ?? null) : "Tick that the board adopted this rule and notified owners before you send it: without that, a notice or fine may not hold."),
  letter: (a) => {
    const v = texts(a, "state", "owner", "unit", "rule", "section", "observed", "observedOn", "cureDays", "fineAmount", "hoaName", "name", "role", "manager", "contact");
    return boardViolationNoticeLetter({ ...v, ...checks(a, "condo", "adopted") });
  },
};
