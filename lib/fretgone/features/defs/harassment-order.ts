import { ASKS, harassmentStatement, orderFor, PARTNER_NOTE, partnerCase } from "@/workers/gmail/harassment-order.mjs";
import { formFor } from "@/workers/gmail/harassment-forms.mjs";
import { harassmentPdf } from "@/workers/gmail/harassment-pdf.mjs";
import { californiaForms } from "@/workers/gmail/court-ch100.mjs";
import { CA_COURTS, filingStep } from "@/workers/gmail/court-filing-ca.mjs";
import { STATE } from "../common";
import { checks, choicesOf, lists, texts, type Answers, type CourtForm, type FeatureManifest } from "../types";

type Order = { order: string; law: string; court: string; covers: string; fee?: string };
const orderOf = (a: Answers) => orderFor(typeof a.state === "string" ? a.state : "") as Order | null;

type Form = { form: string; url: string; sign: string; note?: string; fee?: string };
const formOf = (a: Answers) => formFor(typeof a.state === "string" ? a.state : "") as Form | null;

const CA = (a: Answers) => a.state === "California";
const partner = (a: Answers) => partnerCase(String(a.relation ?? ""), String(a.incidents ?? ""));
const YN = [{ id: "yes", label: "Yes" }, { id: "no", label: "No" }];

