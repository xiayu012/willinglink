// 每张表自己的说明（2026-12-28：原来十五张表的格子全堆在 fill_form 的说明里，每次请求都带着三千五百字，多数对话从不填表）。
// 常驻的只有 pick：一张表一句，够它挑对。要哪些事实、哪些不许写，等它点了这张表，由工具自己回给它（fill-form.ts 的 run）。
// 有页面的几种（禁止令、紧急叫停、拖车）格子直接用页面的 about，不另写一份。加新表：在这里加一条就接上了。
import { harassmentOrder } from "@/lib/fretgone/features/defs/harassment-order";
import { towNotice } from "@/lib/fretgone/features/defs/tow-notice";
import { urgentStop } from "@/lib/fretgone/features/defs/urgent-stop";
import type { Answers, FeatureField, FeatureManifest } from "@/lib/fretgone/features/types";

export type Fact = { key: string; about?: string; options?: string[] };
type Guide = { pick: string; needs: string[]; rules?: string; page?: FeatureManifest; path?: string; facts?: Record<string, string> };

const PAPER = "Lists are arrays, one item each. Write dates as they said them; ask for any you lack.";
const SAW = "Neighbors who saw it each write their own statement: ask_people, answer write, statement_state.";
const TOW = "Set noSign, noNotice, noAuth, nobodyThere and notReleased to true only if they said it.";
const ME = { name: "their name", home: "their address or unit" };
const tow = (path: string, pick: string, more: string[] = []): Guide => ({ pick, needs: ["state", "when", "name", ...more], page: towNotice, path, rules: `${PAPER} ${TOW}` });

export const FORMS = {
  protection_order: { pick: "court protection from someone who threatens, harasses or stalks them", needs: ["state", "incidents", "name", "other", "asks"], page: harassmentOrder, rules: SAW },
  records_small_claims: {
    pick: "California small claims, when the association did not hand over records they asked for in writing", needs: ["hoaName", "records", "first_request_on"],
    facts: { state: "California only", name: "their name", hoaName: "the association", records: "list: the records they asked for", first_request_on: "YYYY-MM-DD", final_request_on: "YYYY-MM-DD, only if they sent a second request", final_due: "YYYY-MM-DD, only if that request gave a last day" },
  },
  urgent_stop: {
    pick: "ask a court to stop something that cannot be undone and happens within days; only then", needs: ["state", "act", "facts"], page: urgentStop,
    rules: `${PAPER} next is the day or time only. board_reasons is only what the board said, never their own aim. With place this already gives the court window, so do not also call court_window. ${SAW}`,
  },
  binding_order: {
    pick: "ask a state agency to order the association to obey, when it still breaks the law after written requests", needs: ["state", "hoaName", "issues", "fix", "name"], rules: PAPER,
    facts: { state: "", hoaName: "the association", issues: "list: what it does against the law", fix: "what it should do", ...ME, tried: "what they already did about it", discovered: "when they found out" },
  },
  injunctive_relief: {
    pick: "ask a court to order the association to do its duty, when written requests or mediation already failed", needs: ["state", "hoaName", "orders", "name"], rules: `${PAPER} ${SAW}`,
    facts: { state: "", hoaName: "the association", orders: "list: what the court should order", ...ME, tried: "the written requests or mediation that failed" },
  },
  tow_report: tow("report", "report a tow to the police or city attorney"),
  tow_card_dispute: tow("card", "get a tow fee back through the card they paid with", ["amount", "company"]),
  tow_court: tow("court", "a tow hearing or small claims over a tow"),
  tow_letter: tow("letter", "a letter about a tow to the association and the towing company"),
  court_window: {
    pick: "where to file, with nothing to fill in", needs: ["state", "county", "kind"],
    facts: { state: "", county: "only if they said it", kind: "harassment, urgent-stop, small-claims or civil-claim" },
  },
  agency_complaint: {
    pick: "a complaint to a government office: state, city, county or federal", needs: ["level", "happened", "asked", "name"], rules: `${PAPER} ${SAW}`,
    facts: {
      level: "state = the state office that takes owners' complaints, see state_office; local = city or county, such as code enforcement, building, animal control, fire prevention or public works; hud = housing discrimination; cfpb = a debt collector or lender; other = e.g. the attorney general",
      office: "its name; needed for local and other", website: "only a government address you read on a page", state: "needed for level state", happened: "written as I, with dates, in English", asked: "what the office should do",
      tried: "list: what they already did", evidence: "list: what they can show", place: "the address the problem is at", against: "who it is about", hoaName: "the association", ...ME, email: "", phone: "",
    },
  },
  small_claims: {
    pick: "money that anyone owes them and will not pay", needs: ["state", "name", "other", "amount", "why", "asked"], rules: PAPER,
    facts: { state: "", county: "", ...ME, other: "who owes it", otherAddress: "", amount: "", why: "why it is owed, under 450 characters", when: "when it happened", asked: "how and when they asked to be paid", events: "list: what happened", proof: "list: what they can show" },
  },
  court_claim: {
    pick: "a court order against anyone who ignored their request, where none of the others fits", needs: ["state", "name", "other", "events", "orders", "asked"], rules: `${PAPER} ${SAW}`,
    facts: { state: "", county: "", ...ME, other: "who it is against", events: "list: what happened", orders: "list: what the court should order", amount: "money they also want, if any", basis: "the law or document it rests on", asked: "how and when they asked the other side", proof: "list: what they can show" },
  },
  adr_request: {
    pick: "a letter asking the other side for mediation or arbitration", needs: ["state", "name", "other", "dispute", "want"], rules: PAPER,
    facts: { state: "", ...ME, other: "who it goes to", dispute: "", want: "what they want", basis: "the law or document clause that provides it, in their words; needed except for a California association" },
  },
  meeting_order: {
    pick: "a court order for a special meeting that owners asked for in writing and the board did not call", needs: ["state", "name", "other", "delivered", "signed", "items", "events"], rules: PAPER,
    facts: { state: "", county: "", ...ME, other: "the association", delivered: "day the request reached the board", signed: "how many homes signed", homes: "how many homes there are", items: "list: what the meeting is for", events: "list: what the board did since" },
  },
} satisfies Record<string, Guide>;

