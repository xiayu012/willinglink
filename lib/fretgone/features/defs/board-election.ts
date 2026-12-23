import { boardElectionLetter, ELECTION_PROBLEMS } from "@/workers/gmail/board-election.mjs";
import { meetingAsks, meetingPageForNeighbors } from "@/workers/gmail/annual-meeting-ready.mjs";
import { calendarAsks } from "@/workers/gmail/election-calendar.mjs";
import { STATE } from "../common";
import { standingLaw } from "@/workers/gmail/election-standing.mjs";
import { choicesOf, lists, SIGN, texts, type Answers, type FeatureManifest } from "../types";

const standing = (a: Answers) => Array.isArray(a.problems) && a.problems.includes("standing");
const tossed = (a: Answers) => Array.isArray(a.problems) && a.problems.includes("tossed");
// 没被作废选票、也没被挡参选时，才是“年会快到了”这一种；那两种各有自己的信。
const soon = (a: Answers) => Array.isArray(a.problems) && a.problems.includes("annual_meeting_coming_up") && !tossed(a) && !standing(a);
// 候选人已经报名、日子却越推越紧（2026-12-23，si745k）。
const squeezed = (a: Answers) => Array.isArray(a.problems) && a.problems.includes("squeezed") && !a.problems.includes("recall") && !soon(a) && !tossed(a) && !standing(a);
const meeting = (a: Answers) => texts(a, "day", "past", "seats", "rule", "running", "hoaName", "name", "home");
const TWO_LAWS = ["Florida", "Ohio"];

