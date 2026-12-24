import { groupQuoteLetter, plannedJointItems, rulesVoteLetter, RULES_PROBLEMS } from "@/workers/gmail/rules-vote.mjs";
import { boughtPapersJointItems, boughtPapersLetter, closingFileLetter } from "@/workers/gmail/bought-papers.mjs";
import { AMENDMENT_CONDO_ONLY, amendmentLaw } from "@/workers/gmail/amendment-recorded.mjs";
import { ruleFiling } from "@/workers/gmail/rules-recorded.mjs";
import { LATE_FEE_SPLIT } from "@/workers/gmail/late-fee-limits.mjs";
import { PAY_TERMS_STEPS, payTerms, payTermsJointItems, payTermsLetter } from "@/workers/gmail/pay-terms.mjs";
import { CAMERA_STEPS, cameraRule, cameraRuleJointItems, cameraRuleLetter } from "@/workers/gmail/camera-rule.mjs";
import { CAMERA_STATES } from "@/workers/gmail/security-camera.mjs";
import { budgetToo, budgetWithoutQuorum, challengeLimit, nextMeetingNote, noQuorumJointItems, noQuorumLetter, noQuorumSteps } from "@/workers/gmail/no-quorum.mjs";
import { STATE } from "../common";
import { HOME_LIMIT, OWN_VENDOR } from "@/workers/gmail/home-choice.mjs";
import { type Answers, checks, choicesOf, lists, SIGN, texts, type FeatureManifest } from "../types";

// 没经业主投票就改规则或章程（2026-12-17，语义聚类约 400 个帖子）。没有后台流程：只要求说明这条规则是怎么通过的，并在说明之前暂缓执行；业主从自己的邮箱发。
/* 2026-12-23（读帖 1atib6i）：董事会要业主退掉自己签的公司。两个勾只决定要不要多说那几句和引哪条法。 */
const told = (a: Answers) => Array.isArray(a.problems) && (a.problems.includes("told") || a.problems.includes("planned"));
/* 2026-12-23（读帖 wrjehy）：买房时给的文件里没有这条规矩，写另一封，并给过户公司一封，理由在 bought-papers.mjs。 */
const papers = (a: Answers) => a.service !== true && Array.isArray(a.problems) && a.problems.includes("papers");
/* 2026-12-23（读帖 x4kyaz）：业主会人数不够，董事会说自己可以定。写另一封，另给全体业主一封凑人数，理由在 no-quorum.mjs。 */
const short = (a: Answers) => a.service !== true && !papers(a) && Array.isArray(a.problems) && a.problems.includes("noquorum");
const about = (a: Answers) => (typeof a.rule === "string" ? a.rule : "");
const stateOf = (a: Answers) => (typeof a.state === "string" ? a.state : "");
/* 2026-12-23（读帖 1mq4xyu）：改的是哪天交钱、迟几天算迟，写另一封，理由在 pay-terms.mjs。 */
const pays = (a: Answers) => a.service !== true && !told(a) && !papers(a) && !short(a) && payTerms(typeof a.rule === "string" ? a.rule : "");
/* 2026-12-23（读帖 1xk9fbn）：禁止业主装摄像头，写另一封，直接给出更窄的规矩，理由在 camera-rule.mjs。 */
const cameras = (a: Answers) => a.service !== true && !pays(a) && !papers(a) && !short(a) && !(Array.isArray(a.problems) && a.problems.includes("told")) && cameraRule(typeof a.rule === "string" ? a.rule : "");
const splits = (t: Record<string, object>, state: string) => Boolean(t[state]);

