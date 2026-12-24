import { FINE_STATES, fineRule, hasSeparateCondoRule } from "@/workers/gmail/fine-dispute-states.mjs";
import { letterText } from "@/workers/gmail/fine-dispute.mjs";
import { fineLienCounselLetter, fineLienSteps } from "@/workers/gmail/fine-lien.mjs";
import { lienTalk, ownReason } from "@/workers/gmail/fine-debt.mjs";
import { reopenedParts, stanceParts, unretold, VIOLATION_STANCES } from "@/workers/gmail/violation-response.mjs";
import { noiseAsks, noiseMatter, noiseNeighborNote } from "@/workers/gmail/noise-accused.mjs";
import { sinceAsk, sinceSay, tooLateLines, tooLateStep } from "@/workers/gmail/too-late.mjs";
import { STATE } from "../common";
import { type Answers, choicesOf, SIGN, texts, type FeatureField, type FeatureManifest } from "../types";

// 法律上有罚款听证这回事的州才给信（jimmy 2026-12-09）：HOA 或公寓任一种有就列出来，直接从州表算，不另抄一份。
const states = (FINE_STATES as string[]).filter((s) => !fineRule(s, "hoa").none || !fineRule(s, "condo").none);
// 适用哪条法：公寓和 HOA 分开的州看是不是公寓，其余州同一条。
const ruleOf = (a: Answers) => {
  const state = typeof a.state === "string" && states.includes(a.state) ? a.state : "";
  const kind = state && hasSeparateCondoRule(state) && a.condo === true ? "condo" : "hoa";
  const rule = state ? fineRule(state, kind) : null;
  return { state, kind, rule, lawful: !!rule && !rule.none };
};
// 早就在那里的东西（too-late.mjs）：已经改好的不争期限；买来就这样的，至少从买房那天算起。
const oldOf = (a: Answers) => { const v = texts(a, "since", "bought", "stance"); return v.stance === "fixed" ? "" : v.since || (v.stance === "before" ? v.bought : ""); };
/* 能修好的东西才问“改到什么程度就撤”；停车、吵闹这类过去的事不问。 */
const FIXABLE = /\b(grass|lawn|weeds?|yard|garden|landscap\w+|siding|paint\w*|fence|roof|gutters?|driveway|mold|mildew|dirty|shutters?|mailbox|trees?|shrubs?|bush(es)?)\b/i;
const { time: _time, theirs: _theirs, bigger: _bigger, ...SIDES } = VIOLATION_STANCES as Record<string, string>;

// 罚款已经成了留置权，或律师来信（fine-lien.mjs，2026-12-23 读帖 1piiowe）：第二封给律师，比给邻居的字条要紧。
// 没勾，但他自己写了留置或止赎，也算（1xt8kcc）。
const hasLien = (a: Answers) => (a.lien === true || lienTalk(`${a.fines ?? ""} ${a.side ?? ""}`)) && a.noticeOnly !== true;
const counselLetter = (a: Answers) => {
  const { state, kind } = ruleOf(a);
  const v = texts(a, "hoaName", "name", "home");
  return { title: "To the attorney or collector: the fines are disputed", recipient: "The attorney's or collector's email", subject: "Disputed fines and lien", body: fineLienCounselLetter({ ...v, state, condo: kind === "condo" }), watch: false };
};

// 罚的是吵：给楼下（投诉的那一户）一张字条（noise-accused.mjs）。
const noiseNote = (a: Answers) => {
  const v = texts(a, "fines", "side", "neighbor", "name", "home");
  const body = a.knowsNeighbor === true ? noiseNeighborNote({ ...v, about: v.fines }) : null;
  return body ? { title: "A note to the neighbor who hears it", recipient: "Your neighbor's email (or print it and put it under the door)", subject: "Working out the noise between our homes", body, watch: false } : null;
};

