import { assessmentPlan, budgetQuestion, planNotes } from "@/workers/gmail/special-assessment-rules.mjs";
import { assessmentNoticeLetter } from "@/workers/gmail/special-assessment-letter.mjs";
import { STATE } from "../common";
import { type Answers, checks, type FeatureField, type FeatureManifest, SIGN, texts } from "../types";

// 董事会这一侧：大修没钱，要向全体业主摊派（2026-12-23）。起因：r/HOA gy0g9g，伊州 8 户自管公寓的新会长要摊派 9000 美元修砌体，
// 上次修屋顶已把储备金用光，章程写要 67%，他分不清是到场的 67% 还是全体的 67%，怕投不过、楼接着坏。原来网站只能出一封给董事会的议案（board-proposal）。
// 信里要紧的三件：每户多少钱、哪天交；要多少票、按谁算、不投票算什么；不通过会怎样。各州规则和出处在 workers/gmail/special-assessment-rules.mjs，都读过条文；没读到的州只按他们自己的文件。
// 信下面的表单替董事会跑到底：每户一条链接看自己那份、投票或打印签名票，按户计票，缴款信要过半数董事点头，到期前提醒、逾期通知、分期、收款账、花了多少的交代。
const n = (a: Answers, k: string) => Number(String(a[k] ?? "").replace(/[$,%\s]/g, "")) || 0;
export const planFor = (a: Answers) => assessmentPlan({
  state: String(a.state ?? ""), kind: a.condo === true ? "condo" : "hoa", total: n(a, "total"), other: n(a, "other"), budget: n(a, "budget"), homes: n(a, "homes"),
  improvement: a.improvement === true, docs: String(a.docs ?? ""), docsPct: n(a, "docsPct"), docsBase: String(a.docsBase ?? ""), quorumPct: n(a, "quorum"), docsEmergency: a.docsEmergency === true,
});
const vote = (a: Answers) => a.docs === "vote";

