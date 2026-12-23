import { evJointItems, evLetter, evRule } from "@/workers/gmail/ev-charger.mjs";
import { STATE } from "../common";
import { type Answers, SIGN, texts, type FeatureManifest } from "../types";

const WHERE = [{ id: "own", label: "My own garage or driveway" }, { id: "assigned", label: "My assigned parking space" }, { id: "common", label: "Common parking area" }];
const whereOf = (a: Answers) => (WHERE.some((w) => w.id === a.where) ? (a.where as string) : "assigned");
const kindOf = (a: Answers) => (a.condo === true ? "condo" : "hoa");
const ruleOf = (a: Answers) => (typeof a.state === "string" && a.state ? evRule(a.state, kindOf(a), whereOf(a)) : null);

// 充电桩。2026-12-19 从手写页面改成说明书功能，AI 在聊天和邮件里也能写。主题带 [FG-EV-…]，抄送我们就记期限（workers/gmail/ev-charger.mjs）。
export const evCharger: FeatureManifest = {
  id: "ev-charger",
  title: "Get an EV charger approved",
  what: "Ask your board to approve an EV charger with a letter that accepts every condition your state lets the HOA set.",
  example: "I want to install a Level 2 EV charger in my garage at 88 Larkspur Way in Boulder, Colorado, and I need the board's approval by June 30. The quote from ChargeRight is $1,850, and the work will be done by a licensed Colorado electrician. I'd like the approval to list the conditions the association is allowed to set under state law so there are no surprises later. My name is Marcus Oyelaran, 88 Larkspur Way, Larkspur Ridge Owners Association.",
  audience: "owner",
  order: 160,
  card: { group: "approvals", button: "Get an EV charger approved", text: "Want to charge at home? Send your board a request that agrees to every condition the law lets them set, so they have little reason to say no." },
  steps: (a) => {
    const rule = ruleOf(a);
    return [
      ...(rule ? [{ title: rule.law || "What your HOA can decide", text: rule.can }] : []),
      { title: "Send your request", text: "It agrees to every condition the law lets your HOA set." },
      { title: rule?.deemed ? "No written denial in 60 days" : `No answer in ${rule?.days ?? 30} days`, text: rule?.deemed ? "It may count as approved. We tell you what to check that day. Keep the copy to contact@fretgone.com." : "We send you a follow-up letter. Keep the copy to contact@fretgone.com." },
    ];
  },
  recipient: "Board or manager email",
  fields: [
    STATE,
    { key: "condo", kind: "check", label: "My home is a condominium.", about: "true if the home is a condominium or condo unit" },
    { key: "where", kind: "choice", label: "Where would the charger go?", about: "where the charger would go: own = the person's own garage or driveway; assigned = their assigned or deeded parking space; common = a shared common area", options: WHERE, required: true, ask: "Where would the charger go: your own garage or driveway, your assigned parking space, or a common parking area?" },
    { key: "vendor", kind: "text", label: "A company the HOA says you must use (e.g. the one it signed with in 2014)", about: "only if the association requires one charger company: who it is and since when, in a few words that read on after 'I was told I must use one company:'" },
    { key: "price", kind: "text", label: "How its price compares (e.g. $6,000 to $10,000, about three times other quotes)", about: "how the required company's price compares with others, if said", when: (a) => typeof a.vendor === "string" && a.vendor.trim() !== "" },
    { key: "fee", kind: "text", label: "Any payment the HOA asks for (e.g. $200 toward an electrical panel)", about: "a payment to the association for the charger that the person questions, if said: the amount and what it is for" },
    ...SIGN,
  ],
  defaults: { where: "assigned" },
  // 格式由收信程序认（parseEvSubject），别改。
  subject: (a, ref) => (ref && a.state ? `EV charger request — ${a.state} ${kindOf(a) === "condo" ? "condo" : "HOA"}, ${whereOf(a)} [FG-EV-${ref}]` : "EV charger request"),
  cc: "contact@fretgone.com",
  watch: false,
  joint: (a) => evJointItems(texts(a, "vendor", "fee")),
  covers: (a) => (typeof a.vendor === "string" && a.vendor.trim() ? [/\b(policy|provision|rule|decision|agreement|contract)\b.*\b(vendor|company|installer)\b/i, /\b(vendor|company|installer|electrician)\b.*\b(choos\w*|choice|requirement|other than|may install)\b/i, /\$|\b(fee|payment|panel)\b/i] : []),
  letter: (a) => evLetter({ ...texts(a, "hoaName", "name", "home", "vendor", "price", "fee"), state: typeof a.state === "string" ? a.state : "", kind: kindOf(a), where: whereOf(a) }),
};
