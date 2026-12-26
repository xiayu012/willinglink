import { byEmail, HAZARD_STATES, hazardEmail, hazardLetter, hazardRoute, hazardSubject, HAZARDS, MOLD_LAW, noMoldRule, OPERATOR, RUNS } from "@/workers/gmail/report-hazard.mjs";
import { type Answers, choicesOf, type FeatureField, type FeatureManifest, texts } from "../types";

type Report = { state: string; kind: string; place: string; hoaName: string; home: string; what: string; since: string; runs: string; operator: string; people: string; told: string; name: string; phone: string };
const facts = (a: Answers) => texts(a, "state", "kind", "place", "hoaName", "home", "what", "since", "runs", "operator", "people", "told", "name", "phone") as Report;
const plumbing = (a: Answers) => a.kind === "water" || a.kind === "sewage";
// 栏位给 AI 的说明（about）直接用页面上的字，不另写一套：jimmy 2026-12-22 定，给模型读的文字没有他点头不新增。
type Row = FeatureField extends infer F ? (F extends FeatureField ? Omit<F, "about"> : never) : never;
const field = (f: Row) => ({ ...f, about: f.label }) as FeatureField;
// 没有规定可用、不出信的州：后面的栏位填了也没用，收起来。
const writes = (a: Answers) => !noMoldRule(facts(a));
const detail = (f: Row) => ({ ...field(f), when: (a: Answers) => writes(a) && (f.when?.(a) ?? true) }) as FeatureField;

// 协会不管停水、污水、消防、建筑安全时，直接向管得住它的部门举报（2026-12-23）。
// 部门由代码按州和事情选，用户只说发生了什么；危险就在眼前的先打 911，这一条放在最前面。
// 标题和 what 给网站 AI 看，jimmy 2026-12-23 批过；什么时候推荐由 lib/fretgone/brain/first-step.ts 判断。
export const reportHazard: FeatureManifest = {
  id: "report-hazard",
  title: "Report a safety hazard to the government",
  what: "Reports no running water, sewage, fire danger, lasting mold or damp, a failing building or an unsafe shared pool to the state or local office that can inspect and order repairs, and follows up until it answers.",
  example: "I live in Cedar Hollow in Ashe County, North Carolina. The POA let our wastewater operator go, the pumps burned out, and the townhomes have had no water since May 7. The board blames lightning. Who can make them fix it?",
  audience: "owner",
  card: { group: "repairs", button: "Report it", text: "No water, sewage, fire danger, mold that keeps coming back or a balcony about to fail, and the board does nothing? We find the office that can inspect, write the report and track the answer." },
  steps: (a) => {
    const p = facts(a);
    const { office, local } = hazardRoute(p);
    // 没读到规定的州：不出信，照实说，指去能用的办法。
    if (noMoldRule(p)) return [
      { title: `We found no state rule for this in ${p.state}`, text: "We looked for a state housing rule that treats mold or damp in a home its owner lives in as a violation, and did not find one. So we do not write this report or name an office. Your city may have its own rule." },
      { title: "What works instead", text: "Damp comes from somewhere. Ask the association in writing to find the source and fix the shared part it comes through. The repair request on this site writes that letter.", href: "/#repair-preview" },
    ];
    const mold = p.kind === "mold" ? MOLD_LAW[p.state] : undefined;
    return [
      { title: "Danger right now? Call 911", text: "Smoke, a gas smell, or something about to fall cannot wait for an email. This report is for what comes after." },
      { title: "Say what you saw", text: "Dates, places, who is affected. Leave out guesses. The office decides whether a rule was broken." },
      p.kind
        ? local
          ? { title: `It goes to your local ${mold ? mold.office : p.kind === "fire" ? "fire marshal" : "building department"}`, text: "The city or county inspects first." }
          : { title: `It goes to the ${office.name.replace(/^the /i, "")}`, text: office.email ? "Send it from your own email. The address is filled in." : office.form ? "It takes reports through its form. Copy the report into it." : "Contact it first. Ask for a report number and the email address to send this to." }
        : { title: "We pick the office", text: "Tell us what kind of problem it is and it shows up here." },
      ...(mold ? [{ title: "What the inspector can use", text: `${mold.cite[0].toUpperCase()}${mold.cite.slice(1)}. ${mold.says}${mold.only ? ` ${mold.only}` : ""}` }, { title: "It can point at you too", text: "If the cause is inside your own unit, the office can tell you to fix it. If it comes from the roof, a shared wall or the grounds, you have that in writing for the board." }] : []),
      { title: "It may become public", text: "A report can be a public record with your name on it." },
      { title: "We watch the answer", text: "We ask you for the report number after three business days. If nobody answers, we send you the follow-up letter and the next office up." },
    ];
  },
  block: "hazard-filing",
  recipient: "The office's email",
  sendTo: (a) => hazardEmail(facts(a)),
  mailable: (a) => byEmail(facts(a)),
  cc: "contact@fretgone.com",
  // 答复由 [FG-RH] 跟，不再套通用的跟进。
  watch: false,
  // 56 个辖区的结论在 law-sweeps.mjs。
  lawSwept: true,
  fields: [
    { key: "state", kind: "state", label: "Select your state", about: "US state of the home, full name", states: HAZARD_STATES, required: true, ask: "Which state is the home in?" },
    { ...field({ key: "kind", kind: "choice", label: "What is wrong?", options: choicesOf(HAZARDS) }), required: true, ask: "Is it the water, the sewage, a fire danger, mold or damp, the building itself, or a shared pool?" },
    { ...detail({ key: "what", kind: "text", long: true, label: "What is happening, with dates and places" }), required: true, ask: "What is happening, and since when?" },
    detail({ key: "place", kind: "text", exact: true, label: "City or county" }),
    detail({ key: "home", kind: "text", exact: true, label: "Address of the problem" }),
    detail({ key: "hoaName", kind: "text", exact: true, label: "HOA name" }),
    detail({ key: "since", kind: "text", exact: true, label: "Since when" }),
    detail({ key: "runs", kind: "choice", label: "Who runs the water or sewer system?", options: choicesOf(RUNS), when: plumbing }),
    detail({ key: "operator", kind: "choice", label: "Is there a certified operator running it?", options: choicesOf(OPERATOR), when: plumbing }),
    detail({ key: "people", kind: "text", long: true, label: "Who is affected: how many homes, anyone sick, elderly or disabled" }),
    detail({ key: "told", kind: "text", long: true, label: "What the board was told, and what it said" }),
    detail({ key: "name", kind: "text", exact: true, label: "Your name" }),
    detail({ key: "phone", kind: "text", exact: true, label: "Phone number for the inspector" }),
  ],
  subject: (a, ref) => hazardSubject(facts(a), ref),
  letter: (a) => hazardLetter(facts(a)),
};
