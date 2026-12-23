import { committeeMeetingNotice, committeeProcedure } from "@/workers/gmail/committee-meetings.mjs";
import { STATE } from "../common";
import { type Answers, SIGN, texts, type FeatureManifest } from "../types";

// 审批委员会开会的通知（2026-12-23，1189v1s）。理由和写法在 workers/gmail/committee-meetings.mjs。
const facts = (a: Answers) => texts(a, "committee", "when", "where", "online", "state", "hoaName", "name");

export const committeeMeetings: FeatureManifest = {
  id: "committee-meetings",
  title: "You are on a committee: hold open meetings on requests",
  what: "A committee that approves or refuses owners' requests online or by email, and an owner asks where the open meetings are: one notice to every owner saying when the committee meets and how to attend, and one short motion on how it decides, so that routine requests take minutes and contested ones get heard.",
  example: "I'm on the architectural committee of our HOA in Florida. We approve requests in our online system as they come in, and a resident asked why there are no open meetings. We want to meet on the second Tuesday at 6 pm in the clubhouse.",
  pickNote: "For a member of an architectural or other committee, or a director, who needs to start holding open meetings where owners' requests are decided. An owner who is shut out of board meetings: open-meetings. Unruly comment time: meeting-order.",
  audience: "board",
  lawSwept: true,
  watch: false,
  card: { group: "board", button: "Set up committee meetings", text: "Does your committee approve requests online with no meeting? Get the notice for every owner and a short motion on how to decide, so routine requests stay quick." },
  steps: [
    { title: "Pick a regular time", text: "Tie it to the deadline your documents give for answering a request, so that nothing is approved late." },
    { title: "Pass the motion", text: "Read it at the first meeting and record the vote. List requests already approved outside a meeting and vote on them there." },
    { title: "Post every agenda", text: "Post it in the community ahead of each meeting and keep the minutes." },
  ],
  recipient: "All owners",
  fields: [
    { ...STATE, required: false, ask: undefined },
    { key: "committee", kind: "text", label: "Which committee (e.g. architectural review committee)", about: "the name of the committee, if said" },
    { key: "when", kind: "text", label: "When it meets (e.g. the second Tuesday of each month at 6 pm)", about: "when the committee meets, if said" },
    { key: "where", kind: "text", label: "Where it meets", about: "where the committee meets, if said" },
    { key: "online", kind: "text", exact: true, label: "Link or phone number to join, if any", about: "the link or number to join the meeting, if said" },
    ...SIGN.filter((f) => f.key !== "home"),
  ],
  subject: "Committee meetings on owners' requests: when and how to attend",
  letter: (a) => committeeMeetingNotice(facts(a)),
  second: (a) => ({ title: "The motion for the committee's first meeting", recipient: "The other committee members", subject: "How we meet and decide", body: committeeProcedure(facts(a)), watch: false }),
};