export const specialAssessmentVote: FeatureManifest = {
  id: "special-assessment-vote",
  title: "You are on the board: raise the money for a big repair",
  what: "For a board that needs a special assessment (reserves are short for a roof, masonry, a pool, a road). Writes the notice to all owners: what it is for, the total, each home's share, when it is due, how many votes it takes and whether that is counted against all homes or only those who vote, and what happens if it fails. Then runs it: a private page for each home, votes or signed ballots counted per home, the payment letter once the directors approve, installments, reminders, past due notices, the payment record and a closing letter on what was spent. Knows the state rules on owner votes and emergencies.",
  example: "I'm Ann Lee, the new president of Oak Court Condominium in Illinois, 8 units, self-managed. We need $9,000 for tuck-pointing because mortar is falling out of the north wall, and a roof last year used up the reserves. Our declaration says a separate assessment needs 67% of the owners. If it fails, water gets into the walls. Checks go to our treasurer, and we would like it due March 1, 2027 in three monthly payments.",
  audience: "board",
  hidden: true, // 给网站 AI 读的说明（挑功能的提示、栏位解释、内行卡）要 jimmy 先点头（2026-12-22）；点头前只在首页和页面上用
  card: { group: "money", button: "Raise the money for a big repair", text: "Write the special assessment notice, then let us run it: each home's share, the vote counted by the right rule, payment dates, reminders and the account. You approve each letter." },
  steps: (a) => {
    const p = planFor(a);
    const pct = p.mode === "board" ? "The board decides, after telling the owners" : p.mode === "approve" ? "Owners have to approve it" : "Owners can reject it";
    return [
      { title: pct, text: planNotes({ ...a, state: String(a.state ?? "") }, p).slice(0, 3).join(" ") },
      { title: "Tell every home its own number", text: `Owners say yes to a share, a date and a reason, not to a total. Give at least ${p.noticeMin} days before the meeting${p.noticeStated ? `, which ${p.law} sets` : ""}.${p.mode === "approve" && p.base === "all" ? " Homes that do not vote count against you, so the real work is reaching them. We remind them and show you who is missing." : ""}` },
      { title: "If it cannot wait", text: p.emergency ? `${p.emergency.law ? `${p.emergency.law} lets the board act without the vote${p.emergency.only ? ` for ${p.emergency.only}` : " in an emergency"}.` : "The board may act first if your documents allow it."} Get an engineer or contractor to say so in writing, and use the money only for that.` : "We found no emergency shortcut in your state’s law. Check whether your documents have one, and get the danger in writing from an engineer." },
      { title: "Then collect it", text: "The payment letter goes out after more than half of the directors approve it. We remind each home before its dates, offer a payment plan before any late step, and keep the account. We do not hold the money." },
    ];
  },
  recipient: "All owners’ emails",
  fields: [
    STATE,
    ...([
    { key: "condo", kind: "check", label: "The community is a condominium." },
    { key: "project", kind: "text", label: "What the money is for (e.g. tuck-pointing the north wall)", required: true, ask: "What does the money need to pay for?" },
    { key: "reason", kind: "text", long: true, label: "Why it is needed now" },
    { key: "ifNot", kind: "text", long: true, label: "What happens if it is not done" },
    { key: "total", kind: "text", exact: true, label: "Total cost (e.g. 9000)", required: true, ask: "What does the work cost in total?" },
    { key: "reserves", kind: "text", exact: true, label: "Amount coming from reserves, if any" },
    { key: "homes", kind: "text", exact: true, label: "Number of homes", required: true, ask: "How many homes are in the association?" },
    { key: "docs", kind: "choice", label: "What do your governing documents say about a special (or separate) assessment?", options: [{ id: "vote", label: "Owners must vote" }, { id: "none", label: "The board may do it alone" }, { id: "silent", label: "Nothing, or I am not sure" }] },
    { key: "docsPct", kind: "text", exact: true, label: "The percentage they ask for (e.g. 67). Leave empty for a simple majority", when: vote },
    { key: "docsBase", kind: "choice", label: "Counted against", when: vote, options: [{ id: "all", label: "All homes (“of the owners”, “of the total votes”)" }, { id: "voting", label: "Only those who vote (“of those present”, “of the votes cast”)" }] },
    { key: "quorum", kind: "text", exact: true, more: true, label: "Percentage of votes needed for a quorum, if your documents set one", when: vote },
    { key: "budget", kind: "text", exact: true, label: "The association’s yearly budget", labelFor: (a) => `The association’s total yearly budget. ${budgetQuestion(String(a.state ?? ""))}`, when: (a) => Boolean(budgetQuestion(String(a.state ?? ""))) },
    { key: "other", kind: "text", exact: true, more: true, label: "Other special assessments already charged this year, in total" },
    { key: "improvement", kind: "check", more: true, label: "This adds something new or an upgrade. It is not a repair or replacement." },
    { key: "emergency", kind: "check", more: true, label: "This is an emergency that cannot wait for a vote." },
    { key: "emergencyWhy", kind: "text", long: true, more: true, label: "Why it cannot wait, why it was not foreseen, and which professional said so", when: (a) => a.emergency === true },
    { key: "docsEmergency", kind: "check", more: true, label: "Our governing documents let the board act alone in an emergency.", when: (a) => a.emergency === true },
    { key: "dueText", kind: "text", label: "First payment due (e.g. March 1, 2027)" },
    { key: "installments", kind: "text", exact: true, label: "Number of monthly payments (blank: one payment)" },
    { key: "howToPay", kind: "text", label: "How to pay (e.g. a check to the treasurer)" },
    { key: "contact", kind: "text", exact: true, label: "How owners can reach you" },
    { key: "role", kind: "text", label: "Your role (e.g. President)" },
    ] as Omit<FeatureField, "about">[]).map((f) => ({ ...f, about: f.label }) as FeatureField),
    ...SIGN.filter((f) => f.key !== "home"),
  ],
  subject: "Proposed special assessment",
  lawSwept: true,
  watch: false,
  note: (a) => {
    const p = planFor(a);
    if (a.emergency === true && !p.emergency) return "We found no emergency exception for this in your state, so the letter keeps the vote. Tick the box if your documents have one.";
    return vote(a) && !a.docsBase ? "We count the percentage against all homes because you have not said which words your documents use. If they say “of those present” or “of the votes cast”, change it." : null;
  },
  letter: (a) => assessmentNoticeLetter({
    ...texts(a, "project", "reason", "ifNot", "dueText", "howToPay", "contact", "hoaName", "name", "role", "emergencyWhy"), ...checks(a, "emergency"),
    total: n(a, "total"), reserves: n(a, "reserves"), homes: n(a, "homes"), installments: n(a, "installments"),
  }, planFor(a)),
};