// 董事会选举：通知、提名、选票和选举记录（2026-12-17，语义近邻约 1,000 个帖子）。没有后台流程：业主从自己的邮箱发。加州引读过原文的 Civil Code §5105、§5115、§5125、§5145。
export const boardElection: FeatureManifest = {
  id: "board-election",
  title: "The board election was not run fairly",
  what: "No notice or notice that came too late, no way to run or nominate, doubts about ballots or proxies, or no election records: ask in writing for the election rules and inspector, nomination deadline and candidates, when and where ballots are counted, and to inspect ballots; California owners get the election rules. Also when a recall vote is already set and nobody will say who runs it, how ballots work, or what happens without a quorum. Also when the board says open violations or a balance mean you cannot run or vote: get your standing settled in writing before the meeting, with the state law where one limits that. Also when votes were thrown out or a result was set aside: keep the ballots, get the count for each candidate, and make them show the rule, with your own election rules quoted. Also when the annual meeting is days away and you want the books open, the last vote's count read out and every seat filled by the owners: a letter to the board, and one page for every home with what to say at the meeting.",
  example: "In Nevada our board election on October 9 was announced only four days ahead, and the ballots were never counted in front of owners. I want the election rules, the inspector's name, the nomination deadline and candidate list, and a chance to inspect the ballots. I'm Priya Raman at 530 Juniper Ridge Drive, Sierra Vista HOA.",
  pickNote: "If they are running or want to win the coming election, also offer_feature petition: its win-a-board-election choice gathers signed proxies or ballots from neighbors. Asking questions alone does not win it. When violation notices arrive just before an election and could keep someone off the ballot, this letter (standing) comes before violation-response. When ballots were disqualified or an election is being run again, tick tossed even if they also doubt the count. To ask for a new election, or in California for the one-year court path, use hold-election.",
  audience: "owner",
  card: { group: "money", button: "Ask about the election", text: "Almost no notice, no way to run, ballots or proxies you doubt, or no election records? Ask in writing for the election rules and inspector, the nomination deadline and candidate list, when and where ballots are counted, and to inspect the ballots. In California we cite the election rules." },
  steps: (a) => {
    const state = a.state;
    if (standing(a)) return [
      { title: "Fix it and photograph it now", text: "Do every item on the list, even a silly one, and photograph each one finished. An item that is done is hard to use against you." },
      { title: "Send it so you can prove it arrived", text: "Email the letter with the photos, and send a paper copy by certified mail. Bring the receipt and a full set to the meeting. Each candidate sends their own." },
      ...(typeof state === "string" ? standingLaw(state, typeof a.kind === "string" ? a.kind : "").map((x) => ({ title: `In ${state}`, text: x.law })) : []),
      { title: "Win the vote too", text: "Being on the ballot is only half of it. Use “Remove directors or call a vote” to collect signed proxies or ballots from neighbors." },
    ];
    if (tossed(a)) return [
      { title: "Save the ballots and get the count", text: "The letter asks the inspector to keep everything, including the votes that were set aside, and to give the count for each candidate and the rule used. Send it now: time limits to challenge an election can be short." },
      { title: "Let neighbors sign it", text: "The owners whose votes were thrown out have the same question. A button under the letter gives you a signing link, one signature per home." },
      { title: state === "California" ? "California: a court can void the result" : state === "Florida" ? "Florida HOA: 60 days to challenge" : "Check the time limit in your state", text: state === "California" ? "Within one year of the results. If you show the election rules were not followed, the court must void the result unless the association proves it made no difference. Superior court, or small claims court if the amount fits." : state === "Florida" ? "For a homeowners' association, a challenge to the election must start within 60 days after the results are announced. Condominiums have a different process." : "Asking in writing does not stop the clock for a court challenge." },
      { title: "If there is a repeat vote, win it too", text: "Collect signed proxies or ballots with “Remove directors or call a vote”. Taking part does not mean you accept that the first vote was void, and the letter says so." },
    ];
    if (soon(a)) return [
      { title: "Send the letter today", text: "It asks the board to do a few simple things at or before the meeting. Bring a printed copy, and your bylaws." },
      { title: "Get the page to every home", text: "The owners at the meeting decide, not the board. Print the second page and leave one at every door, and post it in your neighborhood group. Tick off each home on a list." },
      { title: "Collect signed proxies", text: "Neighbors who cannot come can count too, where your documents and your state allow proxies. “Remove directors or call a vote” gives them a page to sign and counts the homes for you.", href: "/#special-meeting-preview" },
      { title: "At the meeting", text: "Ask different neighbors to read one line each from the page. Write down the numbers that are read out, who counted, and every question that got no answer." },
      { title: "If they refuse", text: "The day after, ask in writing how the change was adopted, with “The board changed a rule without asking owners”, and for the records they would not show.", href: "/#rules-vote-preview" },
    ];
    if (squeezed(a)) return [
      { title: "Send the letter now", text: "It asks the board to put every candidate on the ballot, finish any late step and send the ballots out. Raise a missed step before the meeting, in writing, so nobody can say you waited to see who won." },
      { title: "Start collecting votes today", text: "Do not wait for the association’s mailing. “Remove directors or call a vote” has a choice for winning a board election: it gives neighbors a page to sign, counts homes and reminds them.", href: "/#special-meeting-preview" },
      { title: "A late step may not move the date", text: `Plan to win on the date that is set. If the board does correct the step and moves the meeting, ask neighbors to sign again if the date on the form no longer matches.${state === "Florida" && a.kind !== "condo" ? " For a homeowners' association, a challenge to the election must start within 60 days after the results are announced." : ""}` },
      { title: "If too few homes take part", text: "Ask at the meeting for the new date, time and place to be announced before anyone leaves, and keep collecting." },
    ];
    return [
      { title: "Ask for the rules, the notice and the records", text: "The letter asks for the written election rules and the name of the inspector, the nomination deadline and candidate list, when and where ballots are returned and counted, and to inspect the ballots and proxies if you have questions." },
      { title: state === "California" ? "California sets election notice and ballot rules" : state === "Florida" ? "Florida sets who can run and how notice goes out" : state === "Texas" ? "Texas: directors must be elected by the owners" : "Put it in writing", text: state === "Florida" && a.kind === "condo" ? "Condominium law (chapter 718) sets how directors are elected, by ballot. We cite it." : state === "Texas" ? "For a property owners' association (Property Code chapter 209): a director whose term has expired must be elected by the owners, not reappointed; larger associations must ask for candidates before ballots go out; owners get 10 to 60 days' notice of an election at a meeting. We cite it." : state === "Florida" ? "For a homeowners' association (chapter 720): members may run and nominate themselves, the election follows the governing documents, owners get at least 14 days' notice of the meeting, a proxy is good for one meeting only, and a challenge must start within 60 days of the results. We cite it." : state === "California" ? "Notice of the nomination deadline and of the ballot count 30 days ahead, no rule that stops a member from nominating themself, and ballots open to inspection on written request if the election is challenged. We cite it." : "We ask the board to put the rules, dates and candidate list in writing." },
      { title: "Still nothing?", text: "Ask for the records or call a special meeting with the tools already on this page." },
    ];
  },
  recipient: "Board and manager emails",
  fields: [
    STATE,
    { key: "kind", kind: "choice", label: "What kind of community is it?", about: "hoa for a homeowners association of houses or townhomes, condo for a condominium; only if the person said which", options: [{ id: "hoa", label: "HOA (houses or townhomes)" }, { id: "condo", label: "Condo" }], when: (a) => TWO_LAWS.includes(String(a.state)) || (standing(a) && typeof a.state === "string" && (standingLaw(a.state).length > 1 || (standingLaw(a.state, "hoa").length > 0 && !standingLaw(a.state, "condo").length))) },
    { key: "problems", kind: "choices", label: "What is wrong (tick all that apply)", about: "what was wrong with the election; notice when owners got none or almost none, late when a notice did come but too close to the sign-up deadline or the meeting; squeezed when candidates did sign up but the committee, ballots or proxies come so late that little time is left to reach owners; recall when a vote or meeting to remove directors is already set and how it will be run is unclear; tossed when ballots or candidates were disqualified, or a result was set aside, overturned or is being run again; standing when open violations, fines or a balance are used, or may be used, to keep someone from running or voting", options: choicesOf(ELECTION_PROBLEMS as Record<string, string>) },
    { key: "when", kind: "text", label: "Date of the meeting or vote (e.g. April 19)", about: "only the calendar date of the election, meeting or vote (April 19); leave out when the person did not give a date, and never work one out", when: (a) => standing(a) || tossed(a) || squeezed(a) || (Array.isArray(a.problems) && a.problems.includes("recall")) },
    { key: "votes", kind: "text", long: true, label: "What the vote was, as far as you know (e.g. about 170 for our two candidates, 40 for the president)", about: "the vote numbers the person gave, with their words about and roughly kept", when: tossed },
    { key: "claimed", kind: "text", long: true, label: "The reason they gave (e.g. nobody nominated them from the floor)", about: "the reason the inspector, manager or board gave for setting votes or the result aside, short; several if it changed", when: tossed },
    { key: "rule", kind: "text", long: true, exact: true, label: "What your election rules or bylaws say about it, if you have the words", about: "the sentence of the association's own rules that allows those votes, copied word for word from what the person quoted", when: (a) => tossed(a) || soon(a) || squeezed(a) },
    { key: "calendar", kind: "text", long: true, label: "How this year’s dates compare with past years", about: "the dates of this year’s election steps next to the dates of past years, as the person gave them, in one to three neutral sentences", when: squeezed },
    // 新栏位给 AI 的说明直接用页面上的字，不另写一套（给模型读的文字，jimmy 没点头不新增）。
    { key: "day", kind: "text", label: "Day of the annual meeting (e.g. Thursday, May 1)", about: "Day of the annual meeting (e.g. Thursday, May 1)", when: soon },
    { key: "past", kind: "text", label: "An earlier vote whose count was never shown (e.g. 2025 vote on the covenants)", about: "An earlier vote whose count was never shown (e.g. 2025 vote on the covenants)", when: soon },
    { key: "seats", kind: "text", long: true, label: "What does not fit about the seats (e.g. the bylaws set one member-at-large and the newsletter lists five)", about: "What does not fit about the seats (e.g. the bylaws set one member-at-large and the newsletter lists five)", when: soon },
    { key: "running", kind: "text", label: "The seat you are running for, if you are (e.g. president)", about: "The seat you are running for, if you are (e.g. president)", when: soon },
    { key: "bar", kind: "choice", label: "What do they hold against you?", about: "violations for open or uncorrected violations, money for unpaid dues, fines or another balance", options: [{ id: "violations", label: "Open violations" }, { id: "money", label: "An unpaid balance" }], when: standing },
    { key: "open", kind: "text", long: true, label: "What they listed (e.g. a scrape on the garage door; moss behind a bush)", about: "the violations or charges they listed, short, as said", when: standing },
    { key: "done", kind: "text", long: true, label: "What you have already done (e.g. I repainted the door on January 9)", about: "what the person has already fixed or paid, with dates, written as I; only what is finished, never what they plan", when: standing },
    { key: "item", kind: "text", label: "A question you want answered in writing (e.g. the write-in candidate)", about: "one specific extra question, as a short noun phrase (the write-in candidate), if said; for a candidate who has had no confirmation: whether my application to run was accepted", when: (a) => !(Array.isArray(a.problems) && a.problems.includes("recall")) },
    ...SIGN,
  ],
  subject: (a) => (Array.isArray(a.problems) && a.problems.includes("recall") ? "Request: how the vote to remove directors will be run" : tossed(a) ? "Our election: keep the ballots, and send the count and the rule used" : soon(a) ? "Before our annual meeting: a few requests" : squeezed(a) ? "Our election: please settle these steps now" : standing(a) ? "Before the election: please confirm I may run and vote" : "Request: the board election rules, notice and records"),
  second: (a) => (soon(a) ? { title: "One page for every home: print it and leave one at each door", recipient: "Every home in the community", subject: "Our annual meeting: please come, and what we can ask", body: meetingPageForNeighbors(meeting(a)), watch: false } : null),
  joint: (a) => (squeezed(a) ? calendarAsks({ state: typeof a.state === "string" ? a.state : "", kind: typeof a.kind === "string" ? a.kind : "" }) : soon(a) ? meetingAsks(meeting(a)).map((x) => `${x}.`) : tossed(a) ? ["Keep every ballot, envelope, proxy and tally from the election, including the votes that were set aside, and confirm it in writing.", "Send all owners the number of votes for each candidate, with the votes that were set aside shown separately, and the exact provision used to set them aside.", "In any repeat election, send every owner a ballot listing every candidate, and give all candidates the same space in anything the association sends."] : standing(a) ? ["Use one written standard for who may run and vote, and apply it to every owner, including the current directors.", "Tell each owner found ineligible, with the reason, before the meeting.", "Let anyone whose standing is still disputed run and vote, and keep those ballots apart so the result can be checked."] : []),
  letter: (a) => boardElectionLetter({ ...a, ...lists(a, "problems") }),
};