export type FormName = keyof typeof FORMS;
export const FORM_NAMES = Object.keys(FORMS) as FormName[];
export const isForm = (form: unknown): form is FormName => (FORM_NAMES as unknown[]).includes(form);
export const guideOf = (form: FormName): Guide => FORMS[form];

/** “reasons” 不看说明就填，多半填成他自己的理由；对外叫 board_reasons，填错不了。 */
const OUTSIDE: Record<string, string> = { reasons: "board_reasons" };
const INSIDE = Object.fromEntries(Object.entries(OUTSIDE).map(([a, b]) => [b, a]));
export const outsideKey = (key: string) => OUTSIDE[key] ?? key;
export const insideKey = (key: string) => INSIDE[key] ?? key;

/** 一格给 AI 看的样子。 */
export const factOf = (f: FeatureField): Fact => ({ key: outsideKey(f.key), about: f.about, ...(f.kind === "choice" || f.kind === "choices" ? { options: f.options.map((o) => o.id) } : {}) });

const pageFields = (g: Guide) => (g.page?.fields ?? []).filter((f) => f.key !== "path");
/** 这张表认得的全部名字。 */
export const namesOf = (form: FormName): string[] => { const g = guideOf(form); return g.page ? pageFields(g).map((f) => outsideKey(f.key)) : Object.keys(g.facts ?? {}); };
/** 这张表要的事实；只在某些答案下才有的格子（别的州、别的走法）不列。 */
export function factsOf(form: FormName, given: Record<string, unknown>): Fact[] {
  const g = guideOf(form);
  if (!g.page) return Object.entries(g.facts ?? {}).map(([key, about]) => ({ key, ...(about ? { about } : {}) }));
  const answers = { ...given, ...(g.path ? { path: g.path } : {}) } as Answers;
  return pageFields(g).filter((f) => !f.when || f.when(answers)).map(factOf);
}
