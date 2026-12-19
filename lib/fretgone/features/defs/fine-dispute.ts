import { FINE_STATES, fineRule, hasSeparateCondoRule } from "@/workers/gmail/fine-dispute-states.mjs";
import { letterText } from "@/workers/gmail/fine-dispute.mjs";
import { stanceParts, VIOLATION_STANCES } from "@/workers/gmail/violation-response.mjs";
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
const { time: _time, theirs: _theirs, ...SIDES } = VIOLATION_STANCES as Record<string, string>;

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
      { title: "Dispute it in writing", text: "List each fine with its date and reason, and say your side in a sentence or two." },
      { title: "Ask for the rule, the evidence and a hearing", text: "The letter asks for all three, and for no late fees or collection while it is open." },
    ];
    return [
      { title: "Notice and hearing", text: rule.hearing },
      { title: "Deadline", text: rule.ask },
      { title: "Who decides", text: rule.who },
      { title: "Cap", text: rule.cap },
      { title: "If you don't pay", text: rule.worst },
      { title: "If the board is silent", text: "Keep the copy to contact@fretgone.com on your email and we send you a follow-up letter." },
    ];
  },
  recipient: "Board or manager email",
  fields: [
    // 没有“罚款前听证”法的州不在名单里：直接指给他任何州都能用的那一个。
    { ...STATE, states, label: "Select your state (not listed? Use Answer a violation notice)" } as FeatureField,
    { key: "condo", kind: "check", label: "My home is a condominium.", about: "true if the home is a condominium or condo unit" },
    { key: "fines", kind: "text", long: true, label: "Each fine or notice: amount (if any), date, reason (one per line)", about: "each fine or violation notice: the amount if any, the date and the reason given; several separated by a semicolon", required: true, ask: "What is the fine or notice for, how much is it, and what date is on it?" },
    { key: "noticeOnly", kind: "check", label: "I only got a violation notice so far. No fine yet.", about: "true only if the person said it is a warning or notice so far with no fine charged yet" },
    { key: "stance", kind: "choice", label: "What do you think of it?", about: "notme if someone else did it or the notice has the wrong person or home; disagree if they think they broke no rule; fixed if they already fixed it; approved if the association approved it earlier; before if it was already there when they bought the home; unclear if the notice does not say what they did", options: choicesOf(SIDES) },
    { key: "side", kind: "text", long: true, label: "Your side, in one or two sentences (optional)", about: "the person's own explanation of the facts, if said; leave out who else did it" },
    { key: "others", kind: "text", more: true, label: "Other homes with the same issue that were not cited (e.g. five other houses on Oak Street have the same fence)", about: "other homes with the same issue that were not cited, if the person mentioned any" },
    { key: "bought", kind: "text", more: true, label: "When you bought the home, if it was already like this (e.g. March 2021)", about: "when the person bought the home, only if the condition was there before they owned it" },
    { key: "approvedOn", kind: "text", more: true, label: "Date of the approval, if the association approved it (e.g. June 4, 2024)", about: "the date of the association's written approval, only if they have one in writing" },
    ...SIGN,
  ],
  // 格式由收信程序认（parseDirectFineSubject），别改；没有法可引的情况不立案，走普通的“没回音我们来跟进”。
  subject: (a, ref) => { const r = ruleOf(a); return r.lawful && ref ? `Dispute of fines — ${r.state} ${r.kind === "condo" ? "condo" : "HOA"} [FG-FN-${ref}]` : "Dispute of fines"; },
  cc: "contact@fretgone.com",
  watch: (a) => !ruleOf(a).lawful,
  note: (a) => { const { rule, lawful } = ruleOf(a); return rule && !lawful ? (rule.note ?? null) : null; },
  letter: (a) => {
    const { state, kind } = ruleOf(a);
    const v = texts(a, "fines", "others", "hoaName", "name", "home", "side", "stance", "bought", "approvedOn");
    const mine = stanceParts(v);
    const side = v.side.trim();
    return letterText({
      state: state || states[0], kind, noticeOnly: a.noticeOnly === true, hoaName: v.hoaName, name: v.name, home: v.home, others: v.others,
      fines: v.fines.split(/\n|;/).map((l) => l.replace(/^\s*[-*•]\s*/, "").trim()).filter(Boolean),
      say: [...mine.say, ...(side ? [/[.!?]$/.test(side) ? side : `${side}.`] : [])],
      asks: mine.asks.map((x) => (/^(Exactly|What|Whether|The|How) /.test(x) ? `Tell me ${x[0].toLowerCase()}${x.slice(1)}` : x)),
    });
  },
};
