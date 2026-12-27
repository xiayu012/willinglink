// 对方不理以后递出去的那一份：追钱（小额法庭）、请法院下命令（书面陈述）、要求调解或仲裁（一封信）。按能力做，不按处境做，对谁都行。
// 读帖考试 100 帖里这一类最常缺，26 帖（总管 2026-12-27 派）。挂在现有 fill_form 上当几种 form 值。
// 法条只用这几处：
//  - 加州自然人小额上限 $12,500：Code Civ. Proc. §116.221（california.public.law 和 codes.findlaw.com 两处转载一致；官网 leginfo 云端打不开，没核官网原文）。
//  - 请法院下令开特别会议（meeting_order）：条文和来源在 workers/gmail/meeting-court.mjs。
//  - 加州 Request for Resolution 要写明“收到后 30 天内”答复、不答视为拒绝：Civ. Code §5935(a)(3)、(c)（california.public.law、findlaw、davis-stirling.com 三处一致；同样没核官网原文）。
// 别的州不写上限、费用、期限：递给谁、多少钱、怎么送达，交给现成的法院窗口查询（逐句核原文），查不到就叫他问书记员。
// 官方可填表格目前只有加州 SC-100。不做被起诉后的答辩（jimmy 2026-12-23）。
import type { CourtForm } from "@/lib/fretgone/features/types";
import { californiaToday } from "@/workers/gmail/court-records.mjs";
import { usDate } from "@/workers/gmail/court-form-values.mjs";
import { courtPetition, courtPetitionProblem, specialCourtNot, specialCourtRule } from "@/workers/gmail/meeting-court.mjs";
import { selfCallRule, selfCallText } from "@/workers/gmail/self-call.mjs";
import { MEETING_STATES } from "@/workers/gmail/special-meeting-states.mjs";
import { stateNamed } from "../states";
import { type Lookup, type Wrong, windowOf, live, NOT_LOOKED } from "./court-packet";

export const FILING_FORMS = ["small_claims", "court_claim", "adr_request", "meeting_order"] as const;
export type FilingForm = (typeof FILING_FORMS)[number];
export const isFiling = (form: unknown): form is FilingForm => (FILING_FORMS as readonly unknown[]).includes(form);

/** 拼在 fill_form 的 facts 说明后面（给模型读的）。 */
export const FILING_FACTS = "When the other side ignores them, against anyone: small_claims (money owed): state, county, name, home, other, otherAddress, amount, why (under 450 characters), when, asked (how and when they asked to be paid), events (list), proof (list). court_claim (they want a court order): state, county, name, home, other, events (list), orders (list, what the court should order), amount, basis, asked, proof (list). adr_request (mediation or arbitration letter): state, name, home, other, dispute, want, basis (the law or document clause that provides it, in their words; not needed for a California association). meeting_order (owners asked in writing for a special meeting and it was not called): state, county, name, home, other (association), delivered (day the request reached the board), signed (homes that signed), homes (total), items (list, what the meeting is for), events (list, what the board did since). Never for answering a lawsuit against them.";

export const CA_SMALL_CLAIMS_MAX = 12_500;
const SUED = /\b(i (was|got|have been|am being) (served|sued)|(hoa|association|they|company) (is |are |has |have )?(suing|sued) (me|us)|served (me |us )?with (a )?(summons|lawsuit|complaint)|got (a )?(summons|served))\b/i;
const PUBLIC = /\b(city|county|state) of\b|\b(department|district) of\b/i;

const text = (v: unknown, most = 600) => (typeof v === "string" || typeof v === "number" ? String(v).trim().slice(0, most) : "");
const digits = (x: string) => x.replace(/(\d),(?=\d)/g, "$1").replace(/\.00(?!\d)/g, "").split(/[^\d.]+/).map((n) => n.replace(/\.$/, "")).filter(Boolean);
const bullets = (xs: string[]) => xs.map((x, i) => `${i + 1}. ${x}`).join("\n");
const block = (title: string, body: string) => (body ? `${title}\n${body}` : "");

type Result = Record<string, unknown>;
type Opts = { now?: Date; lookup?: Lookup; ip?: string; iso: (raw: string, today: string) => string };

const STEPS = [
  "Read every line. Fix anything that is wrong and fill the blanks.",
  "Ask the clerk which court or window takes it, the filing fee, whether the fee can be waived, and who may deliver the copy to the other side.",
  "Sign it and file it yourself. Keep a stamped copy.",
  "Have the other side served the way the clerk says, and keep the proof.",
  "Bring your proof and two copies to the hearing.",
];