// 被邻居、董事或住户威胁、跟踪、反复骚扰：向法院申请禁止令（2026-12-22，亲自读帖找到的缺口）。
// 产出的是法院表格里“发生了什么”那一栏的事实陈述，不寄给对方，也不寄给 HOA。各州凭什么申请见 harassment-order-states.mjs，官方表格和每一栏抄哪一段见 harassment-forms.mjs。
// 纸条、照片、邻居证明收进证据册（2026-12-23）：和请法院叫停共用同一套链接，换成不点名对方的措辞，也不联系对方和对方家人。
export const harassmentOrder: FeatureManifest = {
  id: "harassment-order",
  title: "Someone threatens or harasses you: ask a court to order them to stop",
  what: "A neighbor, director, owner or resident threatens you, follows you, films you, pounds on your door or will not leave you alone. The HOA cannot order a person to stay away; a court can. We name the order your state has, and write the statement of what happened for the court's form.",
  example: "I'm Dana Whitfield in Tacoma, Washington, president of our 14-home HOA. An owner, Pat Doe, came to my door on March 3 and pounded on it, screaming and cursing, until we called the sheriff. He has sent me about twenty abusive emails since January and copies every owner. My kids are scared to answer the door. I want him to stay away from my house and stop contacting me.",
  pickNote: "For threats, stalking, or repeated harassment aimed at a person, by anyone in the community, whether the target is an owner, a resident or a director. Danger right now: 911 first. Not for unfair fines, rule complaints, rudeness at a meeting or criticism of the board (board-conduct and the dispute tools), not for an owner whose angry emails and shouting never became a threat (angry-owner, for the board), and not for ordinary noise or parking (neighbor-rules). When the person is a director using the position, offer board-conduct as well.",
  audience: "both",
  card: { group: "board", button: "Ask for a court order", text: "Threatened, followed or harassed by someone in your community? We name the court order your state has for this and write the statement of what happened." },
  steps: (a) => {
    const o = orderOf(a);
    const f = CA(a) ? null : formOf(a);
    return [
      { title: "In danger now? Call 911", text: "Report threats, break-ins and damage to the police too, even if they did not act the first time. Write down the report number: the court will want it." },
      partner(a)
        ? { title: "Ask for the domestic violence order instead", text: PARTNER_NOTE }
        : o
        ? { title: `Ask for ${o.order}`, text: `It covers ${o.covers}. File at ${o.court || "your local courthouse; the clerk will tell you which court takes it"}.${o.law ? ` The law is ${o.law}.` : ""} ${o.fee || formOf(a)?.fee || "Ask the clerk whether there is a fee and how to have it waived."} You do not need the HOA's permission.` }
        : { title: "Ask the court clerk which order fits", text: a.state ? `We could not confirm an order in ${a.state} that is open to people who are not family or partners. Ask the court clerk or the police what applies to a neighbor, and bring this statement.` : "Pick your state and we name the order." },
      ...(partner(a) ? [] : CA(a) ? [
        { title: "We fill in the court's forms, you check and sign", text: "Press the button below and we fill in the official California forms with what you told us. You sign CH-100 under penalty of perjury, so correct anything that is not exactly right. The other person gets a copy of everything except CLETS-001, so use a different mailing address if your home address should stay private." },
        { title: "File them, then have someone else hand over the papers", text: "Pick your county and we give you that court's filing page, under the forms. If you ask for protection right away, the court decides within 24 hours. A sheriff or any adult who is not protected by the order must then hand the papers to the other person at least five days before the hearing, unless the court sets a different time, and fill in CH-200 for you to file." },
      ] : f ? [
        { title: `Fill in the court's form: ${f.form}`, ...(f.url ? { href: f.url } : {}), text: `${f.url ? "" : "Ask the court clerk for it; we did not find a copy online. "}The last page of the statement says which answer goes in which box.${f.note ? ` ${f.note}` : ""} ${f.sign} If you want your address kept private, ask the clerk before you file.` },
      ] : [{ title: "Copy the statement into the court's form", text: "Use the court's own form and put this where it asks what happened. You usually sign it under oath, so correct anything that is not exactly right. If you want your address kept private, ask the clerk before you file." }]),
      { title: "Put the notes, photos and neighbors in one evidence book", text: "Under the statement, enter your email. Photograph each note where you find it and add when and where. Neighbors get their own link to write what they saw, or that a note with their name on it is not theirs. It prints as numbered exhibits for the court." },
      { title: "Look up your court before you go", text: "Type your county below. We read the court's own pages and give you one list to print: where to go first, which window, by when, what to bring and what to ask. In some places another office, such as the district attorney, starts the request." },
      { title: "Bring proof to the hearing", text: "Bring messages, video, photos and anyone who saw it. The other person will have a chance to answer. If the court gives you an order and they break it, call the police." },
    ];
  },
  block: "harassment-evidence",
  recipient: "Your own email (to print for the court)",
  fields: [
    { ...STATE, ask: "Which state do you live in?" },
    { key: "other", kind: "text", exact: true, label: "Who is doing this? (leave blank if you do not know the name)", about: "name of the person who threatens or harasses them, exactly as said" },
    { key: "relation", kind: "text", label: "How you know them (e.g. the owner next door, the HOA president)", about: "how the person knows them: neighbor, director, tenant upstairs" },
    { key: "incidents", kind: "text", long: true, story: true, label: "What happened, with dates, oldest first. Use their exact words if they threatened you.", about: "every incident the person described, in order, written as I, with dates and the exact threatening words; only what they said, nothing added; leave out criticism, articles, campaigning, collecting votes and messages sent to the association or its manager, unless they contain a threat", required: true, ask: "What did they do or say (their exact words if you remember them), and on what dates?" },
    { key: "latest", kind: "text", label: "The most recent time (if not above)", about: "the most recent incident and its date, only if it is not already in the incidents" },
    { key: "fear", kind: "text", long: true, label: "How it has affected you (e.g. the children no longer play outside)", about: "how it changed what they do or how they feel, written as I, only if they said it" },
    { key: "asks", kind: "choices", label: "What should the court order?", about: "what they want the court to order; leave out if not said", options: choicesOf(ASKS as Record<string, string>) },
    { key: "police", kind: "text", label: "Police reports (date and number)", about: "police calls or reports, with dates and numbers if given" },
    { key: "witnesses", kind: "text", more: true, label: "Who saw or heard it", about: "witnesses, if named" },
    { key: "proof", kind: "text", more: true, label: "What you can show (video, messages, photos)", about: "evidence they have" },
    { key: "told", kind: "text", more: true, label: "What you did to make it stop (e.g. I told him in writing not to contact me)", about: "what they already did to make it stop, written as I" },
    { key: "name", kind: "text", exact: true, label: "Your name", about: "the sender's name" },
    { key: "latestWhen", kind: "text", court: true, when: CA, label: "Date of the most recent time", about: "date of the most recent incident" },
    { key: "before", kind: "choice", court: true, when: CA, options: YN, label: "Did it happen at other times too?", about: "yes if they described more than one incident, no only if they said it happened once" },
    { key: "violent", kind: "check", when: CA, label: "They used or threatened violence, stalked me, or made me reasonably fear violence (then filing and sheriff service are free)", about: "true only if the person described violence, a threat of violence, stalking or fear of violence" },
    { key: "now", kind: "check", when: CA, label: "I want protection right away, until the hearing", about: "true if they want a temporary order before the hearing" },
    { key: "county", kind: "choice", court: true, when: CA, label: "County where you will file", about: "California county to file in: where it happened or where they live, only if they said it", options: Object.keys(CA_COURTS).map((c) => ({ id: c, label: c })) },
    { key: "venue", kind: "choice", court: true, when: CA, label: "Why that county?", about: "why this county", options: [{ id: "happened", label: "It happened there" }, { id: "live", label: "I live there" }] },
    { key: "street", kind: "text", exact: true, court: true, when: CA, label: "Mailing address for the court papers (the other person will see it)", about: "street of the mailing address for court papers, only if given for that purpose" },
    { key: "city", kind: "text", exact: true, court: true, when: CA, label: "City", about: "city of the mailing address" },
    { key: "zip", kind: "text", exact: true, court: true, when: CA, label: "ZIP", about: "ZIP of the mailing address" },
    { key: "weapon", kind: "choice", court: true, when: CA, options: YN, label: "Did they use a weapon or threaten to?", about: "yes or no, only if said" },
    { key: "weaponHow", kind: "text", court: true, when: (a) => CA(a) && a.weapon === "yes", label: "What weapon, and what they did with it", about: "the weapon and how it was used or threatened, written as I" },
    { key: "harm", kind: "choice", court: true, when: CA, options: YN, label: "Were you hurt?", about: "yes or no, only if said" },
    { key: "harmHow", kind: "text", court: true, when: (a) => CA(a) && a.harm === "yes", label: "How you were hurt", about: "the injury or harm, written as I" },
    { key: "cameOut", kind: "choice", court: true, when: CA, options: YN, label: "Did the police come the last time?", about: "yes or no, only if said" },
    { key: "guns", kind: "choice", court: true, when: CA, label: "Do they have guns?", about: "whether the person has firearms, only if said", options: [{ id: "unknown", label: "I don't know" }, ...YN] },
    { key: "gunsWhat", kind: "text", court: true, when: (a) => CA(a) && a.guns === "yes", label: "What guns, as far as you know", about: "the firearms, as described" },
    { key: "yards", kind: "text", court: true, when: (a) => CA(a) && Array.isArray(a.asks) && (a.asks.includes("away") || a.asks.includes("family")), label: "How many yards away should they stay?", about: "distance in yards, digits only, only if said" },
    { key: "others", kind: "text", long: true, exact: true, more: true, when: CA, label: "Family or household who need protection too (one per line: name, age, how related)", about: "other people to protect, one per line: full name, age, relation" },
    { key: "othersWhy", kind: "text", more: true, when: CA, label: "Why they need protection", about: "why those people need protection, written as I" },
    { key: "warned", kind: "choice", court: true, when: (a) => CA(a) && a.now === true, options: YN, label: "Have you told them you are going to court?", about: "yes or no, only if said" },
    { key: "warnedWhy", kind: "text", court: true, when: (a) => CA(a) && a.now === true && a.warned === "no", label: "Why you did not tell them", about: "why they did not tell the person, written as I" },
    { key: "otherAge", kind: "text", court: true, when: CA, label: "Their age (a guess is fine; the police database needs it)", about: "the other person's age in digits, only if said" },
    { key: "otherRace", kind: "text", court: true, when: CA, label: "Their race (the police database needs it)", about: "the other person's race, only if the user said it; never infer it" },
    { key: "otherGender", kind: "choice", court: true, when: CA, label: "Their gender (the police database needs it)", about: "the other person's gender, only if the user said it", options: [{ id: "male", label: "Male" }, { id: "female", label: "Female" }, { id: "nonbinary", label: "Nonbinary" }] },
    { key: "otherAddress", kind: "text", exact: true, more: true, when: CA, label: "Their address, if you know it", about: "the other person's street address" },
    { key: "age", kind: "text", more: true, when: CA, label: "Your age", about: "age in digits, only if said" },
    { key: "phone", kind: "text", exact: true, more: true, when: CA, label: "Your phone (optional; the other person will see it)", about: "phone, only if given for the court papers" },
    { key: "email", kind: "text", exact: true, more: true, when: CA, label: "Your email (optional; the other person will see it)", about: "email, only if given for the court papers" },
  ],
  // 加州表格另外要的（2026-12-22）：每一项都对应 CH-100 上的一格；没说过就在表上留空，不替他勾“否”。
  note: (a) => (partner(a) ? PARTNER_NOTE : null),
  forms: (a) => (partner(a) ? [] : CA(a) ? (californiaForms({ ...texts(a, "name", "other", "relation", "incidents", "latest", "fear", "told", "police", "witnesses", "proof", "county", "venue", "street", "city", "zip", "phone", "email", "age", "otherAddress", "otherAge", "otherRace", "otherGender", "latestWhen", "before", "weapon", "weaponHow", "harm", "harmHow", "cameOut", "others", "othersWhy", "yards", "guns", "gunsWhat", "warned", "warnedWhy"), ...checks(a, "now", "violent"), ...lists(a, "asks") }) as CourtForm[]) : (harassmentPdf(typeof a.state === "string" ? a.state : "", { ...texts(a, "name", "other", "relation", "incidents", "latest", "fear", "told", "police", "witnesses", "proof"), ...lists(a, "asks") }) as CourtForm[])),
  courtTrip: true,
  noAsks: true,
  filing: (a, today) => (CA(a) && !partner(a) && typeof a.county === "string" ? filingStep(a.county, today) : null),
  defaults: { asks: ["contact", "away"] },
  subject: "My statement for the court",
  watch: false,
  letter: (a) => harassmentStatement({ ...texts(a, "state", "other", "relation", "incidents", "latest", "fear", "proof", "witnesses", "police", "told", "name"), ...lists(a, "asks") }),
};
