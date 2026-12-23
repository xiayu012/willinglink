import { openMeetingsJointItems, openMeetingsLetter, MEETING_PROBLEMS, ownersMeetingNote } from "@/workers/gmail/open-meetings.mjs";
import { LAW_NOTES } from "@/workers/gmail/law-notes.mjs";
import { STATE } from "../common";
import { choicesOf, lists, SIGN, texts, type FeatureManifest } from "../types";

// 董事会不开会、不通知、不让旁听、不给会议记录（2026-12-17，语义近邻里这类帖子很多）。没有后台流程：业主从自己的邮箱发。加州多引读过原文的 Civil Code §§4910、4920、4925、4950。
export const openMeetings: FeatureManifest = {
  id: "open-meetings",
  title: "The board does not hold or announce meetings",
  what: "No meetings, no yearly owners' meeting or election, an election whose winners were never announced so nobody knows who is on the board, no notice, owners shut out, removed or muted from an online meeting, no minutes, or fines and liens nobody can find a rule for: ask the board in writing for the next meeting and agenda, to confirm owners may attend and speak, and for the last 12 months of minutes. When the board says open meetings would be chaos, the letter offers a format it can try once, and neighbors can sign the same request. California owners get the open meeting law.",
  example: "Since about June 2024, the board of Pinecrest Commons in Connecticut has not posted any meeting notice or agenda that I can find, and owners have been turned away when they showed up. No minutes have been shared with us in that time. My name is Marisol Vance, 67 Juniper Lane, Pinecrest Commons Homeowners Association.",
  audience: "owner",
  card: { group: "money", button: "Ask for open meetings", text: "No meetings, no notice, owners shut out, no minutes? Ask the board in writing for the next meeting and its agenda, to confirm owners may attend and speak, and for the last 12 months of minutes. In California we cite the open meeting law." },
  steps: (a) => {
    const state = a.state;
    return [
      { title: "Ask for the meeting, the notice and the minutes", text: "The letter asks the board for the date of its next meeting and its agenda, whether owners may attend and speak, and the minutes of the last 12 months." },
      {
        title: state === "California" ? "California requires open, noticed meetings" : state === "Florida" ? "Florida homeowners' associations must meet in the open" : state === "Texas" ? "Texas requires open board meetings with notice" : state === "North Carolina" ? "North Carolina gives owners a yearly meeting and a chance to speak" : "Put it in writing",
        text:
          state === "California"
            ? "Four days' notice with an agenda, owners may attend and speak, no decisions outside a meeting, and minutes within 30 days. We cite it."
            : state === "Florida"
              ? "For a homeowners' association (chapter 720): meetings are open to members, who may speak on agenda items; notice with the agenda is posted at least 48 hours ahead, and the minutes are open to you within 10 business days of a written request. We cite it. Condominiums fall under a different chapter that we have not cited, so the letter asks in plain words."
              : state === "Texas"
                ? "For a property owners' association (Property Code chapter 209): board meetings are open to owners, notice goes out at least 144 hours before a regular meeting and 72 hours before a special one, minutes are yours on written request, and fines, dues increases and the budget can only be voted on in an open, noticed meeting. We cite it. Condominiums fall under a different chapter that we have not cited."
                : state === "North Carolina"
                  ? "For a planned community (Chapter 47F): a members' meeting at least once a year with 10 to 60 days' notice and an agenda, a regular chance for owners to attend part of a board meeting and speak, and meeting records open to owners. We cite it. Condominiums fall under a different chapter that we have not cited."
                  : "We ask the board to say in writing when it meets, how owners are told, and to share the minutes.",
      },
      { title: "Closed design or spending committee?", text: state === "Florida" || state === "Arizona" || state === "Virginia" || state === "Washington" ? "Tick the committee box. Florida, Arizona, Virginia and Washington open-meeting rules reach certain committees, and we cite the one for your state." : "Tick the committee box and the letter asks when the committee meets, how owners attend, and for its minutes." },
      ...(Array.isArray(a.problems) && a.problems.includes("results") ? [{ title: "Find the names yourself too", text: "The association is usually a company registered with the state. Search its name on your secretary of state’s business page: the latest yearly filing often lists the officers. That gives you people to send this letter to." }] : []),
      ...(Array.isArray(a.problems) && a.problems.includes("annual") ? [{ title: "Reach every home, not only the board", text: "Send the second letter to every owner you have an email for, and leave a printed copy at the doors of the rest, not in the mailboxes. An annual meeting needs enough homes to count and someone willing to serve, so ask for both now." }] : []),
      { title: "Still nothing?", text: "Let neighbors sign the same request with the button under the letter. After that, owners can call a special meeting or vote on the directors with the tools already on this page." },
    ];
  },
  recipient: "Board and manager emails",
  fields: [
    // 没说州也出信，不带州法（2026-12-23，s4nbwy：等州，两封信都没写出来，网站自己在聊天里手写了一封带空格子的）。
    { ...STATE, required: false, ask: undefined },
    { key: "problems", kind: "choices", label: "What is wrong (tick all that apply)", about: "what is wrong with the board meetings", options: choicesOf(MEETING_PROBLEMS as Record<string, string>) },
    { key: "when", kind: "text", label: "Date of the meeting you were kept out of (e.g. May 3)", about: "the date of the meeting the person was removed, muted or locked out of, if said", when: (a) => Array.isArray(a.problems) && a.problems.includes("removed") },
    { key: "since", kind: "text", label: "Since when this has been going on (e.g. March 2024)", about: "since when this has been going on, a date or a short time only" },
    { key: "reason", kind: "text", label: "The reason the board gives for it (e.g. they do not want the meeting to turn into chaos)", about: "the reason the board gave for keeping meetings closed or owners muted, a short clause in the person's words; leave out if none was given" },
    { key: "bylaws", kind: "text", long: true, label: "Optional: what your documents say about meetings (e.g. the bylaws require an annual meeting every year with notice by mail)", about: "what the person says the bylaws or CC&Rs require about meetings, elections, minutes or the budget, in one sentence, with the section if given; only what they read or were shown" },
    { key: "help", kind: "check", label: "I would help set up the owners' meeting.", about: "true only if the person says they are willing to help or to serve", when: (a) => Array.isArray(a.problems) && a.problems.includes("annual") },
    ...SIGN,
  ],
  note: (a) => (a.state ? null : `${Object.keys(LAW_NOTES.open_meetings).sort().join(", ")} have laws on these meetings: choose your state and the letter adds what applies.`),
  second: (a) => {
    const body = ownersMeetingNote({ ...texts(a, "bylaws", "hoaName", "name", "home"), ...lists(a, "problems") });
    return body ? { title: "To every owner: will you come, will you help", recipient: "Every owner's email (print it for the doors of the rest)", subject: "Our annual owners' meeting: will you come?", body, watch: false } : null;
  },
  covers: (a) => (Array.isArray(a.problems) && (a.problems.includes("annual") || a.problems.includes("results")) ? [/\b(?:date|when)\b[^.]{0,60}\bannual\b/i, /\b(?:names?|terms?|who)\b[^.]{0,60}\b(?:directors?|board members?)\b/i] : []),
  subject: "Request: board meeting notice, attendance and minutes",
  joint: (a) => openMeetingsJointItems(lists(a, "problems").problems),
  letter: (a) => openMeetingsLetter({ ...a, ...lists(a, "problems") }),
};