// 罚款异议。2026-12-19 从手写页面改成说明书功能：以前 AI 在聊天和邮件里写不出这封信，信里也没有地方写业主自己的说法
// （15018oo：邻居扔的沙发，75 元记在他账上）。主题带 [FG-FN-…]，抄送我们就立案计时：没给听证就发跟进信，听证前一天发清单（workers/gmail/fine-dispute.mjs）。
export const fineDispute: FeatureManifest = {
  id: "fine-dispute",
  title: "Dispute an HOA fine",
  what: "A fine is on the account, or a violation notice threatens one: dispute it in writing, make the board show the rule and the evidence, and give you the hearing your state requires before a fine stands.",
  example: "I'm Angela Okafor at 765 Cedar Hollow Road in Tucson, Arizona, and our HOA is Cedar Hollow Homeowners Association. On September 14 I received a $250 fine for my fence color, but I was never shown the rule it supposedly breaks and no hearing was offered. I want the board to show me the written rule and give me the hearing that Arizona law requires before the fine stands.",
  states,
  pickNote: "Only for a fine or a violation notice; a towing charge or a fee on the account is not a fine.",
  audience: "owner",
  order: 50,
  card: { group: "money", button: "Dispute an HOA fine", text: "Make the board show the rule and give you a hearing." },
  steps: (a) => {
    const { rule, lawful } = ruleOf(a);
    if (!rule || !lawful) return [
      ...(hasLien(a) ? fineLienSteps("") : []),
      { title: "Dispute it in writing", text: "List each fine with its date and reason, and say your side in a sentence or two." },
      { title: "Ask for the rule, the evidence and a hearing", text: "The letter asks for all three, and for no late fees or collection while it is open." },
    ];
    return [
      ...(hasLien(a) ? fineLienSteps(a.state as string) : []),
      ...tooLateStep({ state: typeof a.state === "string" ? a.state : "", since: oldOf(a), about: `${a.fines ?? ""}. ${a.side ?? ""}` }),
      { title: "Notice and hearing", text: rule.hearing },
      { title: "Deadline", text: rule.ask },
      { title: "Who decides", text: rule.who },
      { title: "Cap", text: rule.cap },
      { title: "If you don't pay", text: rule.worst },
      ...(["notme", "disagree", "approved", "fixed"].includes(String(a.stance ?? "")) ? [] : [{ title: "If there is something to fix, give a date", text: "A board is more likely to cancel a fine for work with a date and photos than for an argument. For a lawn, pick a date in the growing season, and say so." }]),
      { title: "If the board is silent", text: "Keep the copy to contact@fretgone.com on your email and we send you a follow-up letter." },
    ];
  },
  recipient: "Board or manager email",
  fields: [
    // 没有“罚款前听证”法的州不在名单里：直接指给他任何州都能用的那一个。
    { ...STATE, states, label: "Select your state (not listed? Use Answer a violation notice)" } as FeatureField,
    { key: "condo", kind: "check", label: "My home is a condominium.", about: "true if the home is a condominium or condo unit" },
    { key: "fines", kind: "text", long: true, label: "Each fine or notice: amount (if any), date, reason (one per line)", about: "each fine or violation notice as one phrase with commas (a $1,000 fine for parking on grass, May 4); leave out what is not known; put a semicolon only between two different fines", required: true, ask: "What is the fine or notice for, how much is it, and what date is on it?" },
    { key: "noticeOnly", kind: "check", label: "I only got a violation notice so far. No fine yet.", about: "true only if the person said it is a warning or notice so far with no fine charged yet" },
    { key: "taken", kind: "check", label: "They already took the money (for example with my autopay).", about: "true only if the fine was already collected, for example through autopay or out of a dues payment", when: (a) => a.noticeOnly !== true },
    { key: "lien", kind: "check", label: "A lien was recorded over these fines, or a lawyer or collector wrote to me.", about: "true if a lien for the fines was recorded on the home, or an attorney or collection company wrote about them or threatened foreclosure", when: (a) => a.noticeOnly !== true },
    { key: "notice", kind: "text", long: true, label: "How did you learn about the notices? (e.g. They were only posted on the owner website and nothing came by mail)", about: "how and when the violation or fine notices reached them, in the person's own words as one sentence, only if they said a notice did not come by mail, came late or was only posted online", when: hasLien },
    { key: "stance", kind: "choice", label: "What do you think of it?", about: "notme if someone else did it or the notice has the wrong person or home; disagree if they think they broke no rule; fixed if they already fixed it; approved if the association approved it earlier; before if it was already there when they bought the home; unclear only if they said the notice does not say what they did; leave out when none of these is what they said", options: choicesOf(SIDES) },
    { key: "side", kind: "text", long: true, label: "Your side, in one or two sentences (optional)", about: "the person's own explanation of the facts, if said; leave out who else did it" },
    { key: "plan", kind: "text", long: true, label: "What you will do to fix it, and by when (e.g. reseed the front lawn by April 30)", about: "how and by when they will fix it, if said", when: (a) => !["notme", "disagree", "approved", "fixed"].includes(String(a.stance ?? "")) },
    { key: "hearing", kind: "choice", more: true, label: "About the hearing: did they refuse, or was there one already?", about: "refused if the board said it will not hold a hearing; later if a hearing is promised or set but the fine was charged or runs before it; missed if a hearing was held without them because the notice came late or never came; done if they were heard and were fined anyway or got no decision; leave out only if there has been no hearing and nobody has refused one", options: [{ id: "refused", label: "They say they will not hold one" }, { id: "later", label: "They will hold one, but the fine already counts" }, { id: "missed", label: "Yes, but I got the notice too late or not at all" }, { id: "couldnotgo", label: "Yes, I knew about it but could not go" }, { id: "done", label: "Yes, I was heard, and they fined me anyway or never answered" }] },
    { key: "refusal", kind: "text", more: true, label: "Their words refusing a hearing (optional)", quoted: true, about: "the exact words the board or manager used to refuse a hearing, only if the person put them in quotation marks; leave out when they tell it in their own words", when: (a) => a.hearing === "refused" },
    { key: "heardOn", kind: "text", more: true, label: "Date of that hearing (e.g. July 3)", about: "only the calendar date of the hearing that already happened or is set, if said", when: (a) => a.hearing === "later" || a.hearing === "couldnotgo" || a.hearing === "missed" || a.hearing === "done" },
    { key: "resolvedOn", kind: "text", more: true, label: "If they closed this once and opened it again: when did they close it? (e.g. May 12)", about: "when the association marked this same matter resolved or closed before opening it again, as a date or month; write yes if it was closed and no date is known; leave out if it was never closed" },
    { key: "nowAbout", kind: "text", more: true, label: "If they now talk about something else under the same notice: what? (e.g. the trim paint)", about: "a different matter the association now raises under the same notice, in a few words; leave out if it is the same matter" },
    { key: "ruleText", kind: "text", long: true, more: true, label: "What the rule says, word for word, if you have it", about: "the exact wording of the association's rule, only the part about this item and only if the person pasted or quoted it" },
    { key: "others", kind: "text", more: true, label: "Other homes with the same issue that were not cited (e.g. five other houses on Oak Street have the same fence)", about: "other homes with the same issue that were not cited, if the person mentioned any" },
    { key: "since", kind: "text", more: true, label: "How long has it been there or like this? (e.g. 2014, or about 12 years)", about: "when the thing being fined was built, put up or changed, or how long it has been that way, as a year or a number of years (2014, about 12 years), only if the person said so; leave out for conduct such as parking, trash or noise" },
    { key: "bought", kind: "text", more: true, label: "When you bought the home, if it was already like this (e.g. March 2021)", about: "when the person bought the home, only if the condition was there before they owned it" },
    { key: "approvedOn", kind: "text", more: true, label: "Date of the approval, if the association approved it (e.g. June 4, 2024)", about: "the date of the association's written approval, only if they have one in writing" },
    { key: "knowsNeighbor", kind: "check", more: true, label: "It is about noise, I know which neighbor reported it, and we can still talk.", about: "true only for a noise complaint, when the person knows for certain which neighbor complained (they spoke or that neighbor told them) and is not afraid of them; leave out if they only suspect who it was", when: (a) => noiseMatter(a.fines, a.side) },
    { key: "neighbor", kind: "text", exact: true, more: true, label: "That neighbor's name (optional)", about: "the name of the neighbor who complained about the noise, if said", when: (a) => a.knowsNeighbor === true && noiseMatter(a.fines, a.side) },
    ...SIGN,
  ],
  // 格式由收信程序认（parseDirectFineSubject），别改；没有法可引的情况不立案，走普通的“没回音我们来跟进”。
  subject: (a, ref) => { const r = ruleOf(a); return r.lawful && ref && a.hearing !== "done" ? `Dispute of fines — ${r.state} ${r.kind === "condo" ? "condo" : "HOA"} [FG-FN-${ref}]` : "Dispute of fines"; },
  cc: "contact@fretgone.com",
  // 已经听证过的，立案后的跟进信会再要一次听证，对不上：走普通的 14 天跟进。
  watch: (a) => !ruleOf(a).lawful || a.hearing === "done",
  // 期限放在最显眼处（2026-12-21 线上实测）：俄亥俄收到通知 10 天内不要求听证就失去这个权利，AI 写信时没说，要等对方拒绝了才问。
  note: (a) => { const { rule, lawful } = ruleOf(a); return rule ? ([rule.windowDays && `Deadline to ask for the hearing (${rule.law}): ${rule.ask}`, !lawful && rule.note].filter(Boolean).join(" ") || null) : null; },
  second: (a) => (hasLien(a) ? counselLetter(a) : noiseNote(a)),
  letter: (a) => {
    const { state, kind } = ruleOf(a);
    const v = texts(a, "fines", "others", "hoaName", "name", "home", "side", "stance", "bought", "approvedOn", "since", "resolvedOn", "nowAbout");
    const again = reopenedParts(v);
    const mine = stanceParts(v);
    const once = unretold({ stance: v.stance, bought: v.bought, side: v.side, since: v.since });
    const side = once.side;
    return letterText({
      state: state || states[0], kind, noticeOnly: a.noticeOnly === true, hoaName: v.hoaName, name: v.name, home: v.home, others: v.others,
      // 一笔罚款被写成“$1,000; 日期; 原因”时别拆成三笔：只有一个金额、又没有换行，就当一笔。
      taken: a.taken === true,
      lien: hasLien(a), notice: typeof a.notice === "string" ? a.notice : "", fixed: a.stance === "fixed",
      // 聊天里他自己说了是租客（由代码认，见 home-kind.ts 的 isRenter）。
      renter: a.renter === true,
      fines: ((v.fines.match(/\$/g) ?? []).length === 1 && !v.fines.includes("\n") ? [v.fines.split(";").map((x) => x.trim()).filter((x) => x && !/^(date|reason)?\s*(not (provided|given|known|stated)|unknown)$/i.test(x)).join(", ")] : v.fines.split(/\n|;/)).map((l) => l.replace(/^\s*[-*•]\s*/, "").trim())
        // “还没有罚款”不是一条通知，不能列进“我对这些有异议”（2026-12-23 读帖 1e6l498）。
        .filter((l) => l && !/^no (?:fines?|money|amount)\b[^,;]*$/i.test(l)),
      since: oldOf(a),
      say: [...mine.say, ...again.say, ...(once.since && oldOf(a) ? sinceSay(v.since) : []), ...(side ? [/[.!?]$/.test(side) ? side : `${side}.`] : [])],
      /* 自己有事没去成的，不能写成“通知来晚了”（2026-12-23 读帖 1xt8kcc：听证那天在生孩子）。 */
      hearing: a.hearing === "missed" && ownReason(`${v.fines} ${side}`) ? "couldnotgo" : typeof a.hearing === "string" ? a.hearing : "",
      heardOn: typeof a.heardOn === "string" ? a.heardOn : "",
      plan: ["notme", "disagree", "approved", "fixed"].includes(v.stance) ? "" : texts(a, "plan").plan,
      open: ["", "unclear"].includes(v.stance) && !v.others.trim() && FIXABLE.test(`${v.fines} ${v.side}`),
      ruleText: typeof a.ruleText === "string" ? a.ruleText : "",
      refusal: typeof a.refusal === "string" ? a.refusal : "",
      asks: [...mine.asks, ...again.asks, ...(v.stance === "before" ? [] : sinceAsk(oldOf(a))), ...noiseAsks(v.fines, side, { together: a.knowsNeighbor === true })].map((x) => (/^(Exactly|What|Whether|Which|Why|The|How) /.test(x) ? `Tell me ${x[0].toLowerCase()}${x.slice(1)}` : x)),
    });
  },
};