export async function run(form: FilingForm, facts: Record<string, unknown>, said: string, wrong: Wrong, opts: Opts): Promise<Result> {
  if (SUED.test(said)) return { sent: false, error: "they are being sued: we do not write an answer to a lawsuit; say so and point them to a lawyer or the court's self-help center" };
  const named = stateNamed(said);
  const asked = text(facts.state).toLowerCase();
  const state = (MEETING_STATES as readonly string[]).find((s) => s.toLowerCase() === asked);
  if (state && named.length && !named.includes(state.toLowerCase())) return { sent: false, error: `they named ${named.join(" and ")}, not ${state}` };

  const lists = ["events", "orders", "proof", "items"];
  const flat = lists.find((k) => facts[k] && !Array.isArray(facts[k]));
  if (flat) return { sent: false, error: `${flat} has to be a list, one item each` };
  const list = (k: string) => (Array.isArray(facts[k]) ? (facts[k] as unknown[]) : []).map((x) => text(x)).filter(Boolean).slice(0, 15);
  const f = {
    name: text(facts.name, 100), home: text(facts.home, 150), other: text(facts.other, 200), otherAddress: text(facts.otherAddress, 200),
    county: text(facts.county, 60), amount: text(facts.amount, 20).replace(/^\$/, ""), why: text(facts.why, 2000), when: text(facts.when, 60),
    asked: text(facts.asked), basis: text(facts.basis), dispute: text(facts.dispute, 1500), want: text(facts.want),
  };
  const [events, orders, proof, items] = lists.map(list);
  const delivered = text(facts.delivered, 40);
  const caHoa = state === "California" && /association|\bhoa\b/i.test(f.other);

  const need: Record<string, unknown> = { state: state && named.length, name: f.name, other: f.other };
  if (form === "small_claims") Object.assign(need, { amount: f.amount, why: f.why, asked: f.asked });
  if (form === "court_claim") Object.assign(need, { events: events.length, orders: orders.length, asked: f.asked });
  if (form === "meeting_order") {
    Object.assign(need, { delivered, signed: text(facts.signed), items: items.length, events: events.length });
  }
  if (form === "adr_request") Object.assign(need, { dispute: f.dispute, want: f.want, ...(caHoa ? {} : { basis: f.basis }) });
  const missing = Object.entries(need).filter(([, v]) => !v).map(([k]) => k);
  if (missing.length) return { sent: false, missing };

  const exact = (["name", "home", "other", "otherAddress", "county"] as const).map((k) => f[k] && wrong(said, k, f[k], true));
  const loose = (["why", "when", "asked", "basis", "dispute", "want"] as const).map((k) => f[k] && wrong(said, k, f[k], false));
  const lines = lists.flatMap((k, i) => [events, orders, proof, items][i].map((x) => wrong(said, k, x, false)));
  const heard = new Set(digits(said));
  const money = f.amount ? Number(f.amount.replace(/,/g, "")) : 0;
  const amountWrong = f.amount && (!(money > 0) || !heard.has(digits(f.amount)[0] ?? "")) ? `they never gave this amount: ${f.amount}` : undefined;
  const counts = (["signed", "homes"] as const).map((k) => text(facts[k]) && !heard.has(digits(text(facts[k]))[0] ?? "") ? `they never gave this number: ${k}` : undefined);
  const dated = delivered ? wrong(said, "delivered", delivered, false) : undefined;
  const problems = [...exact, ...loose, ...lines, ...(form === "meeting_order" ? [...counts, dated] : []), amountWrong].filter(Boolean);
  if (problems.length) return { sent: false, error: [...new Set(problems)].join("; ") };

  const me = [f.name, f.home].filter(Boolean).join(", ");
  const them = [f.other, f.otherAddress].filter(Boolean).join(", ");
  const usd = money ? `$${money.toLocaleString("en-US", { minimumFractionDigits: money % 1 ? 2 : 0 })}` : "";

  if (form === "adr_request") {
    const document = [
      `To: ${them}`,
      "",
      caHoa ? "This is a Request for Resolution under California Civil Code §5935." : `I ask to resolve this through mediation or arbitration, as provided by: ${f.basis}`,
      "",
      `The dispute: ${f.dispute}`,
      "",
      `What I ask: ${f.want}`,
      "",
      caHoa
        ? "I ask to resolve this through alternative dispute resolution. Please accept in writing within 30 days of receipt. If you do not, this request is deemed rejected (Civil Code §5935)."
        : "Please answer in writing within 30 days of the date of this letter, and name the mediators or arbitrators you would accept.",
      "",
      me,
    ].join("\n");
    return { document, filed_by_us: false, sent: false };
  }

  if (form === "meeting_order") {
    // 能自己召集的州不出法院材料。
    if (selfCallRule(state!)) return { sent: false, error: `they do not need a court for this: ${selfCallText(state!)}` };
    const rule = specialCourtRule(state!);
    if (!rule) return { sent: false, error: specialCourtNot(state!) ?? `we have read no ${state} law that has a court order this meeting; say so and point them to the special meetings section of their bylaws` };
    const on = opts.iso(delivered, californiaToday(opts.now));
    const signed = Number(digits(text(facts.signed))[0] ?? 0), homes = Number(digits(text(facts.homes))[0] ?? 0);
    const early = courtPetitionProblem(rule, { delivered: on, signed, homes }, californiaToday(opts.now));
    if (early) return { sent: false, error: early };
    const document = courtPetition(rule, state!, { community: f.other, county: f.county, name: f.name, home: f.home, delivered: usDate(on) || delivered, signed, homes, items, events });
    const steps = ["Check on the Secretary of State's site that the association is incorporated as a nonprofit, and copy its exact legal name.", ...STEPS];
    return { document, steps, court: f.county ? await windowOf(state!, f.county, "civil-claim", opts.ip ?? "brain", opts.lookup ?? live) : { not_looked_up: NOT_LOOKED }, filed_by_us: false, sent: false };
  }

  const court = async () => (f.county ? await windowOf(state!, f.county, form === "small_claims" ? "small-claims" : "civil-claim", opts.ip ?? "brain", opts.lookup ?? live) : { not_looked_up: NOT_LOOKED });

  if (form === "small_claims" && state === "California" && !PUBLIC.test(f.other)) {
    if (money > CA_SMALL_CLAIMS_MAX) return { sent: false, error: `California small claims takes at most $${CA_SMALL_CLAIMS_MAX.toLocaleString("en-US")} from a person (Code Civ. Proc. §116.221); they can ask for that much and give up the rest, or ask for a court order with court_claim` };
    if (f.why.length > 450) return { sent: false, error: "why has to be under 450 characters; shorten it" };
    const when = f.when ? usDate(opts.iso(f.when, californiaToday(opts.now))) : "";
    const P = "SC-100[0]";
    const values: Record<string, string | boolean> = {
      [`${P}.Page2[0].List1[0].Item1[0].PlaintiffName1[0]`]: f.name,
      [`${P}.Page2[0].PxCaption[0].Plaintiff[0]`]: f.name,
      [`${P}.Page3[0].PxCaption[0].Plaintiff[0]`]: f.name,
      [`${P}.Page4[0].PxCaption[0].Plaintiff[0]`]: f.name,
      [`${P}.Page4[0].Sign[0].PlaintiffName1[0]`]: f.name,
      [`${P}.Page2[0].List2[0].item2[0].DefendantName1[0]`]: f.other,
      [`${P}.Page2[0].List3[0].PlaintiffClaimAmount1[0]`]: money.toLocaleString("en-US", { minimumFractionDigits: 2 }),
      [`${P}.Page2[0].List3[0].Lia[0].FillField2[0]`]: f.why,
      ...(when ? { [`${P}.Page3[0].List3[0].Lib[0].Date2[0]`]: when } : {}),
      [`${P}.Page3[0].List3[0].Lic[0].FillField1[0]`]: `The amount I am owed: ${usd}. I asked to be paid: ${f.asked}`.slice(0, 450),
      [`${P}.Page3[0].List4[0].Item4[0].Checkbox50[0]`]: true,
      [`${P}.Page3[0].List7[0].item7[0].Checkbox60[1]`]: true,
      [`${P}.Page3[0].List8[0].item8[0].Checkbox61[1]`]: true,
      [`${P}.Page4[0].List10[0].li10[0].Checkbox63[${money > 2500 ? 0 : 1}]`]: true,
    };
    const forms: CourtForm[] = [
      { file: "sc100.pdf", name: "SC-100.pdf", title: "SC-100", values, todo: "Your claim. Add your address and phone, the other side's street address, the court and why that court (item 5), then check every line and sign page 4." },
      { file: "sc104.pdf", name: "SC-104.pdf", title: "SC-104", values: { "SC-104[0].Page1[0].List1[0].Lib[0].FullName1[0]": f.other, "SC-104[0].Page1[0].List3[0].Lia[0].Filed_cb[0]": true }, todo: "For whoever delivers your claim to the other side (not you). They fill in page 2 and sign it, then you file it." },
      { file: "fw001.pdf", name: "FW-001.pdf", title: "FW-001", values: {}, todo: "Blank. Only if you want the court to waive the filing fee." },
    ];
    // 有县名才查窗口：查一次要花钱。
    return { filled: true, forms, ...(f.county ? { court: await court() } : {}), filed_by_us: false, sent: false };
  }

  const small = form === "small_claims";
  const document = [
    small ? "SMALL CLAIMS STATEMENT" : "STATEMENT TO THE COURT (draft)",
    `State: ${state}${f.county ? `, ${f.county}` : ""}`,
    `From: ${me}`,
    `Against: ${them}`,
    small ? `Amount: ${usd}` : "",
    block("What happened:", events.length ? bullets(events) : f.why),
    small && events.length ? block("Why they owe it:", f.why) : "",
    small ? "" : block("I ask the court to order:", bullets(usd ? [...orders, `Pay me ${usd}.`] : orders)),
    block("What this rests on:", f.basis),
    block("What I asked before:", f.asked),
    block("What I will bring:", bullets(proof)),
    "The facts above are true as far as I know.\n\nSignature: ______________   Date: ______________",
  ].filter(Boolean).join("\n\n");
  return { document, steps: STEPS, court: await court(), not_the_court_form: "This is not the court's own form. If the clerk has one, copy these lines into it.", filed_by_us: false, sent: false };
}
