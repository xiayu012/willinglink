// 法院表格、政府投诉信、材料：三层（jimmy 2026-12-29 同意接着用三层目录修这十三样）。
// 目录里只占一行；翻开这一行，十三样各一句；再翻开某一样，才看它的来龙去脉和要填哪几格。每一样的来龙去脉在 forms/ 里各一个文件。
// 表是在他自己浏览器里填、他自己递的：交没交我们不知道，就照实说不知道。
import { FORM_NAMES, type FormName, guideOf, namesOf, outsideKey } from "../hands/form-guide";
import { agencyComplaint } from "./forms/agency-complaint";
import { bindingOrder } from "./forms/binding-order";
import { courtClaim } from "./forms/court-claim";
import { courtWindow } from "./forms/court-window";
import { injunctiveRelief } from "./forms/injunctive-relief";
import { meetingOrder } from "./forms/meeting-order";
import { protectionOrder } from "./forms/protection-order";
import { recordsSmallClaims } from "./forms/records-small-claims";
import { smallClaims } from "./forms/small-claims";
import { towCardDispute } from "./forms/tow-card-dispute";
import { towCourt } from "./forms/tow-court";
import { towReport } from "./forms/tow-report";
import { urgentStop } from "./forms/urgent-stop";
import type { Thing } from "./index";

const STORIES: Record<FormName, string[]> = { protection_order: protectionOrder, records_small_claims: recordsSmallClaims, urgent_stop: urgentStop, binding_order: bindingOrder, injunctive_relief: injunctiveRelief, tow_report: towReport, tow_card_dispute: towCardDispute, tow_court: towCourt, court_window: courtWindow, agency_complaint: agencyComplaint, small_claims: smallClaims, court_claim: courtClaim, meeting_order: meetingOrder };

/** 页面表的几种（保护令、紧急叫停、拖车）别的格子也认：名单里没写的不列，填了照收。 */
const cells = (form: FormName) => `Cells for fill_form (form ${form}): ${guideOf(form).facts === "Same facts" ? guideOf("tow_report").facts : guideOf(form).facts}. Also state, name, home.`;
const filled = (given: Record<string, object>, form: FormName) => Object.keys(given[form] ?? {}).filter((k) => namesOf(form).includes(outsideKey(k)) || namesOf(form).includes(k));

const sheet = (form: FormName): Thing => ({
  id: form,
  line: `${guideOf(form).pick}.`,
  page: [...STORIES[form], cells(form)],
  now: async (_key, given = {}) => (given[form] ? `filled in this conversation (${filled(given, form).join(", ")}); whether they signed or filed it, we do not know` : "we have not filled it in this conversation; whether they filed anything on their own, we do not know"),
});

export const courtForms: Thing = {
  id: "court_forms",
  hand: "fill_form",
  pick: "form",
  line: "For a matter headed to a court or a government office (protection, records kept from them, work to stop, a rule to enforce, a tow, money owed, a blocked meeting, a complaint): the paper filled from what they told us, theirs to sign and file.",
  page: [
    "What they have not said stays blank and marked. They check, sign and file it themselves; we file nothing. It does not replace a letter, and never answers a lawsuit against them.",
    ...FORM_NAMES.map((f) => `${f}: ${guideOf(f).pick}.`),
    "Read one by its name before you fill it: what has to be there first, how it goes, and its cells.",
  ],
  inside: FORM_NAMES.map(sheet),
  now: async (_key, given = {}) => {
    const done = FORM_NAMES.filter((f) => given[f]);
    return done.length ? `filled in this conversation: ${done.join(", ")}; whether they filed, we do not know` : "nothing filled by us in this conversation";
  },
};