export const rulesVote: FeatureManifest = {
  id: "rules-vote",
  title: "The board changed a rule without asking owners",
  what: "A new rule or an amendment you never voted on: ask the board in writing for its full text, the date and the meeting or ballot, the notice sent, the vote result and the number needed, and the recorded copy, and not to enforce it until then. Also when a board only says something is not allowed (guests, family staying, hiring your own trash or internet company) and shows nothing in writing, or plans to adopt a new restriction: make it name the provision in force today or confirm there is none, and put any change to all owners. Also when the due date for dues moved or a late fee now starts sooner: one corrected notice to every home. Also when owners' own security cameras are banned: wording for a narrower rule, and no fines until the board votes on it. Also when the association enforces rules that were not in the documents it gave you when you bought: it must name each document and its recording number, and a second letter asks the closing or title company what was on record that day. Also when too few owners came to the owners' meeting and the board says it can now pass the rules or the budget itself: which items the owners decide, a new meeting date, and a second letter that asks every owner to come or send a proxy.",
  example: "On September 22, 2024, the Lakeshore Villas board in Florida added a rule banning flags and holiday decorations left up more than 30 days, and I never received a notice or ballot about a vote on it. I want the full text of the rule, the date and meeting it was adopted at, the notice that was sent, the vote count and the number needed to pass, and a copy of the recorded amendment, and I ask that it not be enforced until then. My name is Helen Brandt, 741 Heron Point Drive, Lakeshore Villas Homeowners Association.",
  audience: "owner",
  card: { group: "money", button: "Ask how it was adopted", text: "A new rule or an amendment you never voted on? Ask the board in writing for its full text, the date and the meeting or ballot, the notice owners were sent, the vote result and the number needed, and the recorded copy, and not to enforce it until then." },
  steps: (a) => a.service === true ? [
    { title: "Keep your service for now", text: "Do not cancel until you see the provision. Check your contract for its end date and what leaving early costs." },
    { title: "Ask which words cover your own home", text: "A line about contracts the association signs is not the same as a limit on what you buy. The letter asks for the section, and offers to fix trucks, noise or containers if that is the real problem." },
    { title: "Bring the others who hired a company", text: "Use the button under the letter to let them sign the same request. Send the second letter to the company for one price and one service day for all of you, which also answers a worry about traffic." },
    { title: "Take the price to every owner", text: "When you have it, send it to all owners with Ask every owner what they prefer: keep things as they are, or one company for everyone. Then put the result on the board's agenda. If the board wants a real ban, it may have to change the declaration, which owners vote on." },
  ] : papers(a) ? [
    { title: "Ask where each rule comes from", text: "A change to the declaration, a bylaw and a rule the board made are not the same thing. The letter asks for the document, the section and the recording number of each." },
    { title: "Check the county yourself", text: "With a recording number, the county recorder can look a document up and sell you a certified copy, even if its website is behind. If the clerk has no such number, tell the board in writing." },
    { title: "Send the second letter to your closing company", text: "It searched the county's records before you bought. Its answer shows what was on record that day, and whether your title policy may cover a miss." },
    { title: "Bring in owners who got the same papers", text: "Anyone who bought around the same time was probably given the same incomplete set. The button under the letter lets them sign a request for one complete set and one start date for every home." },
    { title: "If the documents turn out to be valid", text: "A recorded document can apply to you even if nobody showed it to you. Then the start date, equal treatment and a vote to change the rule are what you can still ask for." },
  ] : short(a) ? noQuorumSteps(about(a), stateOf(a), a.condo === true) : pays(a) ? PAY_TERMS_STEPS : cameras(a) ? CAMERA_STEPS : [
    { title: "Ask how the rule was adopted", text: "The letter asks for the full text, the date and the meeting or ballot, the notice owners were sent, the vote result and the number needed, and the recorded copy." },
    { title: "Ask to pause enforcement", text: "It asks the association not to enforce the rule against you until it shows how it was adopted, and for the provision of the governing documents that allows it. If your state says a rule must be recorded, or sent to owners, before it counts, and you pick the state, the letter names that law." },
    ...(Array.isArray(a.problems) && a.problems.includes("planned") ? [{ title: "If it goes to a vote, count back from the date", text: "Open \u201cRemove directors or call a vote\u201d and choose \u201cCount votes on a proposal\u201d. With the meeting date you get the days to hand out proxy forms and chase them, a form that takes back an earlier proxy, and a count of the signed forms in hand." }] : []),
    { title: "Do it together", text: "A joint letter from several owners is harder to ignore: use the \"Do it together with your neighbors\" card. When the restriction is only planned, a button under the letter lets neighbors sign the same request. An amendment usually needs owners' votes, so in a small community a few signatures can decide it." },
  ],
  recipient: "Board and manager emails",
  fields: [
    { key: "problems", kind: "choices", label: "What is wrong with how it was adopted (tick all that apply)", about: "what is wrong with how it was adopted; told when the board or manager only said it and showed no written provision, planned when it is not adopted yet and they intend to adopt or vote on it; papers when the documents the person was given at purchase did not contain it; noquorum when an owners' meeting lacked a quorum and the board said it would decide by itself", options: choicesOf(RULES_PROBLEMS as Record<string, string>) },
    { key: "rule", kind: "text", label: "The rule or amendment (e.g. the new pet limit)", about: "what the rule or amendment is, short, in the person's words", required: true, ask: "Which rule or amendment is it?" },
    { key: "service", kind: "check", label: "It is about which company I hire for my own home (trash, internet, pest control).", about: "It is about which company I hire for my own home (trash, internet, pest control)." },
    { key: "inside", kind: "check", label: "It is about what we do inside our own home.", about: "It is about what we do inside our own home." },
    { key: "line", kind: "text", long: true, label: "The words they point to, copied from the document (optional)", about: "The words they point to, copied from the document (optional)", when: (a) => a.service === true || told(a) },
    { key: "trade", kind: "text", label: "What the company does for you (e.g. weekly recycling pickup)", about: "What the company does for you (e.g. weekly recycling pickup)", when: (a) => a.service === true },
    { key: "company", kind: "text", exact: true, label: "The company's name (optional)", about: "The company's name (optional)", when: (a) => a.service === true },
    { key: "homes", kind: "text", label: "How many homes use it or would like to (optional)", about: "How many homes use it or would like to (optional)", when: (a) => a.service === true },
    { key: "facts", kind: "text", long: true, label: "The facts that matter (e.g. we never rent the home or charge anyone)", about: "one or two sentences of plain facts that show how the home is used or why the restriction does not fit, written as I or we; no complaints about people", when: (a) => a.service === true || told(a) || short(a) || pays(a) || cameras(a) },
    { key: "boughtWhen", kind: "text", label: "When you bought (e.g. January 2021)", about: "when the person bought the home, if said", when: papers },
    { key: "documents", kind: "text", long: true, label: "What you were given (e.g. The manager gave me one 36-page document from 2000 with the declaration and bylaws)", about: "one sentence on which association documents they were given for the purchase and by whom, written as I or we", when: papers },
    { key: "found", kind: "text", long: true, label: "What turned up later, or what the county showed (e.g. In June 2022 the county's website listed nothing after 2000)", about: "one or two sentences of plain facts on documents that appeared later and on what the county records showed, with dates, written as I or we; no complaints about people", when: papers },
    { key: "meetingOn", kind: "text", label: "When the owners' meeting was (e.g. December 3)", about: "the date of the owners' meeting that lacked a quorum, if said", when: short },
    { key: "adoptedOn", kind: "text", label: "When it was adopted, if you know (e.g. October)", about: "when it was adopted, if said" },
    { ...STATE, required: false, ask: undefined, label: "Your state (optional; in a few states a rule must be recorded or sent to owners first)" },
    { key: "condo", kind: "check", label: "My home is a condominium.", about: "true if the home is a condominium or condo unit", when: (a) => typeof a.state === "string" && (ruleFiling(a.state) !== ruleFiling(a.state, true) || (short(a) && (Boolean(challengeLimit(a.state)) !== Boolean(challengeLimit(a.state, true)) || (budgetToo(a.rule) && budgetWithoutQuorum(a.state)?.law !== budgetWithoutQuorum(a.state, true)?.law))) || (papers(a) && (AMENDMENT_CONDO_ONLY.includes(a.state) || amendmentLaw(a.state)?.cite !== amendmentLaw(a.state, true)?.cite)) || (pays(a) && LATE_FEE_SPLIT.includes(a.state)) || (cameras(a) && CAMERA_STATES.includes(a.state)) || ((a.service === true || a.inside === true) && (splits(HOME_LIMIT, a.state) || splits(OWN_VENDOR, a.state)))) },
    ...SIGN,
  ],
  subject: (a) => (short(a) ? "Request: which items the owners decide, and a new meeting date" : papers(a) ? "Request: the source of rules that were not in my purchase documents" : cameras(a) ? "Request: replace the camera ban with a rule on where cameras point" : pays(a) ? "Request: one clear due date and late fee notice for every home" : a.service === true ? "Request: the provision that limits which company I may hire" : Array.isArray(a.problems) && a.problems.includes("told") ? "Request: the written provision for this restriction" : Array.isArray(a.problems) && a.problems.includes("planned") ? "Request: put this proposed restriction to all owners" : "Request: how this rule was adopted, and a hold on enforcing it"),
  second: (a) => (a.service === true ? { title: "To the company: one price for every home that wants it", recipient: "The company", subject: "Price for several homes in one community", body: groupQuoteLetter(texts(a, "trade", "company", "homes", "hoaName", "name", "home")), watch: false } : papers(a) ? { title: "To your closing or title company: what was on record that day?", recipient: "The closing or title company", subject: "Recorded documents on my home at closing", body: closingFileLetter(texts(a, "rule", "boughtWhen", "found", "name", "home")), watch: false } : short(a) ? { title: "To every owner: help the next meeting count", recipient: "Every owner's email (print it for the doors of the rest)", subject: "Our owners' meeting did not count: will you come to the next one?", body: nextMeetingNote({ ...texts(a, "rule", "meetingOn", "state", "hoaName", "name", "home"), ...checks(a, "condo") }), watch: false } : null),
  joint: (a) => short(a) ? noQuorumJointItems(about(a)) : papers(a) ? boughtPapersJointItems : pays(a) ? payTermsJointItems : cameras(a) ? cameraRuleJointItems : plannedJointItems(typeof a.rule === "string" ? a.rule : "", Array.isArray(a.problems) ? a.problems.map(String) : [], a.service === true),
  letter: (a) => short(a) ? noQuorumLetter({ ...texts(a, "rule", "meetingOn", "facts", "state", "hoaName", "name", "home"), ...lists(a, "problems"), ...checks(a, "condo") }) : papers(a) ? boughtPapersLetter({ ...texts(a, "rule", "boughtWhen", "documents", "found", "state", "hoaName", "name", "home"), ...checks(a, "condo") }) : (pays(a) ? payTermsLetter : cameras(a) ? cameraRuleLetter : rulesVoteLetter)({ ...a, ...lists(a, "problems"), ...checks(a, "condo", "service", "inside") }),
};
