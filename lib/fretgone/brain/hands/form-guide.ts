// 每张表一行：什么时候用、认得哪些事实、空着就要告诉他的是哪几样（2026-12-28 jimmy 同意：缺的留空，表当场给他，不再追着他问）。
// 说明里只放名字，够它一次就填；有页面的几种（禁止令、紧急叫停、拖车）别的格子也认，缺了会在结果里报名字。
import { harassmentOrder } from "@/lib/fretgone/features/defs/harassment-order";
import { towNotice } from "@/lib/fretgone/features/defs/tow-notice";
import { urgentStop } from "@/lib/fretgone/features/defs/urgent-stop";
import type { FeatureField, FeatureManifest } from "@/lib/fretgone/features/types";

type Guide = { pick: string; /** 给 AI 看的名字；括号里是写法。 */ facts: string; /** 空着要标出来的。 */ want: string[]; page?: FeatureManifest; path?: string; note?: string };

const SAW = "Neighbors who saw it can each write their own statement: ask_people, answer write, statement_state.";
const TOW = "when, where, company, amount, whose, hoaName, phone";
const tow = (path: string, pick: string, want: string[], facts = "Same facts"): Guide => ({ pick, facts, want: ["when", "where", "company", "amount", "name", "home", ...want], page: towNotice, path });

export const FORMS = {
  protection_order: { pick: "court protection from someone who threatens, harasses or stalks them", facts: "other, relation, incidents, fear (only if they said it), told_them (what they did to make it stop), police, witnesses, proof, asks (any of contact, away, family, property)", want: ["name", "other", "relation", "incidents"], page: harassmentOrder, note: SAW },
  records_small_claims: { pick: "California small claims for records the association did not hand over after a written request", facts: "hoaName, records, first_request_on, final_request_on, final_due", want: ["name", "hoaName", "records", "first_request_on"] },
  urgent_stop: { pick: "a court order to stop something that cannot be undone, only if it happens within days", facts: "hoaName, act, facts, next (day or time only), harm, asked, board_reasons (only what the board said), proof, witnesses, place (county)", want: ["act", "facts", "next", "harm", "place", "hoaName", "name", "home"], page: urgentStop, note: SAW },
  binding_order: { pick: "a state agency orders the association to obey, after written requests failed", facts: "hoaName, issues, fix, tried, discovered", want: ["hoaName", "issues", "fix", "name", "home"] },
  injunctive_relief: { pick: "a court orders the association to do its duty, after written requests or mediation failed", facts: "hoaName, orders, tried", want: ["hoaName", "orders", "name", "home"], note: SAW },
  tow_report: tow("report", "report a tow to the police or city attorney", ["phone"], `${TOW}, and true only if they said it: noSign, noNotice, noAuth, nobodyThere, notReleased`),
  tow_card_dispute: tow("card", "get a tow fee back through the card they paid with", []),
  tow_court: tow("court", "a tow hearing or small claims over a tow", ["phone"]),
  tow_letter: tow("letter", "a letter about a tow", ["hoaName"]),
  court_window: { pick: "only where to file, if no other form fits", facts: "county, kind (harassment, urgent-stop, small-claims, civil-claim)", want: ["county"] },
  agency_complaint: { pick: "a complaint to a government office", facts: "level (state = see state_office; local = city or county; hud = housing discrimination; cfpb = debt collector or lender; other), office, website (government only), happened, asked, tried, evidence, place, against, hoaName, email, phone", want: ["office", "happened", "asked", "name", "home"], note: SAW },
  small_claims: { pick: "money someone owes them and will not pay", facts: "other, otherAddress, county, amount, why, when, asked, events, proof", want: ["name", "home", "other", "amount", "why", "asked"] },
  court_claim: { pick: "a court order against anyone, if no other form fits", facts: "other, county, events, orders, amount, basis, asked, proof", want: ["name", "home", "other", "events", "orders", "asked"], note: SAW },
  adr_request: { pick: "a letter asking the other side for mediation or arbitration", facts: "other, dispute, want, basis (law or clause)", want: ["name", "other", "dispute", "want", "basis"] },
  meeting_order: { pick: "a court orders the special meeting owners asked for in writing and the board did not call", facts: "other, county, delivered, signed (homes), homes (total), items, events", want: ["name", "home", "other", "delivered", "signed", "items", "events"] },
} satisfies Record<string, Guide>;

export type FormName = keyof typeof FORMS;
export const FORM_NAMES = Object.keys(FORMS) as FormName[];
export const isForm = (form: unknown): form is FormName => (FORM_NAMES as unknown[]).includes(form);
export const guideOf = (form: FormName): Guide => FORMS[form];

/** 光看名字会填错的几格，对外换个名字：reasons 会填成他自己的理由，told 会填成他找过律师（2026-12-28 斧头案）。 */
const OUTSIDE: Record<string, string> = { reasons: "board_reasons", told: "told_them" };
const INSIDE = Object.fromEntries(Object.entries(OUTSIDE).map(([a, b]) => [b, a]));
export const insideKey = (key: string) => INSIDE[key] ?? key;
export const outsideKey = (key: string) => OUTSIDE[key] ?? key;

export const LISTS = new Set(["records", "issues", "orders", "events", "proof", "items", "tried", "evidence"]);
/** 有页面的表：页面上那一格的说明书。 */
export const pageField = (form: FormName, key: string): FeatureField | undefined => (key === "path" ? undefined : guideOf(form).page?.fields.find((f) => f.key === insideKey(key) && !(key in OUTSIDE)));
/** 这张表认得的名字。 */
export function namesOf(form: FormName): string[] {
  const g = guideOf(form);
  if (g.page) return g.page.fields.filter((f) => f.key !== "path").map((f) => outsideKey(f.key));
  return ["state", "name", "home", ...g.facts.replace(/\([^)]*\)/g, "").split(",").map((x) => x.trim()).filter(Boolean)];
}
