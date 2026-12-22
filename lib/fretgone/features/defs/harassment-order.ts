import { ASKS, harassmentStatement, orderFor } from "@/workers/gmail/harassment-order.mjs";
import { STATE } from "../common";
import { choicesOf, lists, texts, type Answers, type FeatureManifest } from "../types";

type Order = { order: string; law: string; court: string; covers: string; fee?: string };
const orderOf = (a: Answers) => orderFor(typeof a.state === "string" ? a.state : "") as Order | null;

// 被邻居、董事或住户威胁、跟踪、反复骚扰：向法院申请禁止令（2026-12-22，亲自读帖找到的缺口）。
// 产出的是法院表格里“发生了什么”那一栏的事实陈述，不寄给对方，也不寄给 HOA。各州凭什么申请见 harassment-order-states.mjs。
export const harassmentOrder: FeatureManifest = {
  id: "harassment-order",
  title: "Someone threatens or harasses you: ask a court to order them to stop",
  what: "A neighbor, director, owner or resident threatens you, follows you, films you, pounds on your door or will not leave you alone. The HOA cannot order a person to stay away; a court can. We name the order your state has, and write the statement of what happened for the court's form.",
  example: "I'm Dana Whitfield in Tacoma, Washington, president of our 14-home HOA. An owner, Pat Doe, came to my door on March 3 and pounded on it, screaming and cursing, until we called the sheriff. He has sent me about twenty abusive emails since January and copies every owner. My kids are scared to answer the door. I want him to stay away from my house and stop contacting me.",
  pickNote: "For threats, stalking, or repeated harassment aimed at a person, by anyone in the community, whether the target is an owner, a resident or a director. Danger right now: 911 first. Not for unfair fines, rule complaints, rudeness at a meeting or criticism of the board (board-conduct and the dispute tools), and not for ordinary noise or parking (neighbor-rules). When the person is a director using the position, offer board-conduct as well.",
  audience: "both",
  card: { group: "board", button: "Ask for a court order", text: "Threatened, followed or harassed by someone in your community? We name the court order your state has for this and write the statement of what happened." },
  steps: (a) => {
    const o = orderOf(a);
    return [
      { title: "In danger now? Call 911", text: "Report threats, break-ins and damage to the police too, even if they did not act the first time. Write down the report number: the court will want it." },
      o
        ? { title: `Ask for ${o.order}`, text: `It covers ${o.covers}. File at ${o.court || "your local courthouse; the clerk will tell you which court takes it"}.${o.law ? ` The law is ${o.law}.` : ""} ${o.fee || "Ask the clerk whether there is a fee and how to have it waived."} You do not need the HOA's permission.` }
        : { title: "Ask the court clerk which order fits", text: a.state ? `We could not confirm an order in ${a.state} that is open to people who are not family or partners. Ask the court clerk or the police what applies to a neighbor, and bring this statement.` : "Pick your state and we name the order." },
      { title: "Copy the statement into the court's form", text: "Use the court's own form and put this where it asks what happened. You usually sign it under oath, so correct anything that is not exactly right. If you want your address kept private, ask the clerk before you file." },
      { title: "Bring proof to the hearing", text: "Bring messages, video, photos and anyone who saw it. The other person will have a chance to answer. If the court gives you an order and they break it, call the police." },
    ];
  },
  recipient: "Your own email (to print for the court)",
  fields: [
    { ...STATE, ask: "Which state do you live in?" },
    { key: "other", kind: "text", exact: true, label: "Who is doing this? (leave blank if you do not know the name)", about: "name of the person who threatens or harasses them, exactly as said" },
    { key: "relation", kind: "text", label: "How you know them (e.g. the owner next door, the HOA president)", about: "how the person knows them: neighbor, director, tenant upstairs" },
    { key: "incidents", kind: "text", long: true, label: "What happened, with dates, oldest first. Use their exact words if they threatened you.", about: "every incident the person described, in order, written as I, with dates and the exact threatening words; only what they said, nothing added", required: true, ask: "What did they do or say (their exact words if you remember them), and on what dates?" },
    { key: "latest", kind: "text", label: "The most recent time (if not above)", about: "the most recent incident and its date, only if it is not already in the incidents" },
    { key: "fear", kind: "text", long: true, label: "How it has affected you (e.g. the children no longer play outside)", about: "how it changed what they do or how they feel, written as I, only if they said it" },
    { key: "asks", kind: "choices", label: "What should the court order?", about: "what they want the court to order; leave out if not said", options: choicesOf(ASKS as Record<string, string>) },
    { key: "police", kind: "text", label: "Police reports (date and number)", about: "police calls or reports, with dates and numbers if given" },
    { key: "witnesses", kind: "text", more: true, label: "Who saw or heard it", about: "witnesses, if named" },
    { key: "proof", kind: "text", more: true, label: "What you can show (video, messages, photos)", about: "evidence they have" },
    { key: "told", kind: "text", more: true, label: "What you did to make it stop (e.g. I told him in writing not to contact me)", about: "what they already did to make it stop, written as I" },
    { key: "name", kind: "text", exact: true, label: "Your name", about: "the sender's name" },
  ],
  defaults: { asks: ["contact", "away"] },
  subject: "My statement for the court",
  watch: false,
  letter: (a) => harassmentStatement({ ...texts(a, "state", "other", "relation", "incidents", "latest", "fear", "proof", "witnesses", "police", "told", "name"), ...lists(a, "asks") }),
};
