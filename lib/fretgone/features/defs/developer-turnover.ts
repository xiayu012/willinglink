import { CONTROL_KIND_STATES, CONTROL_YEAR_STATES, controlFact, controlRule } from "@/workers/gmail/developer-control.mjs";
import { controlStatus, developerTurnoverLetter, TURNOVER_PROBLEMS, turnoverJointItems, turnoverNote, yearOf } from "@/workers/gmail/developer-turnover.mjs";
import { STATE } from "../common";
import { type Answers, choicesOf, lists, SIGN, texts, type FeatureManifest } from "../types";

// 开发商还控制着 HOA，业主想接手（2026-12-17，语义近邻约 1,700 个帖子）。业主从自己的邮箱发，没有后台流程。
// 2026-12-23（r/HOA 1x0vyuw，德州，剩不到 15 块地，董事会是开发商一家）：问已卖多少户、共规划多少户，按本州条文算出业主该选几席、哪天前选（developer-control.mjs，56 个辖区查过）。
// 到了节点：信里要求办选举，下面接现成的联名信和选举凑票。没到：照实说还差几户。没有这类规定的州：和原来一样只要移交安排。
const asksKind = (a: Answers) => typeof a.state === "string" && (CONTROL_KIND_STATES as string[]).includes(a.state);
const facts = (a: Answers) => ({ ...texts(a, "state", "homesSold", "homesPlanned", "boardSize", "markDate", "builtYear", "hoaName", "name", "home"), condo: asksKind(a) && a.condo === true });
// 没有按户数交权的法的州，户数只是顺带的，不等它。
const countMatters = (a: Answers) => typeof a.state !== "string" || Boolean(controlRule(a.state, false, yearOf(a.builtYear)) || controlRule(a.state, true, yearOf(a.builtYear)));
// 华盛顿州、田纳西公寓：现行法只管某年以后设立的小区，所以多问一句哪年建的（2026-12-23，r/HOA bunkv9：2007 年的小区）。
const yearMatters = (a: Answers) => typeof a.state === "string" && (CONTROL_YEAR_STATES as string[]).includes(a.state) && (a.state !== "Tennessee" || a.condo === true);
const reached = (a: Answers) => controlStatus(facts(a)).now;

export const developerTurnover: FeatureManifest = {
  id: "developer-turnover",
  title: "The developer still controls the HOA",
  what: "The developer still picks the board. Say how many homes are sold and how many are planned: many states give owners board seats at a set share. The letter asks the developer to hold that election by a date, or says how many homes are left, and asks for the handover plan, the directors, the budget and the recorded documents.",
  example: "I have owned in Texas since June 2023, and the developer still appoints every director at Sunrise Pines HOA. About 186 of the 200 planned homes are sold and the board has three directors, none of them elected by us. The promised clubhouse and pool are still unfinished. I'm Kevin Doyle at 77 Pine Needle Court, Sunrise Pines HOA.",
  audience: "both",
  lawSwept: true,
  card: { group: "money", button: "Get owners on the board", text: "The developer still picks the board? In many states owners elect directors once enough homes are sold. Tell us how many are sold and planned, and the letter asks for that election by a date. Neighbors can sign too." },
  steps: (a) => {
    const law = typeof a.state === "string" ? controlFact(a.state, asksKind(a) && a.condo === true, 0, yearOf(a.builtYear)) : "";
    return [
      { title: "Count the homes", text: "Tell us how many homes are sold and how many the developer plans in all. A rough count is fine, and you do not need any papers." },
      { title: reached(a) ? "Ask for the owners' election" : "Ask for the handover plan", text: reached(a) ? "The letter asks the developer to hold it by a date and to tell every owner how to run. It also asks who the directors are, for the budget and for the recorded documents." : "The letter asks when owners get their seats, who the directors are, and for the budget and the recorded documents." },
      { title: "Do it together", text: "Neighbors can sign the same request below. Once there is an election, gather their votes and candidates there too." },
      ...(law ? [{ title: `In ${a.state}`, text: law }] : []),
    ];
  },
  block: "owner-seats",
  recipient: "Developer and manager emails",
  fields: [
    STATE,
    { key: "condo", kind: "check", when: asksKind, label: "My home is a condominium.", about: "true if the home is a condominium or condo unit" },
    { key: "builtYear", kind: "text", when: yearMatters, label: "Year the community was started (e.g. 2007)", about: "the year the community or its association was created or its first homes were built, a four-digit year; a rough year is fine", required: true, requiredWhen: yearMatters, ask: "A different law covers older communities, so about what year was yours started?" },
    { key: "homesSold", kind: "text", label: "Homes sold so far (e.g. 186)", about: "how many homes or lots have been sold to people other than the developer or a builder, digits only; a rough number is fine. If they say how many are left and how many there are in all, give the difference", required: true, requiredWhen: countMatters, ask: "Roughly how many homes have been sold so far, not counting lots a builder bought to resell?" },
    { key: "homesPlanned", kind: "text", label: "Homes planned in all, every phase (e.g. 200)", about: "how many homes or lots the developer plans in the whole community, every phase included, digits only; a rough number is fine", required: true, requiredWhen: countMatters, ask: "And about how many homes are planned in all, counting every phase?" },
    { key: "problems", kind: "choices", label: "What is wrong (tick all that apply)", about: "what is wrong", options: choicesOf(TURNOVER_PROBLEMS as Record<string, string>) },
    { key: "boardSize", kind: "text", label: "Number of directors on the board (e.g. 3)", about: "how many directors the board has, digits only, if said" },
    { key: "markDate", kind: "text", exact: true, more: true, when: (a) => { const s = reached(a); return !!s && s.within !== "once" && s.within !== "before"; }, label: "Closing date of the sale that reached the mark, if you know it", labelFor: (a) => `If you know it, the day home number ${controlStatus(facts(a)).mark} was sold (e.g. June 3, 2026)`, about: "the full date on which enough homes had been sold to give owners seats, only if the person gave that date" },
    { key: "since", kind: "text", label: "Since when you have owned (e.g. March 2023)", about: "since when the person has owned, if said" },
    ...SIGN,
  ],
  subject: (a) => (reached(a) ? "Request: hold the owners' election the law calls for" : "Request: a plan to hand the association over to the owners"),
  note: (a) => turnoverNote(facts(a)),
  joint: (a) => (typeof a.state === "string" && a.state ? turnoverJointItems(facts(a)) : []),
  letter: (a) => developerTurnoverLetter({ ...facts(a), ...texts(a, "since"), ...lists(a, "problems") }),
};
