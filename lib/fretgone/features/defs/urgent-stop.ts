import { adrText, bondText, feeText, lastsText, PAUSES, urgentRule, urgentStopPacket } from "@/workers/gmail/urgent-stop.mjs";
import { STATE } from "../common";
import { choicesOf, lists, texts, type Answers, type FeatureManifest } from "../types";

const stateOf = (a: Answers) => (typeof a.state === "string" ? a.state : "");

// 马上要砍、要拆、做了就回不来的事：请法院先让协会停手（2026-12-23 jimmy 点头：“开工，起诉状交律师”）。
// 事实材料我们全包，起诉状和法律理由由律师写。担保金和输了要付什么放在第二步，决定之前就看到。各州规则见 urgent-stop-states.mjs。
export const urgentStop: FeatureManifest = {
  id: "urgent-stop",
  title: "Ask a court to pause work that cannot be undone",
  what: "The association is about to cut, tear out, demolish or build something within days, and it cannot be put back. A judge can order a short pause until both sides are heard. We prepare your side of the papers: the facts, the evidence, the neighbors' statements, what to pause and the notice to the board. A lawyer writes the complaint and the legal argument.",
  example: "I'm Priya Raman, 12 Alder Court, Fernhill Community Association in Alameda County, California. The board's crew cut 30 mature trees in six business days and comes back Monday at 7 am for 42 more. The agenda only said tree trimming and maintenance. An arborist told us in writing the trees are healthy. I emailed the board on Tuesday asking them to stop and they said the contract is signed. I want a judge to stop it until there is a real vote.",
  pickNote: "Only when something is happening now or within days AND cannot be put back afterwards (trees cut, a structure torn down, records destroyed). Offer unauthorized-work with it, so the board gets a written request to stop the same day: that letter costs nothing and the court will ask whether they were asked. Not for work already finished, for money, for a fine, or for making a board do something it neglects (injunctive-relief). Not for threats to a person (harassment-order). Foreclosure, eviction and utility shutoff have their own urgent court rules, so do not use this for them.",
  audience: "both",
  card: { group: "board", button: "Ask a court to pause it", text: "Trees coming down or a structure being torn out this week? A judge can pause it until both sides are heard. We prepare the facts, the evidence and the notice; a lawyer files." },
  steps: (a) => {
    const s = stateOf(a);
    const r = urgentRule(s);
    return [
      { title: "Today: ask the board in writing to stop", text: "Use our stop-work letter first and give them until tomorrow. A board that agrees in writing to pause saves you the court. If it does not, the letter shows the judge you asked." },
      { title: "Before you decide: what it can cost", text: `${bondText(s)} ${feeText(s)}` },
      { title: "Call a lawyer today and send this packet", text: `Look for one who does HOA or real estate court cases, and ask for a price for this step alone. The lawyer writes the complaint and the legal argument. ${adrText(s)}` },
      ...(r?.form ? [{ title: "Your state has its own form", text: `Ask the lawyer or the clerk whether it fits: ${r.form.title}. It is here: ${r.form.url} . Part 7 below has your answers in the form's own order, ready to copy. You still need a complaint on file.` }] : []),
      { title: "Tell the other side, then go", text: `${r?.note ? `${r.note} ` : "Judges usually want to know the other side was told, or why they could not be. "}Part 3 is the message to send and the paper that says how you told them. Bring everyone who saw it.` },
      { title: "What you get", text: `${lastsText(s)}${r ? ` The rule is ${r.rule}.` : ""} It is a pause, not a win: the judge can refuse, and the main case still goes on.` },
    ];
  },
  block: "evidence",
  recipient: "The lawyer's email",
  fields: [
    { ...STATE, ask: "Which state is the home in?" },
    { key: "act", kind: "text", long: true, label: "What is about to be done, and where (e.g. cutting down 42 more trees along the creek)", about: "the work about to happen and where, one or two lines", required: true, ask: "What are they about to do, and where?" },
    { key: "next", kind: "text", label: "When it happens next (day and time, if you know)", about: "when the next work is expected, as said" },
    { key: "facts", kind: "text", long: true, label: "What happened so far, with dates, oldest first", about: "the events so far in order with dates, written as I; only what they said, nothing added", required: true, ask: "What has happened so far, and on what dates?" },
    { key: "harm", kind: "text", long: true, label: "Why it cannot be put back afterwards", about: "why the result cannot be undone, only as they said it" },
    { key: "asked", kind: "text", long: true, label: "What you asked the board to do, when, and what it answered", about: "what they asked the board, when, and the answer, written as I" },
    { key: "reasons", kind: "text", long: true, label: "The reason the board gives (the judge will hear it anyway)", about: "the board's stated reasons for the work, fairly put, as the person reported them" },
    { key: "wait", kind: "text", long: true, label: "What a short wait would cost the association, as far as you know", about: "what pausing for a few days would cost or risk for the association, only as they said it" },
    { key: "expert", kind: "text", long: true, label: "What an expert said, who, and when", about: "an expert's opinion such as an arborist or engineer: who, when and what they said" },
    { key: "rule", kind: "text", long: true, label: "The rule or law you think covers it, if you know", about: "a rule in the governing documents or a law the person named; never add one" },
    { key: "proof", kind: "text", long: true, label: "What you can show, one per line (photos, agenda, minutes, emails)", about: "documents and photos they have, one per line" },
    { key: "witnesses", kind: "text", long: true, exact: true, label: "Who saw it, one per line", about: "names of people who saw it, one per line" },
    { key: "pauses", kind: "choices", label: "What should be paused until the hearing?", about: "what the court should pause; leave out if not said", options: choicesOf(PAUSES as Record<string, string>) },
    { key: "place", kind: "text", exact: true, label: "County", about: "county where the property is, only if said" },
    { key: "contractor", kind: "text", exact: true, more: true, label: "The contractor", about: "the contractor's name, if said" },
    { key: "contact", kind: "text", exact: true, more: true, label: "Email or phone of the board, the manager or their lawyer", about: "contact details of the association or its lawyer, if given" },
    { key: "told", kind: "text", more: true, label: "If you already told them you are going to court: when, how, and what they said", about: "how and when they told the other side about going to court, written as I, only if they did" },
    { key: "hoaName", kind: "text", exact: true, label: "HOA name", about: "name of the HOA or association" },
    { key: "name", kind: "text", exact: true, label: "Your name", about: "the sender's name" },
    { key: "home", kind: "text", exact: true, label: "Your address or unit", about: "the sender's street address or unit" },
  ],
  courtTrip: true,
  noAsks: true,
  courtKind: "urgent-stop",
  defaults: { pauses: ["work", "contract", "evidence"] },
  subject: (a) => `Urgent: court order to pause work${typeof a.next === "string" && a.next.trim() ? `, next work ${a.next.trim().slice(0, 60)}` : ""}`,
  watch: false,
  letter: (a) => urgentStopPacket({ ...texts(a, "state", "place", "act", "next", "facts", "harm", "asked", "wait", "reasons", "expert", "rule", "proof", "witnesses", "contractor", "contact", "told", "hoaName", "name", "home"), ...lists(a, "pauses") }),
};
