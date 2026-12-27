// 向政府部门投诉（100 帖考试里排第三的缺口，2026-12-27）：fill_form 的 agency_complaint。出一份能原样贴进对方表格或邮件的投诉文字，加怎么递、递完做什么。
// 我们从不替人递交。递了以后本人说一声，到日子由 workers/gmail/filing-watch.mjs 问他对方回了什么。
// 哪个部门：州级受理业主对协会投诉的照 state_office（读过原文的才写受理范围、前提、期限、费用）；市县部门由 AI 按事情点名；
// 联邦两个的话是代码写死的，2026-12-27 读过原页：
//   HUD：42 U.S.C. 3610(a)(1)(A)(i)（law.cornell.edu）“not later than one year after an alleged discriminatory housing practice has occurred or terminated”；
//        hud.gov/reporthousingdiscrimination：网上、电话 1-800-669-9777、表 903.1 寄地区办公室。
//   CFPB：consumerfinance.gov/complaint：网上或 (855) 411-2372，受理讨债投诉，多数公司 15 天内回，有的到 60 天。
// 盖不住的：办许可、查登记这类要对方自己表格逐格填的申请；我们没读过原文的州部门的受理范围。
import { stateOffice } from "@/workers/gmail/state-office.mjs";
import type { Wrong } from "./court-packet";

export const AGENCY_FORM = "agency_complaint";
export const AGENCY_FACTS = "agency_complaint (they want a government office to act): level (state = the state office that takes owners' complaints, see state_office; local = city or county, such as code enforcement, building, animal control, fire prevention or public works; hud = housing discrimination; cfpb = a debt collector or lender; other = e.g. the attorney general), office (name, for local or other), website (only a government address you read on a page), state, happened (as I, with dates, English), asked (what the office should do), tried (list), evidence (list), place (the address the problem is at), against (who it is about), hoaName, name, home, email, phone.";

const text = (v: unknown, most = 3000) => (typeof v === "string" || typeof v === "number" ? String(v).trim().slice(0, most) : "");
const list = (v: unknown) => (Array.isArray(v) ? v : text(v).split(/\n|;\s+/)).map((x) => text(x, 400)).filter(Boolean).slice(0, 10);
/** 网址只认政府的：别的网址不替他写上，让他去部门自己的网站找。 */
export const official = (url: string) => /^(?:https?:\/\/)?(?:[\w-]+\.)+(?:gov|us)(?:\/\S*)?$/i.test(url) || /^[\w.+-]+@(?:[\w-]+\.)+(?:gov|us)$/i.test(url);

type Office = { office?: string; cite?: string; covers?: string; can?: string; first?: string; deadline?: string; cost?: string; none?: string; error?: string; unsure?: string };
const FEDERAL = {
  hud: { office: "U.S. Department of Housing and Urban Development, Office of Fair Housing and Equal Opportunity", how: ["File online from hud.gov/reporthousingdiscrimination, or call 1-800-669-9777, or mail HUD form 903.1 to your regional office.", "File within one year after the discrimination happened or ended (42 U.S.C. 3610)."] },
  cfpb: { office: "Consumer Financial Protection Bureau", how: ["Submit it at consumerfinance.gov/complaint, or call (855) 411-2372.", "They send it to the company. Most companies answer within 15 days, some take up to 60."] },
};

export function agencyComplaint(facts: Record<string, unknown>, said: string, wrong: Wrong): Record<string, unknown> {
  const level = text(facts.level, 10).toLowerCase() as "state" | "local" | "hud" | "cfpb" | "other";
  if (!["state", "local", "hud", "cfpb", "other"].includes(level)) return { sent: false, missing: ["level"] };
  const state = text(facts.state, 40), one = (k: string, most = 200) => text(facts[k], most);
  const found = level === "state" && state ? (stateOffice(state) as Office) : undefined;
  if (found?.none || found?.error) return { sent: false, error: found.none ?? found.error };
  const office = level === "hud" || level === "cfpb" ? FEDERAL[level].office : found?.office ?? one("office");
  const p = { happened: one("happened", 3000), asked: one("asked", 1000), name: one("name", 100), home: one("home", 150), place: one("place"), against: one("against"), hoaName: one("hoaName"), email: one("email"), phone: one("phone", 30) };
  const missing = Object.entries({ office, happened: p.happened, asked: p.asked, name: p.name }).filter(([, v]) => !v).map(([k]) => k);
  if (missing.length) return { sent: false, missing };
  const tried = list(facts.tried), evidence = list(facts.evidence);
  const problems = [
    ...(["name", "home", "place", "against", "hoaName", "email", "phone"] as const).map((k) => p[k] && wrong(said, k, p[k], true)),
    ...[["happened", p.happened], ["asked", p.asked], ...tried.map((x) => ["tried", x]), ...evidence.map((x) => ["evidence", x])].map(([k, v]) => wrong(said, k, v, false)),
  ].filter(Boolean);
  if (problems.length) return { sent: false, error: [...new Set(problems)].join("; ") };

  const document = [
    `To: ${office}${found?.office ? "" : state && level === "local" ? ` (${state})` : ""}`,
    "",
    `Complaint from ${p.name}${p.home ? `, ${p.home}` : ""}`,
    ...(p.email || p.phone ? [`Contact: ${[p.email, p.phone].filter(Boolean).join(", ")}`] : []),
    ...(p.against ? [`About: ${p.against}`] : []),
    ...(p.hoaName ? [`Association: ${p.hoaName}`] : []),
    ...(p.place ? [`Where: ${p.place}`] : []),
    "",
    "What happened:",
    p.happened,
    ...(tried.length ? ["", "What I have already tried:", ...tried.map((x) => `- ${x}`)] : []),
    "",
    "What I ask your office to do:",
    p.asked,
    ...(evidence.length ? ["", "I can provide:", ...evidence.map((x) => `- ${x}`)] : []),
    "",
    "Please confirm that you received this and give me a reference number.",
    "",
    p.name,
  ].join("\n");

  const site = one("website", 300);
  const steps = [
    ...(found?.office ? [`What this office takes (${found.cite}): ${found.covers}`, `What it can do: ${found.can}`, ...(found.first ? [`Before you file: ${found.first}`] : []), ...(found.deadline ? [`Deadline: ${found.deadline}`] : []), ...(found.cost ? [`Cost: ${found.cost}`] : [])] : []),
    ...(level === "hud" || level === "cfpb" ? FEDERAL[level].how : []),
    ...(level === "local" ? ["Call your city or county, or open its website, and ask for this office. Ask whether it takes the complaint online, by email or in person, and whether it covers your address."] : []),
    ...(site && official(site) ? [`Their page: ${site}`] : level === "state" || level === "other" ? ["Find the current complaint form on the office's own website. Paste the text below into it, or attach it."] : []),
    "Check every line, attach your photos and letters, and send it yourself. We never file for you.",
    "Keep the copy and the reference number. Then tell us you filed, with the date and the number: we ask you later what they answered and help with the next step.",
  ];
  return { document, steps, office, ...(found?.unsure || (level === "state" && !found) ? { unconfirmed: "We have not read this state office's rules. Say it needs confirming." } : {}), filed_by_us: false, sent: false };
}
